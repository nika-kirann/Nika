import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Home, ListOrdered, TableProperties, Info } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { RoundBreakdown } from '../components/game/RoundBreakdown.jsx';
import { RoundDetails } from '../components/game/RoundDetails.jsx';
import { FinalLeaderboard, WinnerSpotlight } from '../components/game/Podium.jsx';
import { useGame } from '../context/GameContext.jsx';
import { useSound } from '../context/SoundContext.jsx';
import { useConfetti } from '../hooks/useConfetti.js';

export default function FinalResultsPage() {
  const { room, isHost, rematch, dismissResults } = useGame();
  const { play } = useSound();
  const { celebrate } = useConfetti();
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);
  const res = room.lastResults;
  const winners = res.ranking.filter((p) => res.winners.includes(p.id));
  const connected = room.players.filter((p) => p.connected).length;

  const fired = useRef(null);
  useEffect(() => {
    if (fired.current === res.gameId) return;
    fired.current = res.gameId;
    celebrate();
    play('victory');
  }, [res.gameId, celebrate, play]);

  const onPlayAgain = async () => {
    setBusy(true);
    const r = await rematch();
    setBusy(false);
    if (r.ok && !r.started) setAsked(true);
  };

  const breakdown = res.rounds.map((r) => ({
    round: r.round,
    letter: r.letter,
    winnerId: r.winnerId,
    totals: Object.fromEntries(Object.entries(r.perPlayer).map(([id, v]) => [id, v.total])),
  }));

  return (
    <>
      <TopBar />
      <Page className="flex flex-col gap-4">
        <GlassCard strong className="relative overflow-hidden px-4 py-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-300 via-neon-pink to-neon-purple" />
          <WinnerSpotlight winners={winners} isTie={res.isTie} />
          {res.endedEarly && (
            <p className="mx-auto mt-5 flex max-w-md items-center justify-center gap-2 text-center text-sm text-slate-400">
              <Info className="h-4 w-4 shrink-0" /> The game ended early after {res.roundsPlayed} of {res.totalRounds} rounds.
            </p>
          )}
          <div className="mx-auto mt-7 grid max-w-md grid-cols-2 gap-2">
            <Button
              icon={RotateCcw}
              onClick={onPlayAgain}
              loading={busy}
              disabled={(isHost && connected < room.rules.minPlayers) || (!isHost && asked)}
            >
              {isHost ? 'Play Again' : asked ? 'Asked host' : 'Play Again'}
            </Button>
            <Button variant="secondary" icon={Home} onClick={() => dismissResults(res.gameId)}>
              Return to Lobby
            </Button>
          </div>
          {isHost && connected < room.rules.minPlayers && (
            <p className="mt-2 text-center text-xs text-slate-400">Need {room.rules.minPlayers} connected players to play again.</p>
          )}
          {!isHost && <p className="mt-2 text-center text-xs text-slate-400">Play Again asks the host to start a rematch.</p>}
        </GlassCard>

        <div className="grid gap-4 lg:grid-cols-2">
          <GlassCard className="p-4 sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
              <ListOrdered className="h-5 w-5 text-neon-pink" /> Final leaderboard
            </h2>
            <FinalLeaderboard ranking={res.ranking} meId={room.meId} />
          </GlassCard>
          <GlassCard className="p-4 sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
              <TableProperties className="h-5 w-5 text-neon-cyan" /> Round-by-round
            </h2>
            <RoundBreakdown rounds={breakdown} players={res.ranking} />
          </GlassCard>
        </div>

        <GlassCard className="p-4 sm:p-5">
          <h2 className="mb-3 font-display text-lg font-bold">Every answer</h2>
          <RoundDetails rounds={res.rounds} players={res.ranking} />
        </GlassCard>
      </Page>
    </>
  );
}
