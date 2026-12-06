import { env } from '../config/env.js';

export const CATEGORIES = ['name', 'place', 'flower', 'food', 'animal', 'thing'];

export const GAME_RULES = Object.freeze({
  minPlayers: 2,
  maxPlayers: 10,
  totalRounds: 10,
  roundDurationMs: env.roundDurationMs,
  countdownMs: env.countdownMs,
  reviewMs: env.reviewMs,
  pointsPerAnswer: 10,
  speedBonuses: [10, 5, 3],
  maxAnswerLength: 40,
});

export const ROOM_LIMITS = Object.freeze({
  maxRooms: 500,
  lobbyDisconnectGraceMs: 2 * 60_000,
  hostDisconnectGraceMs: 30_000,
  emptyRoomTtlMs: 5 * 60_000,
});

export const PHASES = Object.freeze({
  COUNTDOWN: 'COUNTDOWN',
  ACTIVE: 'ACTIVE',
  REVIEW: 'REVIEW',
});

// Avatar ids must match frontend/src/utils/avatars.js
export const AVATAR_IDS = [
  'fox', 'panda', 'tiger', 'frog', 'unicorn', 'octopus', 'owl', 'koala',
  'alien', 'robot', 'dragon', 'penguin', 'cat', 'monkey', 'lion', 'ghost',
];

export const isValidAvatar = (id) => AVATAR_IDS.includes(id);
export const randomAvatar = () => AVATAR_IDS[Math.floor(Math.random() * AVATAR_IDS.length)];
