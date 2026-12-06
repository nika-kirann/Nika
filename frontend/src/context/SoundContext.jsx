import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { sound } from '../lib/sound.js';
import { storage } from '../utils/storage.js';

const SoundContext = createContext(null);

export function SoundProvider({ children }) {
  const [muted, setMuted] = useState(storage.getMuted());

  useEffect(() => {
    sound.setMuted(muted);
    storage.setMuted(muted);
  }, [muted]);

  // Mobile browsers only allow audio after a user gesture.
  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const toggle = useCallback(() => setMuted((m) => !m), []);
  const play = useCallback((name) => sound[name]?.(), []);
  const value = useMemo(() => ({ muted, toggle, play }), [muted, toggle, play]);
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export const useSound = () => useContext(SoundContext);
