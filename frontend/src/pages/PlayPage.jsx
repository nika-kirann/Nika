import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, LogIn, Shuffle, ArrowLeft } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { AvatarPicker } from '../components/ui/AvatarPicker.jsx';
import { useGame } from '../context/GameContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSound } from '../context/SoundContext.jsx';
import { randomAvatarId } from '../utils/avatars.js';
import { cn } from '../utils/format.js';

const CODE_CHARS = /[^ABCDEFGHJKMNPQRSTUVWXYZ23456789]/g;
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.\-]{1,15}$/u;

export default function PlayPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { profile, createRoom, joinRoom, room, connection } = useGame();
  const toast = useToast();
  const { play } = useSound();

  const mode = params.get('mode') === 'join' ? 'join' : 'create';
  const [username, setUsername] = useState(profile.username || '');
  const [avatar, setAvatar] = useState(profile.avatar || randomAvatarId());
  const [code, setCode] = useState((params.get('code') || '').toUpperCase().replace(CODE_CHARS, '').slice(0, 6));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setError(''), [mode, code, username]);

  const nameValid = useMemo(() => NAME_RE.test(username.trim()), [username]);
  const codeValid = code.length === 6;
  const canSubmit = nameValid && (mode === 'create' || codeValid) && !busy;

  const setMode = (m) => setParams((p) => {
    const next = new URLSearchParams(p);
    next.set('mode', m);
    return next;
  }, { replace: true });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!nameValid) {
      setError('Pick a name with 2-16 letters or numbers.');
      return;
    }
    if (mode === 'join' && !codeValid) {
      setError('Room codes have 6 characters.');
      return;
    }
    setBusy(true);
    const payload = { username: username.trim(), avatar };
    const res = mode === 'create' ? await createRoom(payload) : await joinRoom({ ...payload, code });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      play('error');
      return;
    }
    play('go');
    toast.success(mode === 'create' ? `Room ${res.code} created!` : `Joined room ${res.code}`);
    navigate(`/room/${res.code}`);
  };

  return (
    <>
      <TopBar />
      <Page className="flex flex-col items-center">
        <div className="w-full max-w-md">
          <button type="button" onClick={() => navigate('/')} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {room && (
            <p className="mb-3 rounded-2xl border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              You're currently in room <b>{room.code}</b>. Creating or joining another room will leave it.
            </p>
          )}

          <GlassCard strong initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-5 sm:p-7">
            <div className="relative mb-6 grid grid-cols-2 rounded-2xl bg-black/30 p-1" role="tablist">
              {[
                { id: 'create', label: 'Create Room', icon: Plus },
                { id: 'join', label: 'Join Room', icon: LogIn },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === t.id}
                  onClick={() => setMode(t.id)}
                  className={cn('relative z-10 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors', mode === t.id ? 'text-white' : 'text-slate-400')}
                >
                  {mode === t.id && (
                    <motion.span layoutId="tab-pill" className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-neon-purple to-neon-pink shadow-lg" />
                  )}
                  <t.icon className="h-4 w-4" />
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
              <div className="flex items-center gap-4">
                <motion.div key={avatar} initial={{ scale: 0.6, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}>
                  <Avatar id={avatar} size="lg" />
                </motion.div>
                <div className="flex-1">
                  <label htmlFor="username" className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                    Your name
                  </label>
                  <input
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.slice(0, 16))}
                    placeholder="e.g. Benjamin"
                    autoComplete="nickname"
                    maxLength={16}
                    className="mt-1 h-12 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 font-semibold text-white placeholder:text-slate-500 focus:border-neon-pink/70 focus:outline-none focus:ring-4 focus:ring-neon-pink/15"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Avatar</span>
                  <button type="button" onClick={() => setAvatar(randomAvatarId())} className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white">
                    <Shuffle className="h-3.5 w-3.5" /> Random
                  </button>
                </div>
                <AvatarPicker value={avatar} onChange={setAvatar} />
              </div>

              <AnimatePresence initial={false}>
                {mode === 'join' && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <label htmlFor="code" className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                      Room code
                    </label>
                    <input
                      id="code"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase().replace(CODE_CHARS, '').slice(0, 6))}
                      placeholder="ABC123"
                      inputMode="text"
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      className="mt-1 h-14 w-full rounded-2xl border border-white/10 bg-white/[0.06] text-center font-display text-2xl font-bold tracking-[0.45em] text-white placeholder:text-slate-600 focus:border-neon-pink/70 focus:outline-none focus:ring-4 focus:ring-neon-pink/15"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {error && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200" role="alert">
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <Button type="submit" size="lg" loading={busy} disabled={!canSubmit || connection !== 'connected'} icon={mode === 'create' ? Plus : LogIn}>
                {connection !== 'connected' ? 'Connecting…' : mode === 'create' ? 'Create Room' : 'Join Room'}
              </Button>
              <p className="text-center text-xs text-slate-500">No sign-up needed. Rooms are private — only people with the code can join.</p>
            </form>
          </GlassCard>
        </div>
      </Page>
      <Footer />
    </>
  );
}
