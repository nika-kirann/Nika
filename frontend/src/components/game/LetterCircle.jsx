import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../utils/format.js';

export function LetterCircle({ letter, size = 'lg', className }) {
  const dims = size === 'lg' ? 'h-24 w-24 text-6xl sm:h-32 sm:w-32 sm:text-7xl' : size === 'xl' ? 'h-40 w-40 text-8xl sm:h-48 sm:w-48 sm:text-9xl' : 'h-14 w-14 text-3xl';
  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      <motion.div
        className="absolute inset-[-10px] rounded-full bg-[conic-gradient(from_0deg,#a855f7,#ec4899,#22d3ee,#a855f7)] opacity-70 blur-md"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 6, ease: 'linear' }}
      />
      <div className={cn('relative flex items-center justify-center rounded-full border-2 border-white/20 bg-gradient-to-br from-ink to-night animate-glow', dims)}>
        <AnimatePresence mode="wait">
          <motion.span
            key={letter || '?'}
            initial={{ scale: 0.2, rotate: -180, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            exit={{ scale: 0.2, rotate: 180, opacity: 0 }}
            transition={{ type: 'spring', damping: 12, stiffness: 160 }}
            className="font-display font-black text-white drop-shadow-[0_0_18px_rgba(236,72,153,0.8)]"
          >
            {letter || '?'}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
