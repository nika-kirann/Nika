import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgresql://unused';
const { autoCheck, scoreRound, rankPlayers, normalizeAnswer } = await import('../src/game/scoring.js');
const { pickLetter } = await import('../src/game/letters.js');
const { normalizeRoomCode, generateRoomCode } = await import('../src/utils/roomCode.js');
const { sanitizeUsername } = await import('../src/utils/sanitize.js');

const full = (l) => ({ name: `${l}en`, place: `${l}razil`, flower: `${l}luebell`, food: `${l}urger`, animal: `${l}ear`, thing: `${l}ottle` });

test('autoCheck: case-insensitive, trimmed, must start with letter', () => {
  assert.equal(autoCheck('  benjamin  ', 'B'), null);
  assert.equal(autoCheck('BRAZIL', 'b'), null);
  assert.equal(autoCheck('', 'B'), 'empty');
  assert.equal(autoCheck('   ', 'B'), 'empty');
  assert.equal(autoCheck('Apple', 'B'), 'must start with B');
  assert.equal(autoCheck('B', 'B'), 'too short');
  assert.equal(autoCheck('Éclair', 'E'), null);
  assert.equal(autoCheck('B@d!', 'B'), 'invalid characters');
  assert.equal(normalizeAnswer('  New   York '), 'New York');
});

test('scoreRound: 10 per valid answer and 10/5/3 speed bonus to valid submissions in order', () => {
  const { winnerId, results } = scoreRound('B', [
    { playerId: 'c', answers: full('B'), submitted: true, submitOrder: 3 },
    { playerId: 'a', answers: full('B'), submitted: true, submitOrder: 1 },
    { playerId: 'b', answers: full('B'), submitted: true, submitOrder: 2 },
    { playerId: 'd', answers: full('B'), submitted: true, submitOrder: 4 },
    { playerId: 'e', answers: { ...full('B'), food: 'Apple' }, submitted: false },
  ]);
  assert.equal(winnerId, 'a');
  assert.equal(results.get('a').total, 70);
  assert.equal(results.get('b').total, 65);
  assert.equal(results.get('c').total, 63);
  assert.equal(results.get('d').total, 60);
  assert.equal(results.get('e').total, 50);
  assert.equal(results.get('e').fields.food.valid, false);
});

test('scoreRound: host-invalidated answers score zero and lose the round win', () => {
  const { winnerId, results } = scoreRound('B', [
    { playerId: 'a', answers: full('B'), submitted: true, submitOrder: 1, invalidFields: ['thing'] },
    { playerId: 'b', answers: full('B'), submitted: true, submitOrder: 2 },
  ]);
  assert.equal(winnerId, 'b');
  assert.equal(results.get('a').points, 50);
  assert.equal(results.get('a').speedBonus, 0);
  assert.equal(results.get('b').speedBonus, 10);
});

test('scoreRound: no valid submission means no winner', () => {
  const { winnerId } = scoreRound('B', [
    { playerId: 'a', answers: { ...full('B'), name: 'Zed' }, submitted: true, submitOrder: 1 },
    { playerId: 'b', answers: {}, submitted: false },
  ]);
  assert.equal(winnerId, null);
});

test('rankPlayers: ties share first place', () => {
  const r = rankPlayers([
    { id: 'a', total: 100, wins: 2, correct: 9, speed: 0 },
    { id: 'b', total: 100, wins: 1, correct: 9, speed: 0 },
    { id: 'c', total: 40, wins: 0, correct: 4, speed: 0 },
  ]);
  assert.equal(r.isTie, true);
  assert.deepEqual(r.winners.sort(), ['a', 'b']);
  assert.equal(r.ranking[2].rank, 3);
});

test('pickLetter never repeats within a game', () => {
  const used = [];
  for (let i = 0; i < 26; i += 1) used.push(pickLetter(used));
  assert.equal(new Set(used).size, 26);
});

test('room codes and usernames are validated', () => {
  const code = generateRoomCode();
  assert.equal(code.length, 6);
  assert.equal(normalizeRoomCode(code.toLowerCase()), code);
  assert.equal(normalizeRoomCode('ABC'), null);
  assert.equal(normalizeRoomCode('ABCDE0'), null);
  assert.equal(sanitizeUsername('  Kiran  '), 'Kiran');
  assert.equal(sanitizeUsername('<script>'), 'script');
  assert.equal(sanitizeUsername('x'), null);
  assert.equal(sanitizeUsername('a'.repeat(30)), 'a'.repeat(16));
});
