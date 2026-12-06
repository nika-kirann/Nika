import { Link } from 'react-router-dom';

export function Logo({ size = 'sm' }) {
  if (size === 'lg') {
    return (
      <h1 className="text-center font-display font-black leading-[0.9] tracking-tight">
        <span className="block text-[clamp(2.6rem,12vw,6rem)] text-white drop-shadow-[0_0_30px_rgba(168,85,247,0.6)]">ALPHABET</span>
        <span className="text-gradient block animate-shimmer text-[clamp(3rem,14vw,7rem)]">RUSH</span>
      </h1>
    );
  }
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Alphabet Rush home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-pink font-display text-lg font-black text-white shadow-lg shadow-fuchsia-600/40">
        A
      </span>
      <span className="font-display text-sm font-extrabold tracking-wider text-white sm:text-base">
        ALPHABET <span className="text-gradient">RUSH</span>
      </span>
    </Link>
  );
}
