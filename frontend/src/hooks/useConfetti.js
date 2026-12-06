import { useCallback } from 'react';
import confetti from 'canvas-confetti';

const COLORS = ['#a855f7', '#ec4899', '#22d3ee', '#fbbf24', '#ffffff'];

export function useConfetti() {
  const burst = useCallback((opts = {}) => {
    confetti({ particleCount: 80, spread: 70, startVelocity: 38, origin: { y: 0.7 }, colors: COLORS, disableForReducedMotion: true, ...opts });
  }, []);

  const celebrate = useCallback((durationMs = 2600) => {
    const end = Date.now() + durationMs;
    const frame = () => {
      confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: COLORS, disableForReducedMotion: true });
      confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: COLORS, disableForReducedMotion: true });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
    confetti({ particleCount: 140, spread: 100, origin: { y: 0.45 }, colors: COLORS, disableForReducedMotion: true });
  }, []);

  return { burst, celebrate };
}
