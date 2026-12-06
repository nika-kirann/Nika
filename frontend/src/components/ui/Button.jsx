import { motion } from 'framer-motion';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../../utils/format.js';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-neon-purple via-fuchsia-500 to-neon-pink text-white shadow-lg shadow-fuchsia-600/30 hover:shadow-fuchsia-500/50',
  secondary: 'border border-white/15 bg-white/[0.07] text-white hover:bg-white/[0.12]',
  ghost: 'text-slate-300 hover:bg-white/10 hover:text-white',
  danger: 'border border-rose-400/30 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
  success: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-600/30',
};

const SIZES = {
  sm: 'h-9 px-3 text-sm gap-1.5 rounded-xl',
  md: 'h-12 px-5 text-base gap-2 rounded-2xl',
  lg: 'h-14 px-7 text-lg gap-2.5 rounded-2xl',
  icon: 'h-10 w-10 rounded-xl',
};

export function Button({ variant = 'primary', size = 'md', loading = false, icon: Icon, className, children, disabled, ...props }) {
  return (
    <motion.button
      type="button"
      whileHover={disabled || loading ? undefined : { scale: 1.02 }}
      whileTap={disabled || loading ? undefined : { scale: 0.96 }}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-semibold tracking-wide transition-[background,box-shadow,opacity] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-pink/70 disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <LoaderCircle className="h-5 w-5 animate-spin" /> : Icon ? <Icon className="h-5 w-5" /> : null}
      {children}
    </motion.button>
  );
}
