import { AnimatePresence, motion } from 'framer-motion';
import { Send, Lock, Heart, Zap, CircleCheck, WifiOff } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar.jsx';
import { Page } from '../../components/layout/Page.jsx';
import { GlassCard } from '../../components/ui/GlassCard.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { LetterCircle } from '../../components/game/LetterCircle.jsx';
import { CategoryInput } from '../../components/game/CategoryInput.jsx';
import { HeartProgress } from '../../components/game/HeartProgress.jsx';
import { CountdownOverlay } from '../../components/game/CountdownOverlay.jsx';
import { useGame } from '../../context/GameContext.jsx';
import { useAnswerForm } from '../../hooks/useAnswerForm.js';
import { CATEGORIES } from '../../utils/categories.js';
import { couplePair } from '../../utils/couple.js';
import { formatSeconds, ordinal, cn } from '../../utils/format.js';

export default function CoupleGameplayPage() {
  const { room } = useGame();
  return room?.game ? <CoupleGameplayInner /> : null;
}

function PlayerProgress({ player, status, score, isMe, myValidCount }) {
  if (!player) return null;
  // Your own hearts update instantly as you type; your partner's come from the server.
  const filled = isMe && !status?.submitted ? myValidCount : status?.progress ?? 0;
  const first = status?.submitOrder === 1;
  return (
    <div className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-2 py-1.5', first && 'bg-pink-500/15 ring-1 ring-pink-300/50')}>
      <Avatar id={player.avatar} size="sm" dim={!player.connected} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate text-xs font-bold">
          <span className="truncate">{isMe ? 'You' : player.username}</span>
          <span className="shrink-0 font-display tabular-nums text-pink-300">{score}</span>
          {!player.connected && <WifiOff className="h-3 w-3 shrink-0 text-amber-300" />}
          {status?.submitted && (
            <span className="ml-auto flex shrink-0 items-center gap-0.5 rounded-full bg-pink-400/20 px-1.5 text-[10px] text-pink-100">
              {first ? <Zap className="h-3 w-3 fill-amber-300 text-amber-300" /> : <CircleCheck className="h-3 w-3" />}
              {formatSeconds(status.submissionTime)}
            </span>
          )}
        </p>
        <HeartProgress filled={filled} size="sm" />
      </div>
    </div>
  );
}

function CoupleGameplayInner() {
  const { room, g, me, answers, update, onSubmit, submitting, shake, focusNext, refFor, filled, validCount, locked, seconds } = useAnswerForm();
  const [one, two] = couplePair(room.players, room.creatorId);
  const statusById = Object.fromEntries(g.status.map((s) => [s.playerId, s]));
  const scoreById = Object.fromEntries(g.scores.map((s) => [s.playerId, s.total]));

  return (
    <>
      <TopBar />
      <AnimatePresence>{g.phase === 'COUNTDOWN' && <CountdownOverlay couple round={g.round} totalRounds={g.totalRounds} seconds={seconds} />}</AnimatePresence>

      <Page className="mx-auto flex max-w-2xl flex-col gap-4 pb-36">
        {/* TOP: branding, round, timer */}
        <GlassCard strong className="flex items-center justify-between gap-2 px-4 py-3">
          <div>
            <p className="flex items-center gap-1.5 font-display text-xs font-black uppercase tracking-[0.2em] text-pink-200">
              <Heart className="h-4 w-4 fill-pink-400 text-pink-400 animate-heartbeat" /> Couple Mode
            </p>
            <p className="mt-0.5 font-display text-xl font-black tabular-nums">
              ROUND {g.round}
              <span className="text-sm text-pink-200/60">/{g.totalRounds}</span>
            </p>
          </div>
          <span className="flex flex-col items-end text-right">
            <span className="rounded-full border border-pink-300/30 bg-pink-500/15 px-3 py-1 text-xs font-bold text-pink-100">No timer 💕</span>
            <span className="mt-1 text-[11px] text-pink-100/60">Round ends when you both submit</span>
          </span>
        </GlassCard>

        {/* CENTER: big glowing letter */}
        <div className="relative flex justify-center py-2">
          <motion.div className="absolute top-1/2 h-48 w-48 -translate-y-1/2 rounded-full bg-pink-500/30 blur-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 2.4 }} />
          <LetterCircle letter={g.letter} size="xl" />
          <span className="absolute left-[18%] top-2 text-2xl heart-glow animate-float">💗</span>
          <span className="absolute right-[18%] bottom-2 text-xl heart-glow animate-float [animation-delay:-3s]">💕</span>
        </div>

        <AnimatePresence>
          {me?.submitted && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="flex items-center gap-3 rounded-2xl border border-pink-300/40 bg-gradient-to-r from-rose-500/20 to-fuchsia-600/15 px-4 py-3"
            >
              <span className="text-2xl heart-glow">{me.submitOrder === 1 ? '💘' : '💞'}</span>
              <div>
                <p className="font-bold">
                  Submitted {ordinal(me.submitOrder)} in {formatSeconds(me.submissionTime)}
                  {me.submitOrder === 1 && ' — you were faster!'}
                </p>
                <p className="text-sm text-pink-100/70">Answers locked. Waiting for your partner…</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* BELOW: six answers + submit */}
        <motion.div animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.4 }} className="grid gap-3 sm:grid-cols-2">
          {CATEGORIES.map((c, i) => (
            <motion.div key={c.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }}>
              <CategoryInput
                category={{ ...c, color: 'from-rose-400 to-fuchsia-600' }}
                letter={g.letter}
                value={answers[c.key]}
                onChange={(v) => update(c.key, v)}
                locked={locked}
                maxLength={room.rules.maxAnswerLength}
                onEnter={() => focusNext(i)}
                inputRef={refFor(i)}
              />
            </motion.div>
          ))}
        </motion.div>
        <Button size="lg" className="w-full" icon={me?.submitted ? Lock : Send} onClick={onSubmit} loading={submitting} disabled={locked} variant={me?.submitted ? 'success' : 'primary'}>
          {me?.submitted ? 'SUBMITTED ❤' : `SUBMIT${filled < 6 ? ` · ${filled}/6` : ' ❤'}`}
        </Button>
      </Page>

      {/* BOTTOM: both players' live progress and scores */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-pink-300/20 bg-night/85 px-3 pt-2 backdrop-blur-xl safe-bottom">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          {[one, two].map((p) => (
            <PlayerProgress
              key={p?.id || 'none'}
              player={p}
              status={p && statusById[p.id]}
              score={p ? scoreById[p.id] ?? 0 : 0}
              isMe={p?.id === room.meId}
              myValidCount={validCount}
            />
          ))}
        </div>
      </div>
    </>
  );
}
