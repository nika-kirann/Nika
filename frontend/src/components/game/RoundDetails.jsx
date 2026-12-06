import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Crown, Zap } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { CATEGORIES } from '../../utils/categories.js';
import { cn } from '../../utils/format.js';

/**
 * Expandable per-round answers. rounds: [{ round, letter, winnerId, perPlayer: { id: { total, points, speedBonus, answers, invalid } } }]
 */
export function RoundDetails({ rounds, players }) {
  const [open, setOpen] = useState(null);
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  return (
    <div className="flex flex-col gap-2">
      {rounds.map((r) => {
        const isOpen = open === r.round;
        const winner = byId[r.winnerId];
        return (
          <div key={r.round} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : r.round)}
              aria-expanded={isOpen}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-white/[0.04]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-neon-purple to-neon-pink font-display text-sm font-black">
                {r.letter}
              </span>
              <span className="flex-1 text-sm">
                <span className="font-semibold">Round {r.round}</span>
                <span className="ml-2 text-slate-400">
                  {winner ? (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Crown className="h-3.5 w-3.5 fill-amber-300" /> {winner.username}
                    </span>
                  ) : (
                    'No winner'
                  )}
                </span>
              </span>
              <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', isOpen && 'rotate-180')} />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                  <div className="scrollbar-thin overflow-x-auto px-3 pb-3">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500">
                          <th className="py-1 pr-2">Player</th>
                          {CATEGORIES.map((c) => (
                            <th key={c.key} className="py-1 pr-2">{c.label}</th>
                          ))}
                          <th className="py-1 text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {players.map((p) => {
                          const pp = r.perPlayer?.[p.id];
                          if (!pp) return null;
                          return (
                            <tr key={p.id} className="border-t border-white/5">
                              <td className="py-1.5 pr-2">
                                <span className="flex items-center gap-2">
                                  <Avatar id={p.avatar} size="xs" />
                                  <span className="max-w-[6rem] truncate">{p.username}</span>
                                </span>
                              </td>
                              {CATEGORIES.map((c) => {
                                const bad = pp.invalid?.includes(c.key);
                                return (
                                  <td key={c.key} className={cn('max-w-[7rem] truncate py-1.5 pr-2', bad ? 'text-rose-300/70 line-through' : 'text-emerald-200')}>
                                    {pp.answers?.[c.key] || '—'}
                                  </td>
                                );
                              })}
                              <td className="py-1.5 text-right font-bold tabular-nums">
                                {pp.total}
                                {pp.speedBonus > 0 && (
                                  <span className="ml-1 inline-flex items-center text-xs text-amber-300">
                                    <Zap className="h-3 w-3 fill-amber-300" />
                                    {pp.speedBonus}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
