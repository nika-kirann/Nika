import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, TriangleAlert, Lock } from 'lucide-react';
import { hintFor } from '../../utils/categories.js';
import { cn } from '../../utils/format.js';

export function CategoryInput({ category, letter, value, onChange, locked, maxLength = 40, onEnter, inputRef }) {
  const [focused, setFocused] = useState(false);
  const Icon = category.icon;
  const hint = hintFor(value, letter);
  const id = `field-${category.key}`;

  return (
    <motion.div
      layout
      animate={{ scale: focused ? 1.015 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className={cn(
        'relative flex items-center gap-3 rounded-2xl border bg-white/[0.05] p-2.5 pr-3 backdrop-blur-md transition-colors duration-200',
        focused ? 'border-neon-pink/70 bg-white/[0.09] shadow-[0_0_0_4px_rgba(236,72,153,0.15),0_0_30px_rgba(168,85,247,0.25)]' : 'border-white/10',
        locked && 'opacity-90',
        hint === 'bad' && !focused && 'border-amber-400/50',
      )}
    >
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-md', category.color)}>
        <Icon className="h-5 w-5 text-white" />
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
          {category.label}
        </label>
        <input
          id={id}
          ref={inputRef}
          value={value}
          disabled={locked}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onEnter?.();
            }
          }}
          placeholder={letter ? `${category.label} starting with ${letter}…` : `e.g. ${category.example}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="next"
          className="w-full truncate bg-transparent text-base font-semibold text-white placeholder:font-normal placeholder:text-slate-500 focus:outline-none disabled:cursor-not-allowed"
        />
      </div>
      <span className="w-5 shrink-0" aria-hidden="true">
        {locked ? (
          <Lock className="h-4 w-4 text-slate-400" />
        ) : hint === 'ok' ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="block">
            <Check className="h-5 w-5 text-emerald-400" />
          </motion.span>
        ) : hint ? (
          <TriangleAlert className="h-4 w-4 text-amber-400" />
        ) : null}
      </span>
    </motion.div>
  );
}
