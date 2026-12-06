import { memo } from 'react';

const LETTERS = ['A', 'R', 'U', 'S', 'H', 'B', 'Z', 'M', 'K', 'Q', 'T', 'E'];

/** Soft gradient blobs and drifting letters. Pure CSS animation, cheap on phones. */
export const AnimatedBackground = memo(function AnimatedBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#2a1060_0%,_#111338_45%,_#0b0b24_100%)]" />
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-neon-purple/25 blur-3xl animate-float" />
      <div className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-neon-pink/20 blur-3xl animate-float [animation-delay:-3s]" />
      <div className="absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl animate-float [animation-delay:-6s]" />
      {LETTERS.map((l, i) => (
        <span
          key={l + i}
          className="absolute font-display font-black text-white/[0.04] animate-float select-none"
          style={{
            left: `${(i * 83) % 100}%`,
            top: `${(i * 47 + 10) % 95}%`,
            fontSize: `${3 + (i % 4) * 1.6}rem`,
            animationDelay: `${-i * 1.3}s`,
            animationDuration: `${9 + (i % 5) * 2}s`,
          }}
        >
          {l}
        </span>
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
    </div>
  );
});
