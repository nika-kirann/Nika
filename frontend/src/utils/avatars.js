// Avatar ids must match backend/src/game/constants.js (AVATAR_IDS)
export const AVATARS = [
  { id: 'fox', emoji: '🦊', from: '#f97316', to: '#ec4899' },
  { id: 'panda', emoji: '🐼', from: '#64748b', to: '#a855f7' },
  { id: 'tiger', emoji: '🐯', from: '#f59e0b', to: '#ef4444' },
  { id: 'frog', emoji: '🐸', from: '#22c55e', to: '#06b6d4' },
  { id: 'unicorn', emoji: '🦄', from: '#e879f9', to: '#818cf8' },
  { id: 'octopus', emoji: '🐙', from: '#f43f5e', to: '#a855f7' },
  { id: 'owl', emoji: '🦉', from: '#a16207', to: '#7c3aed' },
  { id: 'koala', emoji: '🐨', from: '#94a3b8', to: '#3b82f6' },
  { id: 'alien', emoji: '👽', from: '#84cc16', to: '#14b8a6' },
  { id: 'robot', emoji: '🤖', from: '#38bdf8', to: '#6366f1' },
  { id: 'dragon', emoji: '🐲', from: '#10b981', to: '#8b5cf6' },
  { id: 'penguin', emoji: '🐧', from: '#0ea5e9', to: '#1e3a8a' },
  { id: 'cat', emoji: '🐱', from: '#fb923c', to: '#db2777' },
  { id: 'monkey', emoji: '🐵', from: '#d97706', to: '#be185d' },
  { id: 'lion', emoji: '🦁', from: '#facc15', to: '#ea580c' },
  { id: 'ghost', emoji: '👻', from: '#c4b5fd', to: '#6d28d9' },
];

const byId = Object.fromEntries(AVATARS.map((a) => [a.id, a]));
export const getAvatar = (id) => byId[id] || AVATARS[0];
export const randomAvatarId = () => AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
