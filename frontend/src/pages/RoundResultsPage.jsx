import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Crown, Check, X, Zap, ChevronRight, ShieldCheck, Clock, Trophy } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { LetterCircle } from '../components/game/LetterCircle.jsx';
import { useGame } from '../context/GameContext.jsx';
import { useSound } from '../context/SoundContext.jsx';
import { useCountdown } from '../hooks/useCountdown.js';
import { useConfetti } from '../hooks/useConfetti.js';
import { CATEGORIES } from '../utils/categories.js';
import { formatSeconds, ordinal, cn } from '../utils/format.js';

// While the page animates out, the game may already be over: render nothing instead of crashing.
export default function RoundResultsPage() {
  const { room } = useGame();
  return room?.game ? <RoundResultsPageInner /> : null;
}

function RoundResultsPageInner() {
  const { room, isHost, deadline, review, continueRound } = useGame();
  const { play } = useSound();
  const { burst } = useConfetti();
  const g = room.game;
  const rv = g.review;
  const { remainingMs, seconds } = useCountdown(deadline);
  const people = Object.fromEntries(g.participants.map((p) => [p.id, p]));
  const winner = rv?.winnerId ? people[rv.winnerId] : null;
  const isLast = g.round >= g.totalRounds;

  // Running totals including this round (still provisional while the host reviews).
  const totals = Object.fromEntries(g.scores.map((s) => [s.playerId, s.total]));
  const rows = [...(rv?.results || [])]
    .map((r) => ({ ...r, player: people[r.playerId], runningTotal: (totals[r.playerId] || 0) + r.total }))
    .sort((a, b) => b.total - a.total || (a.submitOrder ?? 99) - (b.submitOrder ?? 99));

  const celebrated = useRef(false);
  useEffect(() => {
    if (celebrated.current) return;
    celebrated.current = true;
    if (rv?.winnerId === room.meId) {
      play('victory');
      burst({ particleCount: 160, spread: 100 });
    }
  }, [rv?.winnerId, room.meId, play, burst]);

  return (
    <>
      <TopBar />
      <Page className="flex flex-col gap-4">
        <GlassCard strong className="relative overflow-hidden p-5 sm:p-7">
          <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-white/10">
            <motion.div
              className="h-full bg-gradient-to-r from-neon-purple to-neon-pink"
              style={{ width: `${(remainingMs / (g.reviewMs || 1)) * 100}%` }}
            />
          </div>
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <LetterCircle letter={g.letter} size="sm" />
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-400">
                Round {g.round} of {g.totalRounds} · {rv?.endReason === 'timeout' ? "Time's up" : 'Everyone submitted'}
              </p>
              {winner ? (
                <motion.h1 initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-1 flex items-center justify-center gap-2 font-display text-2xl font-black sm:justify-start sm:text-3xl">
                  <Crown className="h-7 w-7 fill-amber-300 text-amber-300" />
                  {winner.id === room.meId ? 'You win this round!' : `${winner.username} wins!`}
                </motion.h1>
              ) : (
                <h1 className="mt-1 font-display text-2xl font-black text-slate-200 sm:text-3xl">No winner this round</h1>
              )}
              <p className="mt-1 text-sm text-slate-400">
                {isLast ? 'Final results' : 'Next round'} in <span className="font-bold tabular-nums text-white">{seconds}s</span>
                {isHost && ' — review answers below, tap one to reject or restore it.'}
              </p>
            </div>
            {isHost && (
              <Button icon={isLast ? Trophy : ChevronRight} onClick={continueRound}>
                {isLast ? 'Show results' : 'Next round'}
              </Button>
            )}
          </div>
        </GlassCard>

        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((r, idx) => (
            <GlassCard
              key={r.playerId}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={cn('p-4', r.playerId === rv.winnerId && 'border-amber-300/50 shadow-[0_0_30px_rgba(251,191,36,0.15)]')}
            >
              <div className="mb-3 flex items-center gap-3">
                <Avatar id={r.player?.avatar} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">
                    {r.player?.username}
                    {r.playerId === room.meId && <span className="ml-1 text-xs font-normal text-slate-400">(you)</span>}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                    {r.submitted ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {ordinal(r.submitOrder)} · {formatSeconds(r.submissionTime)}
                      </span>
                    ) : (
                      <span>Didn't submit</span>
                    )}
                    <span>Total {r.runningTotal}</span>
                  </p>
                </div>
                <div className="text-right">
                  <motion.p key={r.total} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="font-display text-2xl font-black text-gradient">
                    +{r.total}
                  </motion.p>
                  {r.speedBonus > 0 && (
                    <p className="flex items-center justify-end gap-0.5 text-xs font-bold text-amber-300">
                      <Zap className="h-3 w-3 fill-amber-300" /> +{r.speedBonus} speed
                    </p>
                  )}
                </div>
              </div>
              <ul className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((c) => {
                  const f = r.fields[c.key];
                  const content = (
                    <>
                      {f.valid ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> : <X className="h-3.5 w-3.5 shrink-0 text-rose-400" />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">{c.label}</span>
                        <span className={cn('block truncate text-sm', f.valid ? 'text-slate-100' : 'text-rose-200/80 line-through decoration-rose-400/60')}>
                          {f.value || '—'}
                        </span>
                      </span>
                    </>
                  );
                  const cls = cn(
                    'flex w-full items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left',
                    f.valid ? 'border-emerald-400/20 bg-emerald-500/[0.06]' : 'border-rose-400/20 bg-rose-500/[0.06]',
                  );
                  // The host can reject an answer the auto-check accepted, or restore one they rejected.
                  const canToggle = isHost && f.value && (f.hostInvalid || f.valid);
                  return (
                    <li key={c.key} title={f.reason || ''}>
                      {canToggle ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => review(r.playerId, c.key, !f.hostInvalid)}
                          className={cn(cls, 'transition hover:border-white/40')}
                          aria-label={`${f.hostInvalid ? 'Restore' : 'Reject'} ${r.player?.username}'s ${c.label} answer`}
                        >
                          {content}
                        </motion.button>
                      ) : (
                        <div className={cls}>{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </GlassCard>
          ))}
        </div>

        {isHost && (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Only you (the host) can mark answers invalid. Rejected answers score 0.
          </p>
        )}
      </Page>
    </>
  );
}
