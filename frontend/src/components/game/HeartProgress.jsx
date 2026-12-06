import { motion } from 'framer-motion';

/** ❤❤❤🤍🤍🤍 — how many of the six answers look complete. */
export function HeartProgress({ filled, total = 6, size = 'md' }) {
  const cls = size === 'sm' ? 'text-[13px] leading-5 sm:text-base' : 'text-xl';
  return (
    <span className={`inline-flex ${size === 'sm' ? 'gap-px' : 'gap-0.5'} ${cls}`} role="img" aria-label={`${filled} of ${total} answers complete`}>
      {Array.from({ length: total }).map((_, i) => (
        <motion.span
          key={i}
          animate={i < filled ? { scale: [1.5, 1] } : { scale: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 12 }}
          className={i < filled ? 'heart-glow' : 'opacity-60'}
        >
          {i < filled ? '❤️' : '🤍'}
        </motion.span>
      ))}
    </span>
  );
}
