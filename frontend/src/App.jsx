import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Info } from 'lucide-react';
import { AnimatedBackground } from './components/layout/AnimatedBackground.jsx';
import { CoupleBackground } from './components/layout/CoupleBackground.jsx';
import { ConnectionBanner } from './components/layout/ConnectionBanner.jsx';
import { Modal } from './components/ui/Modal.jsx';
import { Button } from './components/ui/Button.jsx';
import { useGame } from './context/GameContext.jsx';
import LandingPage from './pages/LandingPage.jsx';
import PlayPage from './pages/PlayPage.jsx';
import RoomPage from './pages/RoomPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import GameDetailPage from './pages/GameDetailPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  const location = useLocation();
  const { notice, clearNotice, theme } = useGame();

  useEffect(() => {
    document.documentElement.classList.toggle('theme-couple', theme === 'couple');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'couple' ? '#14071c' : '#0b0b24');
  }, [theme]);
  // Every /room/:code view shares one key so switching lobby → game → results animates inside RoomPage.
  const key = location.pathname.startsWith('/room/') ? 'room' : location.pathname;

  return (
    <div className="relative flex min-h-dvh flex-col">
      {theme === 'couple' ? <CoupleBackground /> : <AnimatedBackground />}
      <AnimatePresence mode="wait">
        <Routes location={location} key={key}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/room/:code" element={<RoomPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:gameId" element={<GameDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AnimatePresence>
      <ConnectionBanner />
      <Modal
        open={Boolean(notice)}
        onClose={clearNotice}
        title={notice?.title || ''}
        icon={Info}
        actions={<Button onClick={clearNotice}>OK</Button>}
      >
        {notice?.message}
      </Modal>
    </div>
  );
}
