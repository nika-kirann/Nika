import { motion, AnimatePresence } from 'framer-motion';
import { Check, Zap, Hourglass, WifiOff, Crown } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { formatSeconds, ordinal, cn } from '../../utils/format.js';

/**
 * Real-time player status during a round: who submitted, in what order, in how long.
 * Everything comes from the server's room state.
 */
export function LiveLeaderboard({ room, compact = false }) {
  const g = room.game;
  const statusById = Object.fromEntries((g?.status || []).map((s) => [s.playerId, s]));
  const scoreById = Object.fromEntries((g?.scores || []).map((s) => [s.playerId, s.total]));
  const rows = room.players
    .map((p) => ({ ...p, st: statusById[p.id], score: scoreById[p.id] ?? 0 }))
    .sort((a, b) => {
      const ao = a.st?.submitOrder ?? 99;
      const bo = b.st?.submitOrder ?? 99;
      return ao - bo || b.score - a.score;
    });

  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence initial={false}>
        {rows.map((p) => {
          const first = p.st?.submitOrder === 1;
          const me = p.id === room.meId;
          return (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                'flex items-center gap-3 rounded-2xl border px-3 py-2',
                first ? 'border-amber-300/50 bg-gradient-to-r from-amber-400/20 to-fuchsia-500/10 shadow-[0_0_24px_rgba(251,191,36,0.2)]' : 'border-white/10 bg-white/[0.04]',
                me && !first && 'border-neon-purple/40',
              )}
            >
              <div className="relative">
                <Avatar id={p.avatar} size={compact ? 'xs' : 'sm'} dim={!p.connected} />
                {first && <Crown className="absolute -right-1 -top-2 h-4 w-4 rotate-12 fill-amber-300 text-amber-300" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {p.username}
                  {me && <span className="ml-1 text-xs text-slate-400">(you)</span>}
                </p>
                <p className="text-xs text-slate-400">{p.score} pts</p>
              </div>
              {!p.connected ? (
                <span className="flex items-center gap-1 text-xs text-amber-300">
                  <WifiOff className="h-3.5 w-3.5" /> away
                </span>
              ) : p.st?.submitted ? (
                <motion.span
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cn('flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold', first ? 'bg-amber-300 text-night' : 'bg-emerald-500/20 text-emerald-300')}
                >
                  {first ? <Zap className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                  {ordinal(p.st.submitOrder)} · {formatSeconds(p.st.submissionTime)}
                </motion.span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Hourglass className="h-3.5 w-3.5 animate-pulse" /> typing
                </span>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
