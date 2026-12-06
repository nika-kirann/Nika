import { motion } from 'framer-motion';
import { cn } from '../../utils/format.js';

/** Shared page wrapper with a smooth enter/exit transition. */
export function Page({ children, className }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn('mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:py-8', className)}
    >
      {children}
    </motion.main>
  );
}
