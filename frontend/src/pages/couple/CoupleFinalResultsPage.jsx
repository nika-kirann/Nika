import { useEffect, useRef, useState } from 'react';
import { Home, TableProperties, Info, Heart } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar.jsx';
import { Page } from '../../components/layout/Page.jsx';
import { GlassCard } from '../../components/ui/GlassCard.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { RoundBreakdown } from '../../components/game/RoundBreakdown.jsx';
import { RoundDetails } from '../../components/game/RoundDetails.jsx';
import { CoupleFinale } from '../../components/game/CoupleFinale.jsx';
import { useGame } from '../../context/GameContext.jsx';
import { useSound } from '../../context/SoundContext.jsx';
import { useConfetti } from '../../hooks/useConfetti.js';
import { couplePair } from '../../utils/couple.js';

const LOVE_COLORS = ['#f472b6', '#fb7185', '#f9a8d4', '#c084fc', '#fde68a', '#ffffff'];

export default function CoupleFinalResultsPage() {
  const { room, isHost, rematch, leaveRoom } = useGame();
  const { play } = useSound();
  const { celebrate, burst } = useConfetti();
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);
  const res = room.lastResults;
  const pair = couplePair(res.ranking, res.playerOneId).filter(Boolean);
  const partnerHere = room.players.length === 2 && room.players.every((p) => p.connected);

  const fired = useRef(null);
  useEffect(() => {
    if (fired.current === res.gameId) return;
    fired.current = res.gameId;
    celebrate();
    setTimeout(() => burst({ particleCount: 120, spread: 120, colors: LOVE_COLORS, origin: { y: 0.4 } }), 600);
    play('victory');
  }, [res.gameId, celebrate, burst, play]);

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
      <Page className="mx-auto flex max-w-3xl flex-col gap-4">
        <GlassCard strong className="relative overflow-hidden px-4 py-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-200 via-pink-400 to-fuchsia-600" />
          <CoupleFinale pair={pair} winners={res.winners} isTie={res.isTie} playerOneId={res.playerOneId} meId={room.meId} />
          {res.endedEarly && (
            <p className="mx-auto mt-5 flex max-w-md items-center justify-center gap-2 text-sm text-slate-400">
              <Info className="h-4 w-4 shrink-0" /> The game ended early after {res.roundsPlayed} of {res.totalRounds} rounds.
            </p>
          )}
          <div className="relative mx-auto mt-8 grid max-w-md grid-cols-2 gap-2">
            <Button icon={Heart} onClick={onPlayAgain} loading={busy} disabled={(isHost && !partnerHere) || (!isHost && asked)}>
              {isHost ? 'PLAY AGAIN ❤' : asked ? 'Asked ❤' : 'PLAY AGAIN ❤'}
            </Button>
            <Button variant="secondary" icon={Home} onClick={leaveRoom}>
              BACK TO HOME
            </Button>
          </div>
          <p className="relative mt-2 text-center text-xs text-slate-400">
            {isHost ? (partnerHere ? 'Play Again starts a new match right away.' : 'Your partner needs to be here to play again.') : 'Play Again asks your partner (the host) for a rematch.'}
          </p>
        </GlassCard>

        <GlassCard className="p-4 sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
            <TableProperties className="h-5 w-5 text-neon-pink" /> Round-by-round
          </h2>
          <RoundBreakdown rounds={breakdown} players={pair} />
        </GlassCard>
        <GlassCard className="p-4 sm:p-5">
          <h2 className="mb-3 font-display text-lg font-bold">Every answer</h2>
          <RoundDetails rounds={res.rounds} players={pair} />
        </GlassCard>
      </Page>
    </>
  );
}
