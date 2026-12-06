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

// ---------------------------------------------------------------- game modes

export const MODES = Object.freeze({
  CLASSIC: Object.freeze({ id: 'CLASSIC', minPlayers: 2, maxPlayers: 10 }),
  // Couple Mode: a private room for exactly two people.
  COUPLE: Object.freeze({ id: 'COUPLE', minPlayers: 2, maxPlayers: 2 }),
});

export const modeConfig = (mode) => MODES[mode] || MODES.CLASSIC;

// Shown to both partners after each Couple Mode round. The server picks one so both see the same.
export const LOVE_MESSAGES = Object.freeze({
  won: [
    "You're my favourite teammate ❤",
    'Looks like someone is faster today!',
    'Love is competitive sometimes! 😂',
    'Two hearts, one game.',
    'You may have lost this round, but you still won my heart.',
    'Fast fingers, faster heartbeat 💓',
    'Someone is showing off for their favourite person 😏',
    'Winning a round is cute. Winning hearts is cuter.',
  ],
  noWinner: [
    'Two hearts, one game.',
    'Nobody won this one... but you still have each other ❤',
    'Even the clock wanted to watch you two longer ⏳',
    'Teamwork makes the dream work — next round!',
    "Love is patient. The timer isn't 😂",
  ],
});
