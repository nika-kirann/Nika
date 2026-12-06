import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { History, Search, Trophy, ChevronRight, Gamepad2, Heart } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { useGame } from '../context/GameContext.jsx';
import { api } from '../lib/api.js';
import { formatDate, cn } from '../utils/format.js';
import { usePageMode } from '../hooks/usePageMode.js';

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'CLASSIC', label: 'Classic 🎮' },
  { id: 'COUPLE', label: 'Couple ❤' },
];

/** Couple match row: "Ana 320 ❤ 290 Ben" with the winner (or perfect match). */
function CoupleRow({ game, userId, i }) {
  const one = game.results.find((r) => r.player.userId === game.room.hostId) || game.results[0];
  const two = game.results.find((r) => r !== one);
  const mine = game.results.find((r) => r.player.userId === userId);
  const winner = game.isTie ? null : game.results.find((r) => r.rank === 1);
  return (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
      <Link to={`/history/${game.id}`} className="glass flex items-center gap-3 border-pink-300/25 bg-gradient-to-r from-rose-500/10 to-fuchsia-600/10 p-3 transition hover:border-pink-300/60 sm:p-4">
        <Heart className="h-5 w-5 shrink-0 fill-pink-400 text-pink-400" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-semibold sm:text-base">
            {[one, two].filter(Boolean).map((r, idx) => (
              <span key={r.player.id} className={cn('flex min-w-0 items-center gap-1.5', idx === 1 && 'flex-row-reverse')}>
                <Avatar id={r.player.avatar} size="xs" />
                <span className="truncate">{r.player.userId === userId ? 'You' : r.player.username}</span>
                <b className="font-display tabular-nums text-pink-200">{r.totalScore}</b>
                {idx === 0 && <span className="text-xs">❤</span>}
              </span>
            ))}
          </div>
          <p className="truncate text-xs text-slate-400">
            {formatDate(game.finishedAt)} · {game.isTie ? '💕 Perfect match' : `🏆 ${winner?.player.username} won`}
            {mine && !game.isTie && (mine.rank === 1 ? ' · you won' : ' · partner won')}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-slate-500" />
      </Link>
    </motion.li>
  );
}

function GameRow({ game, userId, i }) {
  if (game.mode === 'COUPLE') return <CoupleRow game={game} userId={userId} i={i} />;
  const mine = game.results.find((r) => r.player.userId === userId);
  const winners = game.results.filter((r) => r.rank === 1);
  return (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
      <Link to={`/history/${game.id}`} className="glass flex items-center gap-3 p-3 transition hover:border-neon-pink/40 hover:bg-white/[0.09] sm:p-4">
        <div className="flex -space-x-3">
          {game.results.slice(0, 3).map((r) => (
            <Avatar key={r.player.id} id={r.player.avatar} size="sm" className="ring-navy" />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate font-semibold">
            <Trophy className="h-4 w-4 shrink-0 text-amber-300" />
            {winners.map((w) => w.player.username).join(' & ')}
            {game.isTie && <span className="rounded bg-white/10 px-1.5 text-[10px] uppercase">tie</span>}
          </p>
          <p className="truncate text-xs text-slate-400">
            {formatDate(game.finishedAt)} · Room {game.room.roomCode} · {game.results.length} players · {game.currentRound} rounds
          </p>
        </div>
        {mine && (
          <div className="text-right">
            <p className="font-display text-lg font-black">#{mine.rank}</p>
            <p className="text-xs text-slate-400">{mine.totalScore} pts</p>
          </div>
        )}
        <ChevronRight className="h-5 w-5 text-slate-500" />
      </Link>
    </motion.li>
  );
}

export default function HistoryPage() {
  const { profile } = useGame();
  const [params, setParams] = useSearchParams();
  const mode = ['CLASSIC', 'COUPLE'].includes(params.get('mode')) ? params.get('mode') : '';
  usePageMode(mode === 'COUPLE' ? 'COUPLE' : 'CLASSIC');
  const [games, setGames] = useState(null);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [search, setSearch] = useState(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!profile.userId) {
      setGames([]);
      return;
    }
    setGames(null);
    api
      .gamesForUser(profile.userId, mode)
      .then((r) => setGames(r.games))
      .catch((e) => {
        setError(e.message);
        setGames([]);
      });
  }, [profile.userId, mode]);

  const onSearch = async (e) => {
    e.preventDefault();
    if (code.length !== 6) return;
    setSearching(true);
    try {
      const r = await api.gamesForRoom(code, mode);
      setSearch({ code, games: r.games });
    } catch (err) {
      setSearch({ code, games: [], error: err.message });
    }
    setSearching(false);
  };

  return (
    <>
      <TopBar />
      <Page className="mx-auto max-w-3xl">
        <h1 className="flex items-center gap-3 font-display text-2xl font-black sm:text-3xl">
          <History className="h-7 w-7 text-neon-pink" /> Game history
        </h1>
        <p className="mt-1 text-slate-400">Completed games are saved so you can review every round and answer.</p>

        <div className="mt-6 flex gap-2" role="tablist" aria-label="Filter by mode">
          {FILTERS.map((f) => (
            <button
              key={f.id || 'all'}
              type="button"
              role="tab"
              aria-selected={mode === f.id}
              onClick={() => {
                setSearch(null);
                setParams(f.id ? { mode: f.id } : {}, { replace: true });
              }}
              className={cn(
                'rounded-full border px-4 py-1.5 text-sm font-semibold transition',
                mode === f.id ? 'border-neon-pink/60 bg-neon-pink/20 text-white' : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <form onSubmit={onSearch} className="mt-4 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
            placeholder="Find games by room code"
            aria-label="Room code"
            className="h-12 flex-1 rounded-2xl border border-white/10 bg-white/[0.06] px-4 font-semibold tracking-widest placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-neon-pink/70 focus:outline-none"
          />
          <Button type="submit" icon={Search} loading={searching} disabled={code.length !== 6}>
            <span className="hidden sm:inline">Search</span>
          </Button>
        </form>

        {search && (
          <section className="mt-6">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Room {search.code}</h2>
            {search.games.length ? (
              <ul className="flex flex-col gap-2">
                {search.games.map((g, i) => <GameRow key={g.id} game={g} userId={profile.userId} i={i} />)}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">{search.error || 'No finished games for that room code.'}</p>
            )}
          </section>
        )}

        <section className="mt-8">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Your games on this device</h2>
          {games === null ? (
            <Spinner label="Loading your games…" />
          ) : games.length ? (
            <ul className="flex flex-col gap-2">
              {games.map((g, i) => <GameRow key={g.id} game={g} userId={profile.userId} i={i} />)}
            </ul>
          ) : (
            <GlassCard className="flex flex-col items-center gap-3 p-8 text-center">
              <Gamepad2 className="h-10 w-10 text-slate-500" />
              <p className="text-slate-300">{error || 'No finished games yet. Play one and it will show up here!'}</p>
              <Link to="/play">
                <Button size="sm">Play now</Button>
              </Link>
            </GlassCard>
          )}
        </section>
      </Page>
      <Footer />
    </>
  );
}
