import { Crown } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';

/**
 * Round-by-round score table. rounds: [{ round, letter, winnerId, totals: { playerId: points } }]
 * players: [{ id, username, avatar }]
 */
export function RoundBreakdown({ rounds, players }) {
  if (!rounds?.length) return null;
  return (
    <div className="scrollbar-thin -mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-y-1 text-sm" style={{ minWidth: 90 + players.length * 72 }}>
        <thead>
          <tr className="text-xs uppercase tracking-wider text-slate-400">
            <th className="sticky left-0 z-10 bg-navy/90 px-2 py-2 text-left backdrop-blur">Round</th>
            {players.map((p) => (
              <th key={p.id} className="px-2 py-2 text-center font-semibold">
                <div className="flex flex-col items-center gap-1">
                  <Avatar id={p.avatar} size="xs" />
                  <span className="max-w-[5rem] truncate normal-case tracking-normal text-slate-200">{p.username}</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rounds.map((r) => (
            <tr key={r.round} className="bg-white/[0.04]">
              <td className="sticky left-0 z-10 rounded-l-xl bg-navy/90 px-2 py-2 backdrop-blur">
                <span className="font-semibold text-slate-300">{r.round}</span>
                <span className="ml-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-neon-purple to-neon-pink font-display text-xs font-black text-white">
                  {r.letter}
                </span>
              </td>
              {players.map((p, i) => {
                const won = r.winnerId === p.id;
                return (
                  <td key={p.id} className={`px-2 py-2 text-center tabular-nums ${i === players.length - 1 ? 'rounded-r-xl' : ''}`}>
                    <span className={won ? 'inline-flex items-center gap-1 font-bold text-amber-300' : 'text-slate-200'}>
                      {won && <Crown className="h-3.5 w-3.5 fill-amber-300" />}
                      {r.totals[p.id] ?? 0}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
