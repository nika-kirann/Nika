import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, X, ChevronRight, Trophy, Zap, Clock } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar.jsx';
import { Page } from '../../components/layout/Page.jsx';
import { GlassCard } from '../../components/ui/GlassCard.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { LetterCircle } from '../../components/game/LetterCircle.jsx';
import { HeartBurst } from '../../components/game/HeartBurst.jsx';
import { CoupleScoreboard } from '../../components/game/CoupleScoreboard.jsx';
import { useGame } from '../../context/GameContext.jsx';
import { useSound } from '../../context/SoundContext.jsx';
import { useConfetti } from '../../hooks/useConfetti.js';
import { CATEGORIES } from '../../utils/categories.js';
import { couplePair } from '../../utils/couple.js';
import { formatSeconds, cn } from '../../utils/format.js';

export default function CoupleRoundResultsPage() {
  const { room } = useGame();
  return room?.game?.review ? <Inner /> : null;
}

function Inner() {
  const { room, isHost, review, continueRound } = useGame();
  const { play } = useSound();
  const { burst } = useConfetti();
  const g = room.game;
  const rv = g.review;
  const [one, two] = couplePair(g.participants, room.creatorId);
  const pair = [one, two].filter(Boolean);
  const res = Object.fromEntries(rv.results.map((r) => [r.playerId, r]));
  const winner = pair.find((p) => p.id === rv.winnerId) || null;
  const isLast = g.round >= g.totalRounds;

  const scoreRows = pair.map((p) => {
    const s = g.scores.find((x) => x.playerId === p.id) || { total: 0, wins: 0, correct: 0, speed: 0 };
    const r = res[p.id];
    return {
      ...p,
      total: s.total + (r?.total || 0),
      wins: s.wins + (rv.winnerId === p.id ? 1 : 0),
      correct: s.correct + (r?.correct || 0),
      speed: s.speed + (r?.speedBonus || 0),
    };
  });

  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    if (rv.winnerId === room.meId) {
      play('victory');
      burst({ particleCount: 120, colors: ['#f472b6', '#fb7185', '#f9a8d4', '#c084fc', '#ffffff'], shapes: ['circle'] });
    } else play('roundEnd');
  }, [rv.winnerId, room.meId, play, burst]);

  return (
    <>
      <TopBar />
      <Page className="mx-auto flex max-w-2xl flex-col gap-4">
        {/* Winner moment */}
        <GlassCard strong className="relative overflow-hidden px-4 pb-6 pt-5 text-center">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-300 via-pink-500 to-fuchsia-600" />
          {winner && <HeartBurst />}
          <div className="relative flex items-center justify-center gap-3">
            <LetterCircle letter={g.letter} size="sm" />
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-pink-200/80">
              Round {g.round} of {g.totalRounds}
            </p>
          </div>

          {winner ? (
            <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 10 }} className="relative mt-12 flex flex-col items-center">
              <div className="relative">
                <motion.span className="absolute inset-[-18px] flex items-center justify-center text-[7.5rem] leading-none heart-glow" animate={{ scale: [1, 1.12, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
                  ❤️
                </motion.span>
                <Avatar id={winner.avatar} size="lg" className="relative ring-4 ring-pink-200" />
              </div>
              <h1 className="mt-6 font-display text-2xl font-black sm:text-3xl">
                💘 {winner.id === room.meId ? 'You win this round!' : `${winner.username} wins this round!`}
              </h1>
            </motion.div>
          ) : (
            <div className="mt-4">
              <p className="text-5xl">💞</p>
              <h1 className="mt-2 font-display text-2xl font-black">No winner this round</h1>
            </div>
          )}

          {rv.loveMessage && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="relative mx-auto mt-4 max-w-md rounded-2xl border border-pink-300/30 bg-pink-500/10 px-4 py-3 font-display text-base font-semibold italic text-pink-50"
            >
              “{rv.loveMessage}”
            </motion.p>
          )}

          {/* No timer in Couple Mode: either partner moves on when you're both ready. */}
          <div className="relative mt-5 flex flex-col items-center gap-1.5">
            <Button icon={isLast ? Trophy : ChevronRight} onClick={continueRound}>
              {isLast ? 'Show results' : 'Next round'}
            </Button>
            <p className="text-xs text-pink-100/60">Take your time — either of you can continue.</p>
          </div>
        </GlassCard>

        {/* Both players' answers side by side */}
        <GlassCard className="p-3 sm:p-5">
          <div className="grid grid-cols-[4.5rem_1fr_1fr] items-center gap-2 sm:grid-cols-[6rem_1fr_1fr]">
            <span />
            {pair.map((p) => {
              const r = res[p.id];
              return (
                <div key={p.id} className={cn('flex flex-col items-center gap-1 rounded-2xl p-2 text-center', rv.winnerId === p.id && 'bg-pink-500/15 ring-1 ring-pink-300/60')}>
                  <Avatar id={p.avatar} size="sm" />
                  <span className="max-w-full truncate text-sm font-bold">{p.id === room.meId ? 'You' : p.username}</span>
                  <span className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" /> {r?.submitted ? formatSeconds(r.submissionTime) : 'not submitted'}
                  </span>
                </div>
              );
            })}
            {CATEGORIES.map((c) => (
              <div key={c.key} className="contents">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-pink-200/70">
                  <c.icon className="h-3.5 w-3.5" /> {c.label}
                </span>
                {pair.map((p) => {
                  const f = res[p.id]?.fields[c.key];
                  if (!f) return <span key={p.id} />;
                  const canToggle = isHost && f.value && (f.hostInvalid || f.valid);
                  const body = (
                    <>
                      {f.valid ? <Check className="h-4 w-4 shrink-0 text-emerald-300" /> : <X className="h-4 w-4 shrink-0 text-rose-300" />}
                      <span className={cn('min-w-0 truncate text-sm', !f.valid && 'text-rose-200/80 line-through')}>{f.value || '—'}</span>
                    </>
                  );
                  const cls = cn(
                    'flex w-full min-w-0 items-center gap-1.5 rounded-xl border px-2 py-1.5 text-left',
                    f.valid ? 'border-emerald-300/20 bg-emerald-400/[0.07]' : 'border-rose-300/25 bg-rose-500/[0.08]',
                  );
                  return canToggle ? (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => review(p.id, c.key, !f.hostInvalid)}
                      className={cn(cls, 'hover:border-white/40')}
                      title={f.reason || ''}
                      aria-label={`${f.hostInvalid ? 'Restore' : 'Reject'} ${p.username}'s ${c.label} answer`}
                    >
                      {body}
                    </button>
                  ) : (
                    <div key={p.id} className={cls} title={f.reason || ''}>
                      {body}
                    </div>
                  );
                })}
              </div>
            ))}
            <span className="text-[11px] font-bold uppercase tracking-wider text-pink-200/70">Points</span>
            {pair.map((p) => {
              const r = res[p.id];
              return (
                <div key={p.id} className="text-center">
                  <motion.p key={r?.total} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="font-display text-2xl font-black text-gradient-love">
                    +{r?.total ?? 0}
                  </motion.p>
                  <p className="text-[11px] text-slate-400">
                    {r?.correct ?? 0} correct
                    {r?.speedBonus > 0 && (
                      <span className="ml-1 inline-flex items-center font-bold text-amber-300">
                        <Zap className="h-3 w-3 fill-amber-300" />+{r.speedBonus}
                      </span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
          {isHost && <p className="mt-3 text-center text-[11px] text-slate-400">As host, tap an answer to reject or restore it.</p>}
        </GlassCard>

        <GlassCard className="p-4">
          <CoupleScoreboard rows={scoreRows} meId={room.meId} />
        </GlassCard>
      </Page>
    </>
  );
}
