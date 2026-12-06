import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { cn } from '../../utils/format.js';

/** Side-by-side couple scoreboard: total points, rounds won, correct answers, speed bonuses. */
export function CoupleScoreboard({ rows, meId, title = 'Couple scoreboard' }) {
  const [a, b] = rows;
  const lead = a && b && a.total !== b.total ? (a.total > b.total ? a.id : b.id) : null;
  const stats = [
    { key: 'total', label: 'Total points' },
    { key: 'wins', label: 'Rounds won' },
    { key: 'correct', label: 'Correct answers' },
    { key: 'speed', label: 'Speed bonuses' },
  ];
  return (
    <div>
      <h2 className="mb-3 text-center text-xs font-bold uppercase tracking-[0.25em] text-pink-200/80">{title}</h2>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-2 gap-y-2">
        {[a, null, b].map((p, i) =>
          p ? (
            <div key={p.id} className={cn('flex flex-col items-center gap-1 rounded-2xl p-2', lead === p.id && 'bg-pink-500/10')}>
              <div className="relative">
                <Avatar id={p.avatar} size="md" />
                {lead === p.id && <Crown className="absolute -top-3 left-1/2 h-4 w-4 -translate-x-1/2 fill-amber-300 text-amber-300" />}
              </div>
              <span className="max-w-[7rem] truncate text-sm font-bold">
                {p.username}
                {p.id === meId && <span className="ml-1 text-[11px] font-normal text-pink-200/70">(you)</span>}
              </span>
            </div>
          ) : (
            <span key={`h${i}`} className="text-xl heart-glow">❤️</span>
          ),
        )}
        {stats.map((s) => (
          <motion.div key={s.key} className="contents">
            <span className={cn('text-center font-display tabular-nums', s.key === 'total' ? 'text-2xl font-black text-gradient-love' : 'text-lg font-bold')}>{a?.[s.key] ?? 0}</span>
            <span className="text-center text-[10px] uppercase tracking-wider text-slate-400">{s.label}</span>
            <span className={cn('text-center font-display tabular-nums', s.key === 'total' ? 'text-2xl font-black text-gradient-love' : 'text-lg font-bold')}>{b?.[s.key] ?? 0}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
