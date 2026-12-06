import { getAvatar } from '../../utils/avatars.js';
import { cn } from '../../utils/format.js';

const SIZES = {
  xs: 'h-7 w-7 text-base',
  sm: 'h-9 w-9 text-lg',
  md: 'h-12 w-12 text-2xl',
  lg: 'h-16 w-16 text-3xl',
  xl: 'h-24 w-24 text-5xl',
  '2xl': 'h-32 w-32 text-6xl',
};

export function Avatar({ id, size = 'md', className, dim = false }) {
  const a = getAvatar(id);
  return (
    <span
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full ring-2 ring-white/15 shadow-lg',
        SIZES[size],
        dim && 'opacity-40 grayscale',
        className,
      )}
      style={{ backgroundImage: `linear-gradient(135deg, ${a.from}, ${a.to})` }}
      role="img"
      aria-label={`${a.id} avatar`}
    >
      <span className="drop-shadow">{a.emoji}</span>
    </span>
  );
}
