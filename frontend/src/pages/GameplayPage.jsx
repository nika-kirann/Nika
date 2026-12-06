import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, Users, CircleCheck, Zap, Lock } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { LetterCircle } from '../components/game/LetterCircle.jsx';
import { TimerRing } from '../components/game/TimerRing.jsx';
import { CategoryInput } from '../components/game/CategoryInput.jsx';
import { LiveLeaderboard } from '../components/game/LiveLeaderboard.jsx';
import { useGame } from '../context/GameContext.jsx';
import { useSound } from '../context/SoundContext.jsx';
import { useCountdown } from '../hooks/useCountdown.js';
import { useConfetti } from '../hooks/useConfetti.js';
import { CATEGORIES, emptyAnswers } from '../utils/categories.js';
import { formatSeconds, ordinal } from '../utils/format.js';

function CountdownOverlay({ round, totalRounds, seconds }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-night/80 backdrop-blur-md"
    >
      <motion.p initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-sm font-bold uppercase tracking-[0.4em] text-slate-300">
        Round {round} / {totalRounds}
      </motion.p>
      <AnimatePresence mode="popLayout">
        <motion.span
          key={seconds}
          initial={{ scale: 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: 'spring', damping: 12 }}
          className="text-gradient font-display text-[8rem] font-black leading-none"
        >
          {seconds > 0 ? seconds : 'GO'}
        </motion.span>
      </AnimatePresence>
      <p className="text-lg text-slate-300">Get ready…</p>
    </motion.div>
  );
}

// While the page animates out, the game may already be over: render nothing instead of crashing.
export default function GameplayPage() {
  const { room } = useGame();
  return room?.game ? <GameplayPageInner /> : null;
}

function GameplayPageInner() {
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
  const submittedCount = g.status.filter((s) => s.submitted).length;

  // Sounds: "go" when the round opens, ticks for the last five seconds.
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
    }
  };

  const focusNext = (i) => {
    if (i < CATEGORIES.length - 1) inputRefs.current[i + 1]?.focus();
    else onSubmit();
  };

  return (
    <>
      <TopBar />
      <AnimatePresence>{g.phase === 'COUNTDOWN' && <CountdownOverlay round={g.round} totalRounds={g.totalRounds} seconds={seconds} />}</AnimatePresence>

      <Page className="grid gap-4 pb-28 lg:grid-cols-[1fr_320px] lg:gap-6 lg:pb-8">
        <div className="flex flex-col gap-4">
          {/* Round header: round, letter, timer, players */}
          <GlassCard strong className="flex items-center justify-between gap-2 px-4 py-4 sm:px-6">
            <div className="flex flex-col items-start gap-2">
              <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Round</span>
              <span className="font-display text-2xl font-black tabular-nums sm:text-3xl">
                {g.round}
                <span className="text-base text-slate-500">/{g.totalRounds}</span>
              </span>
              <span className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300">
                <Users className="h-3.5 w-3.5" /> {room.players.length} players
              </span>
            </div>
            <LetterCircle letter={g.letter} />
            <div className="flex flex-col items-end gap-1">
              <TimerRing remainingMs={active ? remainingMs : g.roundDurationMs} totalMs={g.roundDurationMs} size={68} />
              <span className="text-xs tabular-nums text-slate-400">{submittedCount}/{g.status.length} done</span>
            </div>
          </GlassCard>

          {/* Submitted banner */}
          <AnimatePresence>
            {me?.submitted && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${me.submitOrder === 1 ? 'border-amber-300/50 bg-gradient-to-r from-amber-400/20 to-pink-500/15' : 'border-emerald-400/40 bg-emerald-500/10'}`}
              >
                {me.submitOrder === 1 ? <Zap className="h-6 w-6 fill-amber-300 text-amber-300" /> : <CircleCheck className="h-6 w-6 text-emerald-300" />}
                <div className="flex-1">
                  <p className="font-bold">
                    Submitted {ordinal(me.submitOrder)} in {formatSeconds(me.submissionTime)}
                    {me.submitOrder === 1 && ' — fastest so far!'}
                  </p>
                  <p className="text-sm text-slate-300">Answers locked. Waiting for the others or the timer…</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Six categories */}
          <motion.div
            animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
            transition={{ duration: 0.4 }}
            className="grid gap-3 sm:grid-cols-2"
          >
            {CATEGORIES.map((c, i) => (
              <motion.div key={c.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }}>
                <CategoryInput
                  category={c}
                  letter={g.letter}
                  value={answers[c.key]}
                  onChange={(v) => update(c.key, v)}
                  locked={locked}
                  maxLength={room.rules.maxAnswerLength}
                  onEnter={() => focusNext(i)}
                  inputRef={(el) => {
                    inputRefs.current[i] = el;
                  }}
                />
              </motion.div>
            ))}
          </motion.div>

          {/* Submit (sticky on phones) */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-night/80 px-4 pt-3 backdrop-blur-xl safe-bottom lg:static lg:border-0 lg:bg-transparent lg:p-0">
            <Button
              size="lg"
              className="w-full"
              icon={me?.submitted ? Lock : Send}
              onClick={onSubmit}
              loading={submitting}
              disabled={locked}
              variant={me?.submitted ? 'success' : 'primary'}
            >
              {me?.submitted ? 'SUBMITTED' : `SUBMIT${filled < 6 ? ` · ${filled}/6` : ''}`}
            </Button>
          </div>
        </div>

        <GlassCard className="h-fit p-4 lg:sticky lg:top-20">
          <h2 className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
            Live leaderboard
            <span className="flex items-center gap-1 normal-case tracking-normal text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> live
            </span>
          </h2>
          <LiveLeaderboard room={room} />
        </GlassCard>
      </Page>
    </>
  );
}
