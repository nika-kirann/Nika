import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ListOrdered, TableProperties } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { FinalLeaderboard, WinnerSpotlight } from '../components/game/Podium.jsx';
import { RoundBreakdown } from '../components/game/RoundBreakdown.jsx';
import { RoundDetails } from '../components/game/RoundDetails.jsx';
import { useGame } from '../context/GameContext.jsx';
import { api } from '../lib/api.js';
import { formatDate } from '../utils/format.js';
import { CATEGORIES } from '../utils/categories.js';
import { CoupleFinale } from '../components/game/CoupleFinale.jsx';
import { couplePair } from '../utils/couple.js';
import { usePageMode } from '../hooks/usePageMode.js';

/** Turns the saved game from the API into the same shape the live results screen uses. */
function toView(game) {
  const ranking = game.results.map((r) => ({
    id: r.player.id,
    username: r.player.username,
    avatar: r.player.avatar,
    rank: r.rank,
    total: r.totalScore,
    correct: r.correctAnswers,
    speed: r.speedBonus,
    wins: r.roundsWon,
  }));
  const rounds = game.rounds.map((r) => ({
    round: r.roundNumber,
    letter: r.letter,
    winnerId: r.winnerId,
    perPlayer: Object.fromEntries(
      r.answers.map((a) => [
        a.playerId,
        {
          total: a.points + a.speedBonus,
          points: a.points,
          speedBonus: a.speedBonus,
          answers: Object.fromEntries(CATEGORIES.map((c) => [c.key, a[c.key]])),
          invalid: a.invalid,
        },
      ]),
    ),
  }));
  return { ranking, rounds, winners: ranking.filter((p) => p.rank === 1) };
}

export default function GameDetailPage() {
  const { gameId } = useParams();
  const { profile } = useGame();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.game(gameId).then((r) => setData(r.game)).catch((e) => setError(e.message));
  }, [gameId]);

  const view = data && toView(data);
  const isCouple = data?.mode === 'COUPLE';
  usePageMode(isCouple ? 'COUPLE' : 'CLASSIC');
  const playerOneId = isCouple ? data.results.find((r) => r.player.userId === data.room.hostId)?.player.id : null;
  const me = view?.ranking.find((p) => data.results.find((r) => r.player.id === p.id)?.player.userId === profile.userId);

  return (
    <>
      <TopBar />
      <Page className="flex flex-col gap-4">
        <Link to="/history" className="inline-flex w-fit items-center gap-1 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> All games
        </Link>
        {error && <p className="text-rose-300">{error}</p>}
        {!data && !error && <Spinner label="Loading game…" />}
        {view && (
          <>
            <GlassCard strong className="relative overflow-hidden px-4 py-8">
              {isCouple ? (
                <CoupleFinale
                  pair={couplePair(view.ranking, playerOneId).filter(Boolean)}
                  winners={view.winners.map((w) => w.id)}
                  isTie={data.isTie}
                  playerOneId={playerOneId}
                  meId={me?.id}
                />
              ) : (
                <WinnerSpotlight winners={view.winners} isTie={data.isTie} />
              )}
              <p className="mt-4 text-center text-sm text-slate-400">
                {isCouple && '❤ Couple match · '}
                {formatDate(data.finishedAt)} · Room {data.room.roomCode} · {data.currentRound} rounds
              </p>
            </GlassCard>
            <div className="grid gap-4 lg:grid-cols-2">
              <GlassCard className="p-4 sm:p-5">
                <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
                  <ListOrdered className="h-5 w-5 text-neon-pink" /> Final leaderboard
                </h2>
                <FinalLeaderboard ranking={view.ranking} meId={me?.id} />
              </GlassCard>
              <GlassCard className="p-4 sm:p-5">
                <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
                  <TableProperties className="h-5 w-5 text-neon-cyan" /> Round-by-round
                </h2>
                <RoundBreakdown
                  rounds={view.rounds.map((r) => ({ ...r, totals: Object.fromEntries(Object.entries(r.perPlayer).map(([id, v]) => [id, v.total])) }))}
                  players={view.ranking}
                />
              </GlassCard>
            </div>
            <GlassCard className="p-4 sm:p-5">
              <h2 className="mb-3 font-display text-lg font-bold">Every answer</h2>
              <RoundDetails rounds={view.rounds} players={view.ranking} />
            </GlassCard>
          </>
        )}
      </Page>
    </>
  );
}
