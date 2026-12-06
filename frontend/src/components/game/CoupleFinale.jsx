import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { HeartBurst } from './HeartBurst.jsx';
import { cn } from '../../utils/format.js';

/** Title and message for the end of a Couple Mode game. */
export function coupleOutcome({ isTie, winners, playerOneId }) {
  if (isTie) return { title: '💕 PERFECT MATCH!', message: "Neither of you lost. You're a perfect match!" };
  if (winners[0] === playerOneId) {
    return { title: '🏆 THE WORD CHAMPION ❤', message: 'Congratulations! You defeated your favourite person!' };
  }
  return { title: '🏆 THE WORD CHAMPION ❤', message: "Looks like love wasn't enough to beat those typing skills!" };
}

/** Both partners side by side with final score, rounds won and correct answers. */
export function CoupleFinale({ pair, winners, isTie, playerOneId, meId }) {
  const { title, message } = coupleOutcome({ isTie, winners, playerOneId });
  const champion = !isTie && pair.find((p) => p.id === winners[0]);
  return (
    <div className="relative text-center">
      <HeartBurst count={22} />
      <motion.h1
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 10 }}
        className="relative font-display text-2xl font-black tracking-wide text-gradient-love sm:text-4xl"
      >
        {title}
      </motion.h1>
      {champion && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="relative mt-1 font-display text-lg font-bold">
          {champion.id === meId ? 'You' : champion.username}
        </motion.p>
      )}
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="relative mx-auto mt-2 max-w-md text-pink-100/90">
        {message}
      </motion.p>

      <div className="relative mt-8 flex items-start justify-center gap-4 sm:gap-10">
        {pair.map((p, i) => {
          const won = isTie || winners.includes(p.id);
          return (
            <div key={p.id} className="contents">
              {i === 1 && (
                <motion.span className="mt-8 text-4xl heart-glow sm:text-5xl" animate={{ scale: [1, 1.25, 1, 1.12, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}>
                  {isTie ? '💞' : '❤️'}
                </motion.span>
              )}
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: 'spring', damping: 12, delay: 0.3 + i * 0.15 }}
                className="flex w-32 flex-col items-center sm:w-40"
              >
                <div className="relative">
                  {won && (
                    <motion.div className="absolute inset-[-8px] rounded-full bg-gradient-to-br from-amber-200 via-pink-400 to-fuchsia-500 blur-md" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 2 }} />
                  )}
                  <Avatar id={p.avatar} size="xl" className={cn('relative', won ? 'ring-4 ring-amber-200' : 'opacity-90')} />
                  {won && !isTie && <Crown className="absolute -top-7 left-1/2 h-9 w-9 -translate-x-1/2 -rotate-6 fill-amber-300 text-amber-400" />}
                </div>
                <p className="mt-3 max-w-full truncate font-display text-lg font-black">{p.username}</p>
                <p className="text-[11px] uppercase tracking-[0.2em] text-pink-200/60">Player {p.id === playerOneId ? 1 : 2}</p>
                <p className="mt-1 font-display text-4xl font-black tabular-nums text-gradient-love">{p.total}</p>
                <p className="text-xs text-slate-300">
                  {p.wins} {p.wins === 1 ? 'round' : 'rounds'} won · {p.correct} correct
                </p>
                {p.speed > 0 && <p className="text-xs text-amber-200">+{p.speed} speed bonus</p>}
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
