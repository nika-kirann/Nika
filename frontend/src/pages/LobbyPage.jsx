import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Share2, Crown, UserMinus, Play, LogOut, Power, Users, WifiOff, Check, Timer, Zap, ShieldCheck } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { ConfirmModal } from '../components/ui/Modal.jsx';
import { useGame } from '../context/GameContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSound } from '../context/SoundContext.jsx';

export default function LobbyPage() {
  const { room, isHost, startGame, kick, closeRoom, leaveRoom } = useGame();
  const toast = useToast();
  const { play } = useSound();
  const [confirm, setConfirm] = useState(null); // { type: 'kick'|'close'|'leave', player? }
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const connected = room.players.filter((p) => p.connected).length;
  const { minPlayers, maxPlayers, totalRounds, roundDurationMs } = room.rules;
  const canStart = isHost && connected >= minPlayers;
  const inviteUrl = `${window.location.origin}/play?mode=join&code=${room.code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast.success('Room code copied');
    } catch {
      toast.info(`Room code: ${room.code}`);
    }
  };

  const share = async () => {
    const data = { title: 'Alphabet Rush', text: `Join my Alphabet Rush room! Code: ${room.code}`, url: inviteUrl };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* user cancelled */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success('Invite link copied');
    } catch {
      toast.info(inviteUrl);
    }
  };

  const onStart = async () => {
    setBusy(true);
    const res = await startGame();
    setBusy(false);
    if (res.ok) play('go');
  };

  const runConfirm = async () => {
    if (!confirm) return;
    setBusy(true);
    if (confirm.type === 'kick') await kick(confirm.player.id);
    if (confirm.type === 'close') await closeRoom();
    if (confirm.type === 'leave') await leaveRoom();
    setBusy(false);
    setConfirm(null);
  };

  return (
    <>
      <TopBar />
      <Page className="grid gap-4 lg:grid-cols-[1fr_340px] lg:gap-6">
        <div className="flex flex-col gap-4">
          <GlassCard strong className="relative overflow-hidden p-5 text-center sm:p-7">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-neon-purple via-neon-pink to-neon-cyan" />
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-400">Room code</p>
            <motion.button
              type="button"
              onClick={copy}
              whileTap={{ scale: 0.95 }}
              className="mx-auto mt-2 flex items-center gap-3 rounded-2xl px-3 py-1 font-display text-4xl font-black tracking-[0.3em] text-white sm:text-5xl"
              aria-label={`Copy room code ${room.code}`}
            >
              <span className="text-gradient">{room.code}</span>
            </motion.button>
            <div className="mt-4 flex justify-center gap-2">
              <Button size="sm" variant="secondary" icon={copied ? Check : Copy} onClick={copy}>
                {copied ? 'Copied' : 'Copy code'}
              </Button>
              <Button size="sm" variant="secondary" icon={Share2} onClick={share}>
                Invite
              </Button>
            </div>
          </GlassCard>

          <GlassCard className="p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                <Users className="h-5 w-5 text-neon-pink" /> Players
              </h2>
              <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold tabular-nums">
                {room.players.length}/{maxPlayers}
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence>
                {room.players.map((p) => (
                  <motion.li
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ type: 'spring', damping: 16 }}
                    className={`relative flex flex-col items-center gap-2 rounded-2xl border p-3 text-center ${p.isHost ? 'border-amber-300/40 bg-amber-300/[0.07]' : 'border-white/10 bg-white/[0.04]'}`}
                  >
                    <div className="relative">
                      <Avatar id={p.avatar} size="lg" dim={!p.connected} />
                      {p.isHost && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-amber-300 p-1 shadow-lg" title="Host">
                          <Crown className="h-3.5 w-3.5 fill-night text-night" />
                        </span>
                      )}
                      <span className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-navy ${p.connected ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                    </div>
                    <p className="w-full truncate text-sm font-semibold">
                      {p.username}
                      {p.id === room.meId && <span className="block text-[11px] font-normal text-slate-400">you</span>}
                    </p>
                    {p.isHost && <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Host</span>}
                    {!p.connected && (
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <WifiOff className="h-3 w-3" /> offline
                      </span>
                    )}
                    {isHost && p.id !== room.meId && (
                      <button
                        type="button"
                        onClick={() => setConfirm({ type: 'kick', player: p })}
                        className="absolute right-1.5 top-1.5 rounded-full p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                        aria-label={`Kick ${p.username}`}
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
              {Array.from({ length: Math.max(0, minPlayers - room.players.length) }).map((_, i) => (
                <li key={`empty-${i}`} className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 p-3 text-xs text-slate-500">
                  <span className="h-14 w-14 animate-pulse rounded-full bg-white/5" />
                  Waiting…
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>

        <div className="flex flex-col gap-4">
          <GlassCard className="p-5">
            {isHost ? (
              <>
                <h3 className="font-display text-lg font-bold">You're the host</h3>
                <p className="mt-1 text-sm text-slate-400">
                  {connected < minPlayers
                    ? `Share the code — at least ${minPlayers} players are needed to start.`
                    : `${connected} players ready. Start whenever you like!`}
                </p>
                <Button size="lg" className="mt-4 w-full" icon={Play} disabled={!canStart} loading={busy && !confirm} onClick={onStart}>
                  Start Game
                </Button>
              </>
            ) : (
              <div className="py-2 text-center">
                <div className="mx-auto mb-3 flex w-fit gap-1.5" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="h-3 w-3 rounded-full bg-gradient-to-br from-neon-purple to-neon-pink"
                      animate={{ y: [0, -8, 0], opacity: [0.5, 1, 0.5] }}
                      transition={{ repeat: Infinity, duration: 1, delay: i * 0.15 }}
                    />
                  ))}
                </div>
                <h3 className="font-display text-lg font-bold">Waiting for the host to start…</h3>
                <p className="mt-1 text-sm text-slate-400">Get your fingers ready. The letter drops the moment the game begins.</p>
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Rules</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li className="flex gap-2"><Timer className="h-4 w-4 shrink-0 text-neon-cyan" /> {totalRounds} rounds · {Math.round(roundDurationMs / 1000)} seconds each</li>
              <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-400" /> 10 points per valid answer (max 60)</li>
              <li className="flex gap-2"><Zap className="h-4 w-4 shrink-0 text-amber-300" /> Speed bonus: +10 / +5 / +3 for the first three complete, valid submissions</li>
              <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-fuchsia-300" /> Answers must start with the letter. The host can reject bad answers.</li>
            </ul>
          </GlassCard>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" icon={LogOut} onClick={() => setConfirm({ type: 'leave' })}>
              Leave
            </Button>
            {isHost ? (
              <Button variant="danger" icon={Power} onClick={() => setConfirm({ type: 'close' })}>
                Close room
              </Button>
            ) : (
              <span />
            )}
          </div>
        </div>
      </Page>

      <ConfirmModal
        open={confirm?.type === 'kick'}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={busy}
        tone="danger"
        icon={UserMinus}
        title={`Remove ${confirm?.player?.username || ''}?`}
        message="They will be removed from the room and can't rejoin it."
        confirmLabel="Remove player"
      />
      <ConfirmModal
        open={confirm?.type === 'close'}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={busy}
        tone="danger"
        icon={Power}
        title="Close this room?"
        message="Everyone will be sent back to the home screen and the room code will stop working."
        confirmLabel="Close room"
      />
      <ConfirmModal
        open={confirm?.type === 'leave'}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={busy}
        icon={LogOut}
        title="Leave the room?"
        message={isHost ? 'Host duties will pass to the next player.' : 'You can rejoin with the room code while the room is open.'}
        confirmLabel="Leave"
      />
    </>
  );
}
