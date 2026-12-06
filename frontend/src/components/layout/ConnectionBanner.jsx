import { AnimatePresence, motion } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { useGame } from '../../context/GameContext.jsx';

export function ConnectionBanner() {
  const { connection } = useGame();
  const show = connection === 'reconnecting' || connection === 'offline';
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 60, opacity: 0 }}
          className="fixed inset-x-0 bottom-0 z-[80] flex justify-center p-3 safe-bottom"
          role="alert"
        >
          <div className="flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-500/20 px-4 py-2 text-sm text-amber-100 backdrop-blur-xl">
            <WifiOff className="h-4 w-4" />
            Connection lost — reconnecting…
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
