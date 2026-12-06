import { User, MapPin, Flower2, Pizza, PawPrint, Box } from 'lucide-react';

export const CATEGORIES = [
  { key: 'name', label: 'Name', icon: User, color: 'from-violet-500 to-fuchsia-500', example: 'Benjamin' },
  { key: 'place', label: 'Place', icon: MapPin, color: 'from-sky-500 to-indigo-500', example: 'Brazil' },
  { key: 'flower', label: 'Flower', icon: Flower2, color: 'from-pink-500 to-rose-500', example: 'Bluebell' },
  { key: 'food', label: 'Food', icon: Pizza, color: 'from-amber-500 to-orange-500', example: 'Burger' },
  { key: 'animal', label: 'Animal', icon: PawPrint, color: 'from-emerald-500 to-teal-500', example: 'Bear' },
  { key: 'thing', label: 'Thing', icon: Box, color: 'from-cyan-500 to-blue-500', example: 'Bottle' },
];

export const emptyAnswers = () => Object.fromEntries(CATEGORIES.map((c) => [c.key, '']));

/** Client-side hint only; the server makes the real decision. */
export function hintFor(value, letter) {
  const v = (value || '').replace(/\s+/g, ' ').trim();
  if (!v || !letter) return null;
  const first = v.normalize('NFD').charAt(0).toUpperCase();
  if (first !== letter) return 'bad';
  if (v.length < 2) return 'short';
  return 'ok';
}
