import { LoaderCircle } from 'lucide-react';

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-300">
      <LoaderCircle className="h-8 w-8 animate-spin text-neon-pink" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
