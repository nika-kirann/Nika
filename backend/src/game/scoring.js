import { CATEGORIES, GAME_RULES } from './constants.js';

/** Trim and collapse inner whitespace. */
export const normalizeAnswer = (value) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

const ANSWER_SHAPE_RE = /^[\p{L}][\p{L}\p{M}\p{N} '’.&\-]*$/u;

/**
 * Automatic check: not empty, at least 2 characters, starts with the round letter
 * (case-insensitive) and only uses letters, numbers, spaces and simple punctuation.
 * Returns null when valid or a short reason string.
 */
export function autoCheck(answer, letter) {
  const a = normalizeAnswer(answer);
  if (!a) return 'empty';
  if (a.length < 2) return 'too short';
  if (!ANSWER_SHAPE_RE.test(a)) return 'invalid characters';
  const first = a.normalize('NFD').charAt(0).toUpperCase();
  if (first !== letter.toUpperCase()) return `must start with ${letter.toUpperCase()}`;
  return null;
}

/**
 * Scores one round.
 * entries: [{ playerId, answers, submitted, submitOrder, submissionTime, invalidFields: Set|Array }]
 * Returns { winnerId, results: Map<playerId, result> }
 */
export function scoreRound(letter, entries) {
  const results = new Map();
  for (const e of entries) {
    const hostInvalid = new Set(e.invalidFields || []);
    const fields = {};
    let correct = 0;
    for (const cat of CATEGORIES) {
      const value = normalizeAnswer(e.answers?.[cat]);
      const reason = autoCheck(value, letter);
      const valid = !reason && !hostInvalid.has(cat);
      if (valid) correct += 1;
      fields[cat] = {
        value,
        valid,
        reason: reason || (hostInvalid.has(cat) ? 'marked invalid by host' : null),
        hostInvalid: hostInvalid.has(cat),
      };
    }
    results.set(e.playerId, {
      playerId: e.playerId,
      fields,
      correct,
      points: correct * GAME_RULES.pointsPerAnswer,
      submitted: Boolean(e.submitted),
      submitOrder: e.submitOrder ?? null,
      submissionTime: e.submissionTime ?? null,
      validSubmission: Boolean(e.submitted) && correct === CATEGORIES.length,
      speedRank: null,
      speedBonus: 0,
      total: 0,
    });
  }

  // Speed bonus + round win go to complete, fully valid submissions in server-received order.
  const ranked = [...results.values()]
    .filter((r) => r.validSubmission)
    .sort((a, b) => a.submitOrder - b.submitOrder);
  ranked.forEach((r, i) => {
    r.speedRank = i + 1;
    r.speedBonus = GAME_RULES.speedBonuses[i] ?? 0;
  });
  for (const r of results.values()) r.total = r.points + r.speedBonus;

  return { winnerId: ranked[0]?.playerId ?? null, results };
}

/** Builds the final ranking with tie detection. players: [{ id, total, correct, speed, wins }] */
export function rankPlayers(players) {
  const sorted = [...players].sort(
    (a, b) => b.total - a.total || b.wins - a.wins || b.correct - a.correct,
  );
  let lastTotal = null;
  let lastRank = 0;
  sorted.forEach((p, i) => {
    // Ranks are based on total score only: equal totals share a rank.
    if (p.total !== lastTotal) {
      lastRank = i + 1;
      lastTotal = p.total;
    }
    p.rank = lastRank;
  });
  const top = sorted.filter((p) => p.rank === 1);
  return { ranking: sorted, winners: top.map((p) => p.id), isTie: top.length > 1 };
}
