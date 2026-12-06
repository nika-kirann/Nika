import { useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';

/** Ask for a mode's look while this page is shown ('CLASSIC' | 'COUPLE' | null = follow the room). */
export function usePageMode(mode) {
  const { setPageMode } = useGame();
  useEffect(() => {
    setPageMode(mode || null);
    return () => setPageMode(null);
  }, [mode, setPageMode]);
}
