import { motion } from 'framer-motion';
import { cn } from '../../utils/format.js';

export function GlassCard({ className, strong = false, children, ...props }) {
  return (
    <motion.div className={cn(strong ? 'glass-strong' : 'glass', className)} {...props}>
      {children}
    </motion.div>
  );
}
