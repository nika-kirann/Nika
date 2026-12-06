/**
 * Couple Mode end-to-end: two real Socket.IO clients (two "devices") play a full game.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { startServer, client, answersFor, phaseIs } from './helpers.js';

const prisma = new pkg.PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const pause = () => new Promise((r) => setTimeout(r, 400));
let srv;
before(async () => {
  srv = await startServer(8766, { roundMs: 8000 });
});
after(async () => {
  await srv.stop();
  await prisma.$disconnect();
});

test('couple room: exactly two players, host-only start, invitation info', async () => {
  const a = await client(srv);
  const r1 = await a.emit('room:create', { username: 'Romeo', avatar: 'fox', mode: 'COUPLE' });
  assert.equal(r1.ok, true, r1.error);
  assert.equal(r1.state.mode, 'COUPLE');
  assert.equal(r1.state.rules.maxPlayers, 2);

  // Can't start alone.
  const alone = await a.emit('game:start');
  assert.equal(alone.ok, false);
  assert.match(alone.error, /partner/);

  // Join screen info for the invitation.
  const info = await (await fetch(`${srv.url}/api/rooms/${r1.code}`)).json();
  assert.equal(info.mode, 'COUPLE');
  assert.equal(info.maxPlayers, 2);
  assert.equal(info.host.username, 'Romeo');

  const b = await client(srv);
  const r2 = await b.emit('room:join', { code: r1.code, username: 'Juliet', avatar: 'unicorn' });
  assert.equal(r2.ok, true, r2.error);
  assert.equal(r2.state.creatorId, r1.playerId);

  // A third person is refused.
  const c = await client(srv);
  const third = await c.emit('room:join', { code: r1.code, username: 'Tybalt', avatar: 'cat' });
  assert.equal(third.code, 'ROOM_FULL');

  assert.equal((await b.emit('game:start')).code, 'FORBIDDEN');
  await a.emit('room:close');
});

test('couple mode: full 10-round game with live progress, love messages, reconnection and history', async () => {
  const a = await client(srv);
  let b = await client(srv);
  const r1 = await a.emit('room:create', { username: 'Ana', avatar: 'fox', mode: 'COUPLE' });
  const r2 = await b.emit('room:join', { code: r1.code, username: 'Ben', avatar: 'owl' });
  assert.equal((await a.emit('game:start')).ok, true);

  const expected = { [r1.playerId]: 0, [r2.playerId]: 0 };
  const wins = { [r1.playerId]: 0, [r2.playerId]: 0 };

  for (let round = 1; round <= 10; round += 1) {
    const [sa, sb] = await Promise.all([a.waitFor(phaseIs(round, 'ACTIVE'), `a r${round}`), b.waitFor(phaseIs(round, 'ACTIVE'), `b r${round}`)]);
    const letter = sa.game.letter;
    assert.equal(sb.game.letter, letter, 'both partners get the same letter');
    assert.equal(sa.game.mode ?? sa.mode, 'COUPLE');

    // Live heart progress: Ben types 3 valid answers and 1 wrong one -> 3 hearts for Ana to see.
    await b.emit('game:draft', { answers: { name: `${letter}ob`, place: `${letter}ay`, flower: `${letter}ud`, food: 'Zz9' } });
    const seen = await a.waitFor(
      (s) => s.game?.status.find((x) => x.playerId === r2.playerId)?.progress === 3,
      'ben progress 3',
    );
    assert.equal(seen.game.status.find((x) => x.playerId === r1.playerId).progress, 0);

    if (round === 4) {
      // Ben's phone drops mid-round and comes back on a new connection.
      b.socket.disconnect();
      await a.waitFor((s) => s.players.some((p) => p.id === r2.playerId && !p.connected), 'ben offline');
      b = await client(srv);
      const back = await b.emit('session:resume', { code: r1.code, token: r2.token });
      assert.equal(back.ok, true, back.error);
      assert.equal(back.state.game.round, 4);
      assert.equal(back.state.game.letter, letter);
      assert.equal(back.state.me.answers.place, `${letter}ay`);
      assert.equal(back.state.game.remainingMs, null, 'couple rounds have no timer');
    }

    // Alternate who is faster; Ben gets one answer wrong in odd rounds.
    const anaFirst = round % 2 === 1;
    const anaAns = answersFor(letter);
    const benAns = answersFor(letter, round % 2 === 1 ? { thing: `Q${letter}q` } : {});
    if (anaFirst) {
      assert.equal((await a.emit('game:submit', { answers: anaAns })).order, 1);
      assert.equal((await a.emit('game:submit', { answers: anaAns })).code, 'DUPLICATE');
      assert.equal((await b.emit('game:submit', { answers: benAns })).order, 2);
    } else {
      assert.equal((await b.emit('game:submit', { answers: benAns })).order, 1);
      assert.equal((await a.emit('game:submit', { answers: anaAns })).order, 2);
    }

    const rv = await b.waitFor(phaseIs(round, 'REVIEW'), `review ${round}`);
    assert.equal(rv.game.phaseEndsAt, null, 'no review timer');
    const res = Object.fromEntries(rv.game.review.results.map((r) => [r.playerId, r]));
    assert.equal(typeof rv.game.review.loveMessage, 'string');
    assert.ok(rv.game.review.loveMessage.length > 5);

    const benValid = round % 2 === 1 && letter !== 'Q' ? 5 : 6;
    assert.equal(res[r1.playerId].points, 60);
    assert.equal(res[r2.playerId].points, benValid * 10);
    const winner = anaFirst || benValid < 6 ? r1.playerId : r2.playerId;
    assert.equal(rv.game.review.winnerId, winner);
    assert.equal(res[winner].speedBonus, 10);
    for (const pid of Object.keys(res)) expected[pid] += res[pid].total;
    wins[winner] += 1;
    // Either partner can move on; alternate who taps "Next round".
    assert.equal((await (round % 2 ? b : a).emit('game:continue')).ok, true);
    await pause(); // stay under the per-socket rate limit (a scripted client is faster than any human)
  }

  const final = await a.waitFor((s) => s.lastResults, 'final');
  const fr = final.lastResults;
  assert.equal(fr.mode, 'COUPLE');
  assert.equal(fr.playerOneId, r1.playerId);
  assert.equal(fr.rounds.length, 10);
  for (const row of fr.ranking) {
    assert.equal(row.total, expected[row.id]);
    assert.equal(row.wins, wins[row.id]);
  }
  assert.equal(fr.isTie, expected[r1.playerId] === expected[r2.playerId]);

  // Stored in Postgres as a COUPLE game, and the history API can filter by mode.
  let game;
  for (let i = 0; i < 30; i += 1) {
    game = await prisma.game.findUnique({ where: { id: fr.gameId }, include: { results: true, room: true } });
    if (game?.status === 'FINISHED' && game.results.length === 2) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.equal(game.mode, 'COUPLE');
  assert.equal(game.room.mode, 'COUPLE');
  const couple = await (await fetch(`${srv.url}/api/games?userId=${r2.userId}&mode=COUPLE`)).json();
  assert.ok(couple.games.some((g) => g.id === fr.gameId && g.mode === 'COUPLE'));
  const classic = await (await fetch(`${srv.url}/api/games?userId=${r2.userId}&mode=CLASSIC`)).json();
  assert.ok(!classic.games.some((g) => g.id === fr.gameId));
  const detail = await (await fetch(`${srv.url}/api/games/${fr.gameId}`)).json();
  assert.equal(detail.game.rounds.length, 10);

  // Play again works in Couple Mode too.
  assert.equal((await a.emit('game:rematch')).started, true);
  await b.waitFor(phaseIs(1, 'ACTIVE'), 'rematch');
  await a.emit('room:close');
});

test('couple mode has no timers: rounds and reviews wait for the players', async () => {
  const a = await client(srv);
  const b = await client(srv);
  const r1 = await a.emit('room:create', { username: 'Noah', avatar: 'fox', mode: 'COUPLE' });
  await b.emit('room:join', { code: r1.code, username: 'Mia', avatar: 'owl' });
  await a.emit('game:start');
  const s = await a.waitFor(phaseIs(1, 'ACTIVE'), 'active');
  assert.equal(s.game.timed, false);
  assert.equal(s.game.phaseEndsAt, null);
  assert.equal(s.rules.roundDurationMs, null);
  let ticks = 0;
  const phases = [];
  a.socket.on('round:tick', () => (ticks += 1));
  a.socket.on('room:state', (st) => st.game && phases.push(st.game.phase));
  // The server's Classic round length in this test run is 8s; wait past the review length and more.
  await new Promise((r) => setTimeout(r, 2500));
  assert.equal(a.state.game.phase, 'ACTIVE', 'round still open');
  assert.equal(ticks, 0, 'no timer ticks');
  // One submits: still waiting for the other.
  await a.emit('game:submit', { answers: answersFor(s.game.letter) });
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(a.state.game.phase, 'ACTIVE');
  await b.emit('game:submit', { answers: answersFor(s.game.letter) });
  await a.waitFor(phaseIs(1, 'REVIEW'), 'review');
  await new Promise((r) => setTimeout(r, 1000)); // longer than REVIEW_MS (400) in tests
  assert.equal(a.state.game.phase, 'REVIEW', 'review waits for a tap');
  assert.equal((await b.emit('game:continue')).ok, true, 'partner (non-host) can continue');
  await a.waitFor(phaseIs(2, 'ACTIVE'), 'round 2');
  assert.ok(!phases.includes('COUNTDOWN'), 'no 3-2-1 intro in Couple Mode');
  await a.emit('room:close');
});

test('tie in couple mode is a perfect match', async () => {
  const a = await client(srv);
  const b = await client(srv);
  const r1 = await a.emit('room:create', { username: 'Sam', avatar: 'fox', mode: 'COUPLE' });
  await b.emit('room:join', { code: r1.code, username: 'Alex', avatar: 'owl' });
  await a.emit('game:start');
  // Both submit the same answers with one wrong: no valid submission, no speed bonus, equal points.
  for (let round = 1; round <= 10; round += 1) {
    const s = await a.waitFor(phaseIs(round, 'ACTIVE'), `active ${round}`);
    const ans = answersFor(s.game.letter, { thing: '9x' });
    await Promise.all([a.emit('game:submit', { answers: ans }), b.emit('game:submit', { answers: ans })]);
    const rv = await a.waitFor(phaseIs(round, 'REVIEW'), `review ${round}`);
    assert.equal(rv.game.review.winnerId, null);
    await a.emit('game:continue');
    await pause();
  }
  const final = await a.waitFor((s) => s.lastResults, 'final');
  assert.equal(final.lastResults.isTie, true);
  assert.equal(final.lastResults.winners.length, 2);
  await a.emit('room:close');
});
