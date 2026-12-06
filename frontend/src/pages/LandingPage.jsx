import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Play, Plus, LogIn, Users, Timer, Trophy, ArrowRight } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { Page } from '../components/layout/Page.jsx';
import { Logo } from '../components/layout/Logo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { useGame } from '../context/GameContext.jsx';
import { CATEGORIES } from '../utils/categories.js';
import { ModeCards } from '../components/game/ModeCards.jsx';
import { usePageMode } from '../hooks/usePageMode.js';

const STEPS = [
  { icon: Users, title: 'Gather 2–10 friends', text: 'Create a private room and share the 6-character code.' },
  { icon: Timer, title: 'Race the letter', text: 'Same random letter for everyone. Fill all six categories in 60 seconds.' },
  { icon: Trophy, title: 'Score & win', text: '10 points per valid answer, plus +10 / +5 / +3 for the fastest finishers.' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { room, preferredMode: mode, setPreferredMode } = useGame();
  usePageMode(mode);
  const couple = mode === 'COUPLE';
  const type = couple ? '&type=couple' : '';

  return (
    <>
      <TopBar />
      <Page className="flex flex-col items-center">
        {room && (
          <GlassCard
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex w-full max-w-xl items-center justify-between gap-3 border-neon-pink/30 p-4"
          >
            <div>
              <p className="text-sm text-slate-300">You're still in room</p>
              <p className="font-display text-lg font-bold tracking-[0.2em]">{room.code}</p>
            </div>
            <Button size="sm" icon={ArrowRight} onClick={() => navigate(`/room/${room.code}`)}>
              Return
            </Button>
          </GlassCard>
        )}

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 14, delay: 0.05 }}
          className="mt-4 sm:mt-10"
        >
          <Logo size="lg" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-5 text-center text-lg font-medium text-slate-300 sm:text-xl"
        >
          Think Fast. Type Faster. <span className="text-gradient font-bold">Win Together.</span>
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mt-8 w-full max-w-xl">
          <ModeCards value={mode} onChange={setPreferredMode} />
          <AnimatePresence mode="wait">
            <motion.p
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-3 text-center text-sm text-slate-400"
            >
              {couple ? 'A private word duel for two hearts ❤ Share the code with your favourite person.' : 'Gather your friends and race the alphabet together.'}
            </motion.p>
          </AnimatePresence>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-6 flex w-full max-w-sm flex-col gap-3"
        >
          <Button size="lg" icon={Play} onClick={() => navigate(`/play?mode=create${type}`)} className="w-full animate-glow">
            {couple ? 'PLAY NOW ❤' : 'PLAY NOW'}
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" icon={Plus} className="whitespace-nowrap px-3 text-sm sm:text-base" onClick={() => navigate(`/play?mode=create${type}`)}>
              CREATE ROOM
            </Button>
            <Button variant="secondary" icon={LogIn} className="whitespace-nowrap px-3 text-sm sm:text-base" onClick={() => navigate(`/play?mode=join${type}`)}>
              JOIN ROOM
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-10 flex flex-wrap justify-center gap-2"
        >
          {CATEGORIES.map((c, i) => (
            <motion.span
              key={c.key}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.65 + i * 0.06 }}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm"
            >
              <span className={`flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br ${c.color}`}>
                <c.icon className="h-3 w-3 text-white" />
              </span>
              {c.label}
            </motion.span>
          ))}
        </motion.div>

        <section className="mt-12 grid w-full max-w-4xl gap-3 sm:grid-cols-3" aria-label="How to play">
          {STEPS.map((s, i) => (
            <GlassCard
              key={s.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 + i * 0.1 }}
              className="p-5"
            >
              <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple/80 to-neon-pink/80">
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-base font-bold">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{s.text}</p>
            </GlassCard>
          ))}
        </section>
      </Page>
      <Footer />
    </>
  );
}
