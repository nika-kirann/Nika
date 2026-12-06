import crypto from 'node:crypto';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Picks a random A-Z letter that has not been used yet in this game. */
export function pickLetter(usedLetters = []) {
  const used = new Set(usedLetters);
  const available = ALPHABET.filter((l) => !used.has(l));
  const pool = available.length ? available : ALPHABET;
  return pool[crypto.randomInt(pool.length)];
}
