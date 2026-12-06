/**
 * End-to-end multiplayer tests: a real server process, several real Socket.IO clients
 * (each one behaves like a separate device) and the real Postgres database.
 * Timers are shortened with env vars so a full 10-round game runs in seconds.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { io as connect } from 'socket.io-client';
import 'dotenv/config';
import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 8765;
const URL = `http://127.0.0.1:${PORT}`;
const CATS = ['name', 'place', 'flower', 'food', 'animal', 'thing'];
const prisma = new pkg.PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

let server;
const sockets = [];

before(async () => {
  server = spawn(process.execPath, ['src/index.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: 'test',
      ROUND_DURATION_MS: '2500',
      COUNTDOWN_MS: '150',
      REVIEW_MS: '400',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server did not start')), 15000);
    server.stdout.on('data', (d) => {
      if (String(d).includes('listening')) {
        clearTimeout(t);
        resolve();
      }
    });
  });
});

after(async () => {
  for (const s of sockets) s.disconnect();
  server.kill('SIGTERM');
  await new Promise((r) => server.on('exit', r));
  await prisma.$disconnect();
});

// ------------------------------------------------------------------ helpers

function client() {
  const socket = connect(URL, { transports: ['websocket'], forceNew: true, reconnection: false });
  sockets.push(socket);
  const c = {
    socket,
    state: null,
    notes: [],
    listeners: new Set(),
    emit(event, payload = {}) {
      return new Promise((resolve) => socket.emit(event, payload, resolve));
    },
    /** Resolves with the first room state that satisfies fn (checks the current state too). */
    waitFor(fn, label = 'state', timeout = 8000) {
      return new Promise((resolve, reject) => {
        if (c.state && fn(c.state)) return resolve(c.state);
        const t = setTimeout(() => {
          c.listeners.delete(check);
          reject(new Error(`timeout waiting for ${label}`));
        }, timeout);
        const check = (s) => {
          if (fn(s)) {
            clearTimeout(t);
            c.listeners.delete(check);
            resolve(s);
          }
        };
        c.listeners.add(check);
      });
    },
    waitEvent(event, timeout = 5000) {
      return new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`timeout waiting for ${event}`)), timeout);
        socket.once(event, (d) => {
          clearTimeout(t);
          resolve(d);
        });
      });
    },
  };
  socket.on('room:state', (s) => {
    c.state = s;
    for (const l of [...c.listeners]) l(s);
  });
  socket.on('notify', (n) => c.notes.push(n));
  return new Promise((resolve) => socket.on('connect', () => resolve(c)));
}

const answersFor = (letter, overrides = {}) => ({
  name: `${letter}obby`,
  place: `${letter}ville`,
  flower: `${letter}loom`,
  food: `${letter}urrito`,
  animal: `${letter}eaver`,
  thing: `${letter}ox`,
  ...overrides,
});

const phaseIs = (round, phase) => (s) => s.game?.round === round && s.game?.phase === phase;

// ------------------------------------------------------------------ tests

test('room system: create, join, validation, host-only actions, kick and close', async () => {
  const host = await client();
  const created = await host.emit('room:create', { username: 'Hosty', avatar: 'fox' });
  assert.equal(created.ok, true, created.error);
  assert.match(created.code, /^[A-Z2-9]{6}$/);
  assert.equal(created.state.hostId, created.playerId);

  const guest = await client();
  const bad = await guest.emit('room:join', { code: 'ZZZZZZ', username: 'Guest', avatar: 'owl' });
  assert.equal(bad.ok, false);
  const malformed = await guest.emit('room:join', { code: '12', username: 'Guest', avatar: 'owl' });
  assert.equal(malformed.code, 'INVALID_CODE');
  const badName = await guest.emit('room:join', { code: created.code, username: '!', avatar: 'owl' });
  assert.equal(badName.ok, false);
  const taken = await guest.emit('room:join', { code: created.code, username: 'hosty', avatar: 'owl' });
  assert.equal(taken.code, 'NAME_TAKEN');
  const junk = await guest.emit('room:join', { code: created.code, username: 'Guest', avatar: 'owl', admin: true });
  assert.equal(junk.code, 'INVALID');

  const joined = await guest.emit('room:join', { code: created.code.toLowerCase(), username: 'Guest', avatar: 'owl' });
  assert.equal(joined.ok, true, joined.error);
  await host.waitFor((s) => s.players.length === 2, 'host sees guest');

  // Non-host cannot start, kick or close.
  assert.equal((await guest.emit('game:start')).code, 'FORBIDDEN');
  assert.equal((await guest.emit('room:kick', { playerId: created.playerId })).code, 'FORBIDDEN');
  assert.equal((await guest.emit('room:close')).code, 'FORBIDDEN');

  // Fill to 10 players, the 11th is refused.
  const extras = [];
  for (let i = 0; i < 8; i += 1) {
    const c = await client();
    const r = await c.emit('room:join', { code: created.code, username: `Player${i}`, avatar: 'cat' });
    assert.equal(r.ok, true, r.error);
    extras.push({ c, r });
  }
  await host.waitFor((s) => s.players.length === 10, '10 players');
  const eleventh = await client();
  const full = await eleventh.emit('room:join', { code: created.code, username: 'TooMany', avatar: 'cat' });
  assert.equal(full.code, 'ROOM_FULL');

  // Kick: the kicked player is told and cannot come back in.
  const target = extras[0];
  const kickedEvt = target.c.waitEvent('room:kicked');
  assert.equal((await host.emit('room:kick', { playerId: target.r.playerId })).ok, true);
  await kickedEvt;
  await host.waitFor((s) => s.players.length === 9, 'kick applied');

  // Leaving works and the room shrinks.
  assert.equal((await extras[1].c.emit('room:leave')).ok, true);
  await host.waitFor((s) => s.players.length === 8, 'leave applied');

  // Close: everyone is told and the code stops working.
  const closedEvt = guest.waitEvent('room:closed');
  assert.equal((await host.emit('room:close')).ok, true);
  await closedEvt;
  const after = await eleventh.emit('room:join', { code: created.code, username: 'Late', avatar: 'cat' });
  assert.equal(after.code, 'NOT_FOUND');
});

test('host transfer when the host leaves', async () => {
  const a = await client();
  const b = await client();
  const ra = await a.emit('room:create', { username: 'Alpha', avatar: 'fox' });
  const rb = await b.emit('room:join', { code: ra.code, username: 'Bravo', avatar: 'owl' });
  await a.emit('room:leave');
  const s = await b.waitFor((st) => st.hostId === rb.playerId, 'bravo becomes host');
  assert.equal(s.players.length, 1);
  await b.emit('room:close');
});

test('full 10-round game: sync, simultaneous submissions, scoring, review, reconnection and persistence', async () => {
  const [p1, p2, p3] = await Promise.all([client(), client(), client()]);
  const r1 = await p1.emit('room:create', { username: 'Ana', avatar: 'fox' });
  const r2 = await p2.emit('room:join', { code: r1.code, username: 'Ben', avatar: 'owl' });
  const r3 = await p3.emit('room:join', { code: r1.code, username: 'Cai', avatar: 'cat' });
  for (const r of [r1, r2, r3]) assert.equal(r.ok, true, r.error);
  const id = { [r1.playerId]: 'Ana', [r2.playerId]: 'Ben', [r3.playerId]: 'Cai' };

  // Cannot start with < 2? We have 3, so start works; second start is refused.
  assert.equal((await p1.emit('game:start')).ok, true);
  assert.equal((await p1.emit('game:start')).ok, false);

  const letters = [];
  const expected = { [r1.playerId]: 0, [r2.playerId]: 0, [r3.playerId]: 0 };
  let p2Socket = p2;

  for (let round = 1; round <= 10; round += 1) {
    // Every client gets the same letter for the same round.
    const states = await Promise.all([p1, p2Socket, p3].map((c) => c.waitFor(phaseIs(round, 'ACTIVE'), `round ${round} active`)));
    const letter = states[0].game.letter;
    assert.match(letter, /^[A-Z]$/);
    for (const s of states) assert.equal(s.game.letter, letter);
    assert.ok(states[0].game.remainingMs <= 2500);
    letters.push(letter);

    // Submitting before filling every field is refused by the server.
    const partial = await p3.emit('game:submit', { answers: { name: `${letter}a` } });
    assert.equal(partial.ok, false);

    if (round === 3) {
      // Reconnection mid-round: Ben saves a draft, drops, and resumes on a "new device tab".
      await p2Socket.emit('game:draft', { answers: { name: `${letter}rian`, place: '' } });
      p2Socket.socket.disconnect();
      await p1.waitFor((s) => s.players.some((p) => p.id === r2.playerId && !p.connected), 'ben shown offline');
      assert.ok(p1.notes.some((n) => n.type === 'disconnect'));
      p2Socket = await client();
      const resumed = await p2Socket.emit('session:resume', { code: r1.code, token: r2.token });
      assert.equal(resumed.ok, true, resumed.error);
      assert.equal(resumed.state.game.round, 3);
      assert.equal(resumed.state.game.letter, letter);
      assert.equal(resumed.state.me.answers.name, `${letter}rian`);
      await p1.waitFor((s) => s.players.every((p) => p.connected), 'ben back online');
      // Bad token cannot hijack a seat.
      const intruder = await client();
      assert.equal((await intruder.emit('session:resume', { code: r1.code, token: 'x'.repeat(32) })).ok, false);
    }

    if (round === 5) {
      // Timeout round: nobody submits, Cai's draft is still scored when time runs out.
      await p3.emit('game:draft', { answers: answersFor(letter, { thing: 'nope' }) });
      const review = await p1.waitFor(phaseIs(5, 'REVIEW'), 'round 5 timeout', 6000);
      assert.equal(review.game.review.winnerId, null);
      assert.equal(review.game.review.endReason, 'timeout');
      const cai = review.game.review.results.find((r) => r.playerId === r3.playerId);
      assert.equal(cai.points, 50);
      assert.equal(cai.speedBonus, 0);
      expected[r3.playerId] += 50;
      continue;
    }

    // Simultaneous submissions from three clients.
    const subs = await Promise.all([
      p1.emit('game:submit', { answers: answersFor(letter) }),
      p2Socket.emit('game:submit', { answers: answersFor(letter, { food: `  ${letter.toLowerCase()}agel  ` }) }),
      p3.emit('game:submit', { answers: answersFor(letter, { animal: `Q${letter}q` }) }),
    ]);
    for (const s of subs) assert.equal(s.ok, true, s.error);
    const orders = subs.map((s) => s.order).sort();
    assert.deepEqual(orders, [1, 2, 3], 'unique server-side submission order');

    // Duplicate submission is refused.
    const dup = await p1.emit('game:submit', { answers: answersFor(letter) });
    assert.equal(dup.code === 'DUPLICATE' || dup.ok === false, true);

    // Everybody submitted, so the round ends early and moves to review.
    const review = await p1.waitFor(phaseIs(round, 'REVIEW'), `round ${round} review`);
    const res = Object.fromEntries(review.game.review.results.map((r) => [r.playerId, r]));
    assert.equal(review.game.review.endReason, 'all-submitted');

    // Ana and Ben have 6 valid answers; Cai's animal never starts with the letter (unless letter is Q).
    const caiValid = letter === 'Q' ? 6 : 5;
    assert.equal(res[r1.playerId].points, 60);
    assert.equal(res[r2.playerId].points, 60, 'case and spaces are ignored');
    assert.equal(res[r3.playerId].points, caiValid * 10);

    // Speed bonuses follow server order among fully valid submissions.
    const validOrder = [r1.playerId, r2.playerId, r3.playerId]
      .filter((pid) => res[pid].validSubmission)
      .sort((a, b) => res[a].submitOrder - res[b].submitOrder);
    validOrder.forEach((pid, i) => assert.equal(res[pid].speedBonus, [10, 5, 3][i]));
    assert.equal(review.game.review.winnerId, validOrder[0]);

    if (round === 2) {
      // Host review: mark the round winner's "thing" invalid. They lose 10 points and the win.
      const winner = validOrder[0];
      const rv = await p1.emit('game:review', { playerId: winner, category: 'thing', invalid: true });
      assert.equal(rv.ok, true, rv.error);
      const after = await p1.waitFor((s) => s.game.review.results.find((r) => r.playerId === winner).points === 50, 'review applied');
      const resAfter = Object.fromEntries(after.game.review.results.map((r) => [r.playerId, r]));
      assert.equal(resAfter[winner].speedBonus, 0);
      assert.notEqual(after.game.review.winnerId, winner);
      // Non-host cannot review.
      assert.equal((await p3.emit('game:review', { playerId: winner, category: 'name', invalid: true })).code, 'FORBIDDEN');
      for (const pid of Object.keys(resAfter)) expected[pid] += resAfter[pid].total;
      // Host skips the rest of the review timer.
      assert.equal((await p1.emit('game:continue')).ok, true);
      continue;
    }
    for (const pid of Object.keys(res)) expected[pid] += res[pid].total;
  }

  // Letters never repeat within a game.
  assert.equal(new Set(letters).size, 10);

  const final = await p1.waitFor((s) => s.status === 'LOBBY' && s.lastResults, 'final results', 10000);
  const results = final.lastResults;
  assert.equal(results.roundsPlayed, 10);
  assert.equal(results.rounds.length, 10);
  for (const row of results.ranking) {
    assert.equal(row.total, expected[row.id], `${id[row.id]} total`);
  }
  const top = Math.max(...Object.values(expected));
  const winners = Object.keys(expected).filter((k) => expected[k] === top);
  assert.deepEqual([...results.winners].sort(), winners.sort());
  assert.equal(results.isTie, winners.length > 1);
  // All clients receive the same final results.
  const p3Final = await p3.waitFor((s) => s.lastResults?.gameId === results.gameId, 'p3 final');
  assert.deepEqual(p3Final.lastResults.ranking.map((r) => r.total), results.ranking.map((r) => r.total));

  // Persistence: wait for the background writes, then read the finished game back.
  let game;
  for (let i = 0; i < 30; i += 1) {
    game = await prisma.game.findUnique({
      where: { id: results.gameId },
      include: { rounds: { include: { answers: true } }, results: true },
    });
    if (game?.status === 'FINISHED' && game.results.length === 3) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.equal(game.status, 'FINISHED');
  assert.equal(game.currentRound, 10);
  assert.equal(game.rounds.length, 10);
  assert.ok(game.rounds.every((r) => r.status === 'COMPLETED' && r.answers.length === 3));
  for (const gr of game.results) assert.equal(gr.totalScore, expected[gr.playerId]);
  const r2db = game.rounds.find((r) => r.roundNumber === 2);
  assert.ok(r2db.answers.some((a) => a.invalidFields.includes('thing')));

  // REST history API returns it for the player's anonymous user id and for the room code.
  const byUser = await (await fetch(`${URL}/api/games?userId=${r1.userId}`)).json();
  assert.ok(byUser.games.some((g) => g.id === results.gameId));
  const byRoom = await (await fetch(`${URL}/api/games?roomCode=${r1.code}`)).json();
  assert.ok(byRoom.games.some((g) => g.id === results.gameId));
  const detail = await (await fetch(`${URL}/api/games/${results.gameId}`)).json();
  assert.equal(detail.game.rounds.length, 10);

  // Play again: the host starts a rematch in the same room.
  const again = await p1.emit('game:rematch');
  assert.equal(again.started, true);
  await p3.waitFor(phaseIs(1, 'ACTIVE'), 'rematch round 1');
  // A player leaving below the minimum ends the game early with results.
  await p2Socket.emit('room:leave');
  await p3.emit('room:leave');
  const early = await p1.waitFor((s) => s.lastResults?.endedEarly === true, 'ended early');
  assert.equal(early.status, 'LOBBY');
  await p1.emit('room:close');
});

test('health endpoints', async () => {
  const res = await fetch(`${URL}/healthz`);
  assert.equal(res.status, 200);
  const api = await (await fetch(`${URL}/api/health`)).json();
  assert.equal(api.database, 'ok');
});
