import { motion } from 'framer-motion';

/** A one-off burst of hearts floating up from the middle of its container. */
export function HeartBurst({ count = 14, className = '' }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => {
        const x = (i / count) * 100;
        return (
          <motion.span
            key={i}
            className="absolute bottom-0 text-pink-400 heart-glow"
            style={{ left: `${x}%`, fontSize: 14 + (i % 4) * 8 }}
            initial={{ y: 20, opacity: 0, scale: 0.4 }}
            animate={{ y: -260 - (i % 5) * 40, opacity: [0, 1, 0], scale: [0.4, 1.1, 0.9], x: (i % 2 ? 1 : -1) * (10 + (i % 3) * 12) }}
            transition={{ duration: 2.4 + (i % 4) * 0.4, delay: (i % 6) * 0.12, ease: 'easeOut' }}
          >
            ♥
          </motion.span>
        );
      })}
    </div>
  );
}
