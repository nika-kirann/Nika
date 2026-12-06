import { motion } from 'framer-motion';

export function TimerRing({ remainingMs, totalMs, size = 64 }) {
  const seconds = Math.ceil(remainingMs / 1000);
  const pct = totalMs ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const urgent = seconds <= 10;
  const color = seconds <= 5 ? '#f43f5e' : urgent ? '#f59e0b' : '#22d3ee';
  return (
    <div className="relative" style={{ width: size, height: size }} role="timer" aria-label={`${seconds} seconds left`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth="5" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 0.25s linear, stroke 0.3s' }}
        />
      </svg>
      <motion.span
        key={urgent ? seconds : 'steady'}
        initial={urgent ? { scale: 1.4 } : false}
        animate={{ scale: 1 }}
        className="absolute inset-0 flex items-center justify-center font-display text-lg font-bold tabular-nums"
        style={{ color }}
      >
        {seconds}
      </motion.span>
    </div>
  );
}
