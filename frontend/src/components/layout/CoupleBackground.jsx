import { memo } from 'react';

const HEARTS = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37 + 7) % 100,
  size: 12 + ((i * 7) % 5) * 7,
  delay: -((i * 1.9) % 12),
  duration: 11 + (i % 5) * 2.5,
  opacity: 0.12 + (i % 4) * 0.07,
}));

/** Romantic animated background: rose/purple glow and slowly rising hearts (pure CSS). */
export const CoupleBackground = memo(function CoupleBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#4a1442_0%,_#241030_45%,_#14071c_100%)]" />
      <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-pink-500/25 blur-3xl animate-float" />
      <div className="absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-fuchsia-700/25 blur-3xl animate-float [animation-delay:-4s]" />
      <div className="absolute -bottom-40 left-1/4 h-[28rem] w-[28rem] rounded-full bg-rose-500/20 blur-3xl animate-float [animation-delay:-7s]" />
      {HEARTS.map((h, i) => (
        <span
          key={i}
          className="absolute bottom-[-60px] animate-rise select-none text-pink-300"
          style={{
            left: `${h.left}%`,
            fontSize: `${h.size}px`,
            opacity: h.opacity,
            animationDelay: `${h.delay}s`,
            animationDuration: `${h.duration}s`,
            filter: 'drop-shadow(0 0 8px rgba(244,114,182,0.8))',
          }}
        >
          ♥
        </span>
      ))}
    </div>
  );
});
