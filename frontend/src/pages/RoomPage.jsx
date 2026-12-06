import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Navigate, useParams } from 'react-router-dom';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { useGame } from '../context/GameContext.jsx';
import LobbyPage from './LobbyPage.jsx';
import GameplayPage from './GameplayPage.jsx';
import RoundResultsPage from './RoundResultsPage.jsx';
import FinalResultsPage from './FinalResultsPage.jsx';
import CoupleLobbyPage from './couple/CoupleLobbyPage.jsx';
import CoupleGameplayPage from './couple/CoupleGameplayPage.jsx';
import CoupleRoundResultsPage from './couple/CoupleRoundResultsPage.jsx';
import CoupleFinalResultsPage from './couple/CoupleFinalResultsPage.jsx';

/**
 * /room/:code — the server's room state decides which screen is shown:
 * lobby → gameplay (countdown/active) → round results (review) → final results.
 */
export default function RoomPage() {
  const { code } = useParams();
  const { room, resuming, connection, dismissedResults } = useGame();
  const upper = (code || '').toUpperCase();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [room?.status, room?.game?.phase]);

  if (!room || room.code !== upper) {
    if (resuming || connection === 'connecting') {
      return (
        <>
          <TopBar />
          <Spinner label="Reconnecting to your room…" />
        </>
      );
    }
    return <Navigate to={`/play?mode=join&code=${encodeURIComponent(upper)}`} replace />;
  }

  let view = 'lobby';
  if (room.status === 'PLAYING' && room.game) view = room.game.phase === 'REVIEW' ? 'review' : 'play';
  else if (room.lastResults && dismissedResults !== room.lastResults.gameId) view = 'results';

  const screens =
    room.mode === 'COUPLE'
      ? {
          lobby: <CoupleLobbyPage />,
          play: <CoupleGameplayPage />,
          review: <CoupleRoundResultsPage />,
          results: <CoupleFinalResultsPage />,
        }
      : {
          lobby: <LobbyPage />,
          play: <GameplayPage />,
          review: <RoundResultsPage />,
          results: <FinalResultsPage />,
        };
  const viewKey = view === 'play' || view === 'review' ? `${view}-${room.game.round}` : view;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={viewKey}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24 }}
        transition={{ duration: 0.25 }}
        className="flex min-h-dvh flex-col"
      >
        {screens[view]}
      </motion.div>
    </AnimatePresence>
  );
}
