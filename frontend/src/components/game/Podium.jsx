import { motion } from 'framer-motion';
import { Trophy, Medal, Award, Check, Zap, Crown } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { cn } from '../../utils/format.js';

const PLACE = {
  1: { label: 'Gold', icon: Trophy, card: 'border-amber-300/60 bg-gradient-to-r from-amber-400/25 via-yellow-300/10 to-transparent shadow-[0_0_30px_rgba(251,191,36,0.2)]', badge: 'bg-gradient-to-br from-yellow-200 to-amber-500 text-night' },
  2: { label: 'Silver', icon: Medal, card: 'border-slate-300/50 bg-gradient-to-r from-slate-300/20 to-transparent', badge: 'bg-gradient-to-br from-white to-slate-400 text-night' },
  3: { label: 'Bronze', icon: Award, card: 'border-orange-400/50 bg-gradient-to-r from-orange-500/20 to-transparent', badge: 'bg-gradient-to-br from-orange-300 to-amber-700 text-night' },
};

/** Final leaderboard rows with gold / silver / bronze styling. */
export function FinalLeaderboard({ ranking, meId }) {
  return (
    <ol className="flex flex-col gap-2">
      {ranking.map((p, i) => {
        const place = PLACE[p.rank];
        const Icon = place?.icon;
        return (
          <motion.li
            key={p.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + i * 0.08 }}
            className={cn('flex items-center gap-3 rounded-2xl border p-3', place ? place.card : 'border-white/10 bg-white/[0.04]')}
          >
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-black', place ? place.badge : 'bg-white/10 text-slate-300')}>
              {Icon ? <Icon className="h-4 w-4" /> : p.rank}
            </span>
            <Avatar id={p.avatar} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">
                {p.username}
                {p.id === meId && <span className="ml-1 text-xs font-normal text-slate-400">(you)</span>}
              </p>
              <p className="flex flex-wrap gap-x-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3 text-emerald-400" />{p.correct} correct</span>
                <span className="inline-flex items-center gap-1"><Zap className="h-3 w-3 text-amber-300" />+{p.speed} speed</span>
                <span className="inline-flex items-center gap-1"><Crown className="h-3 w-3 text-fuchsia-300" />{p.wins} won</span>
              </p>
            </div>
            <span className="font-display text-xl font-black tabular-nums">{p.total}</span>
          </motion.li>
        );
      })}
    </ol>
  );
}

export function WinnerSpotlight({ winners, isTie }) {
  return (
    <div className="flex flex-col items-center text-center">
      <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', damping: 10, delay: 0.1 }}>
        <Trophy className="h-14 w-14 fill-amber-300/30 text-amber-300 drop-shadow-[0_0_25px_rgba(251,191,36,0.7)]" />
      </motion.div>
      <p className="mt-2 font-display text-sm font-black uppercase tracking-[0.4em] text-amber-200">{isTie ? "It's a tie!" : 'Winner'}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-6">
        {winners.map((w, i) => (
          <motion.div
            key={w.id}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', damping: 12, delay: 0.25 + i * 0.1 }}
            className="flex flex-col items-center"
          >
            <div className="relative">
              <motion.div className="absolute inset-[-8px] rounded-full bg-gradient-to-br from-amber-300 via-neon-pink to-neon-purple blur-md" animate={{ opacity: [0.6, 1, 0.6] }} transition={{ repeat: Infinity, duration: 2 }} />
              <Avatar id={w.avatar} size="xl" className="relative ring-4 ring-amber-300" />
              <Crown className="absolute -top-6 left-1/2 h-9 w-9 -translate-x-1/2 -rotate-6 fill-amber-300 text-amber-400" />
            </div>
            <p className="mt-4 font-display text-2xl font-black sm:text-3xl">{w.username}</p>
            <p className="text-gradient font-display text-4xl font-black tabular-nums">{w.total}</p>
            <p className="text-sm text-slate-300">points · {w.wins} {w.wins === 1 ? 'round' : 'rounds'} won</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
