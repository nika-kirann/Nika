import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mx-auto mt-auto w-full max-w-6xl px-4 py-6 text-center text-xs text-slate-400 safe-bottom">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span>© {new Date().getFullYear()} Alphabet Rush</span>
        <Link to="/history" className="hover:text-white">
          Game history
        </Link>
        <span className="inline-flex items-center gap-1">
          Made with <Heart className="h-3 w-3 fill-neon-pink text-neon-pink" /> for word lovers
        </span>
      </div>
    </footer>
  );
}
