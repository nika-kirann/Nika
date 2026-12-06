import { motion } from 'framer-motion';
import { Gamepad2, Heart, Check } from 'lucide-react';
import { cn } from '../../utils/format.js';

export const MODE_INFO = {
  CLASSIC: {
    id: 'CLASSIC',
    title: 'Classic Mode',
    emoji: '🎮',
    icon: Gamepad2,
    points: ['2–10 players', 'Competitive multiplayer', '10 rounds', 'Standard leaderboard'],
    gradient: 'from-violet-600/40 via-fuchsia-600/20 to-transparent',
    ring: 'border-violet-400/70 shadow-[0_0_40px_rgba(168,85,247,0.35)]',
    badge: 'from-violet-500 to-fuchsia-500',
  },
  COUPLE: {
    id: 'COUPLE',
    title: 'Couple Mode',
    emoji: '❤',
    icon: Heart,
    points: ['Exactly 2 players', 'Designed for couples', 'Romantic theme', '10 rounds · no timer', 'Special couple winner experience'],
    gradient: 'from-rose-500/40 via-pink-500/20 to-transparent',
    ring: 'border-pink-300/80 shadow-[0_0_40px_rgba(244,114,182,0.45)]',
    badge: 'from-rose-400 to-pink-600',
  },
};

/** The two game mode cards. Selecting one re-themes the page with an animated transition. */
export function ModeCards({ value, onChange }) {
  return (
    <div className="grid w-full grid-cols-2 gap-3" role="radiogroup" aria-label="Game mode">
      {Object.values(MODE_INFO).map((m) => {
        const selected = value === m.id;
        const Icon = m.icon;
        return (
          <motion.button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(m.id)}
            whileTap={{ scale: 0.96 }}
            animate={{ y: selected ? -4 : 0, scale: selected ? 1.02 : 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className={cn(
              'relative overflow-hidden rounded-3xl border bg-white/[0.06] p-4 text-left backdrop-blur-xl transition-colors sm:p-5',
              selected ? m.ring : 'border-white/10 opacity-80 hover:opacity-100',
            )}
          >
            <motion.div
              className={cn('absolute inset-0 bg-gradient-to-br', m.gradient)}
              animate={{ opacity: selected ? 1 : 0.25 }}
              transition={{ duration: 0.4 }}
            />
            <div className="relative">
              <div className="mb-3 flex items-center justify-between">
                <span className={cn('flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg', m.badge)}>
                  <Icon className={cn('h-5 w-5 text-white', m.id === 'COUPLE' && 'fill-white animate-heartbeat')} />
                </span>
                {selected && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-night">
                    <Check className="h-4 w-4" />
                  </motion.span>
                )}
              </div>
              <h3 className="font-display text-sm font-black uppercase tracking-wide sm:text-base">
                {m.title} <span>{m.emoji}</span>
              </h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-300 sm:text-sm">
                {m.points.map((p) => (
                  <li key={p} className="flex items-start gap-1.5">
                    <span className={m.id === 'COUPLE' ? 'text-pink-300' : 'text-violet-300'}>{m.id === 'COUPLE' ? '♥' : '•'}</span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
