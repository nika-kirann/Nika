import { Volume2, VolumeX, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo.jsx';
import { useSound } from '../../context/SoundContext.jsx';
import { useGame } from '../../context/GameContext.jsx';

export function MuteButton({ className = '' }) {
  const { muted, toggle } = useSound();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
      aria-pressed={muted}
      className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 ${className}`}
    >
      {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
    </button>
  );
}

export function TopBar({ right }) {
  const { room } = useGame();
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-night/60 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
        <Logo />
        <div className="flex items-center gap-2">
          {right}
          {!room && (
            <Link
              to="/history"
              aria-label="Game history"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
            >
              <History className="h-5 w-5" />
            </Link>
          )}
          <MuteButton />
        </div>
      </div>
    </header>
  );
}
