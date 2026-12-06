import { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useSound } from '../context/SoundContext.jsx';
import { useCountdown } from './useCountdown.js';
import { useConfetti } from './useConfetti.js';
import { CATEGORIES, emptyAnswers, hintFor } from '../utils/categories.js';

/**
 * Shared answer-sheet logic for Classic and Couple gameplay: local answers (restored after a
 * refresh), draft sync, last-seconds ticks, submit with shake-on-missing, Enter to move on.
 */
export function useAnswerForm({ onSubmitted } = {}) {
  const { room, deadline, saveDraft, submit } = useGame();
  const { play } = useSound();
  const { burst } = useConfetti();
  const g = room.game;
  const me = room.me;
  const [answers, setAnswers] = useState(() => ({ ...emptyAnswers(), ...(me?.answers || {}) }));
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRefs = useRef([]);
  const { remainingMs, seconds } = useCountdown(deadline);
  const active = g.phase === 'ACTIVE';
  const locked = Boolean(me?.submitted) || !active;
  const filled = CATEGORIES.filter((c) => answers[c.key].trim()).length;
  const validCount = CATEGORIES.filter((c) => hintFor(answers[c.key], g.letter) === 'ok').length;

  const lastPhase = useRef(g.phase);
  useEffect(() => {
    if (lastPhase.current !== 'ACTIVE' && g.phase === 'ACTIVE') {
      play('go');
      setTimeout(() => inputRefs.current[0]?.focus(), 150);
    }
    lastPhase.current = g.phase;
  }, [g.phase, play]);

  const lastTick = useRef(null);
  useEffect(() => {
    if (!active || me?.submitted) return;
    if (seconds !== lastTick.current && seconds > 0 && seconds <= 5) play(seconds === 1 ? 'finalTick' : 'tick');
    lastTick.current = seconds;
  }, [seconds, active, me?.submitted, play]);

  useEffect(() => {
    if (active && !me?.submitted && inputRefs.current[0] && document.activeElement === document.body) {
      inputRefs.current[0].focus();
    }
  }, [active, me?.submitted]);

  const update = (key, value) => {
    setAnswers((prev) => {
      const next = { ...prev, [key]: value };
      saveDraft(next);
      return next;
    });
  };

  const onSubmit = async () => {
    if (locked || submitting) return;
    if (filled < CATEGORIES.length) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      const firstEmpty = CATEGORIES.findIndex((c) => !answers[c.key].trim());
      inputRefs.current[firstEmpty]?.focus();
      return;
    }
    setSubmitting(true);
    const res = await submit(answers);
    setSubmitting(false);
    if (res.ok) {
      play('submit');
      burst({ particleCount: res.order === 1 ? 140 : 60 });
      document.activeElement?.blur?.();
      onSubmitted?.(res);
    }
  };

  const focusNext = (i) => {
    if (i < CATEGORIES.length - 1) inputRefs.current[i + 1]?.focus();
    else onSubmit();
  };

  const refFor = (i) => (el) => {
    inputRefs.current[i] = el;
  };

  return { room, g, me, answers, update, onSubmit, submitting, shake, focusNext, refFor, filled, validCount, locked, active, remainingMs, seconds };
}
