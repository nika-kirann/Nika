import { AnimatePresence, motion } from 'framer-motion';

export function CountdownOverlay({ round, totalRounds, seconds, couple = false }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-night/80 backdrop-blur-md"
    >
      <motion.p initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-sm font-bold uppercase tracking-[0.4em] text-slate-300">
        {couple && '❤ '}Round {round} / {totalRounds}
      </motion.p>
      <AnimatePresence mode="popLayout">
        <motion.span
          key={seconds}
          initial={{ scale: 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: 'spring', damping: 12 }}
          className={`${couple ? 'text-gradient-love' : 'text-gradient'} font-display text-[8rem] font-black leading-none`}
        >
          {seconds > 0 ? seconds : 'GO'}
        </motion.span>
      </AnimatePresence>
      <p className="text-lg text-slate-300">{couple ? 'Get ready, lovebirds…' : 'Get ready…'}</p>
    </motion.div>
  );
}
