import { motion } from 'framer-motion';
import { AVATARS } from '../../utils/avatars.js';
import { Avatar } from './Avatar.jsx';

export function AvatarPicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-8 gap-2" role="radiogroup" aria-label="Choose an avatar">
      {AVATARS.map((a) => {
        const selected = a.id === value;
        return (
          <motion.button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={a.id}
            onClick={() => onChange(a.id)}
            whileTap={{ scale: 0.85 }}
            animate={{ scale: selected ? 1.12 : 1 }}
            className={`flex aspect-square items-center justify-center rounded-full transition ${selected ? 'neon-ring' : 'opacity-70 hover:opacity-100'}`}
          >
            <Avatar id={a.id} size="sm" className="h-full w-full text-[min(6vw,1.5rem)]" />
          </motion.button>
        );
      })}
    </div>
  );
}
