import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Share2, Crown, Play, LogOut, Power, UserMinus, Check, Heart, WifiOff } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar.jsx';
import { Page } from '../../components/layout/Page.jsx';
import { GlassCard } from '../../components/ui/GlassCard.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { ConfirmModal } from '../../components/ui/Modal.jsx';
import { useGame } from '../../context/GameContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useSound } from '../../context/SoundContext.jsx';
import { couplePair } from '../../utils/couple.js';

function Seat({ player, meId, isHostView, onKick, label }) {
  if (!player) {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
          <motion.span
            className="absolute inset-0 rounded-full border-2 border-dashed border-pink-300/50"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 12, ease: 'linear' }}
          />
          <motion.span
            className="text-4xl heart-glow"
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 1.6 }}
          >
            💗
          </motion.span>
        </div>
        <p className="text-sm font-semibold text-pink-100/80">Waiting for your partner…</p>
        <span className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</span>
      </div>
    );
  }
  return (
    <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 12 }} className="relative flex flex-col items-center gap-2">
      <div className="relative">
        <motion.div className="absolute inset-[-6px] rounded-full bg-gradient-to-br from-rose-400 to-fuchsia-600 blur-md" animate={{ opacity: [0.4, 0.8, 0.4] }} transition={{ repeat: Infinity, duration: 2.4 }} />
        <Avatar id={player.avatar} size="xl" dim={!player.connected} className="relative h-24 w-24 text-5xl ring-pink-200/40 sm:h-28 sm:w-28" />
        {player.isHost && (
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-amber-300 p-1 shadow-lg" title="Host">
            <Crown className="h-3.5 w-3.5 fill-night text-night" />
          </span>
        )}
      </div>
      <p className="max-w-[8rem] truncate font-display text-base font-bold">
        {player.username}
        {player.id === meId && <span className="block text-center text-[11px] font-normal text-pink-200/70">you</span>}
      </p>
      <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">{label}</span>
      {!player.connected && (
        <span className="flex items-center gap-1 text-[11px] text-amber-300">
          <WifiOff className="h-3 w-3" /> offline
        </span>
      )}
      {isHostView && player.id !== meId && (
        <button type="button" onClick={onKick} className="absolute -right-2 top-0 rounded-full p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300" aria-label={`Remove ${player.username}`}>
          <UserMinus className="h-4 w-4" />
        </button>
      )}
    </motion.div>
  );
}

export default function CoupleLobbyPage() {
  const { room, isHost, startGame, kick, closeRoom, leaveRoom } = useGame();
  const toast = useToast();
  const { play } = useSound();
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [one, two] = couplePair(room.players, room.creatorId);
  const bothHere = room.players.length === 2 && room.players.every((p) => p.connected);
  const inviteUrl = `${window.location.origin}/play?mode=join&type=couple&code=${room.code}`;
  const inviteText = `Someone special is waiting for you ❤ Join my Alphabet Rush Couple Room with code ${room.code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast.success('Room code copied ❤');
    } catch {
      toast.info(`Room code: ${room.code}`);
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Alphabet Rush ❤ Couple Mode', text: inviteText, url: inviteUrl });
      } catch {
        /* cancelled */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${inviteText}\n${inviteUrl}`);
      toast.success('Invitation copied ❤');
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
    setBusy(true);
    if (confirm?.type === 'kick') await kick(confirm.player.id);
    if (confirm?.type === 'close') await closeRoom();
    if (confirm?.type === 'leave') await leaveRoom();
    setBusy(false);
    setConfirm(null);
  };

  return (
    <>
      <TopBar />
      <Page className="mx-auto flex max-w-xl flex-col gap-4">
        <GlassCard strong className="relative overflow-hidden p-5 text-center sm:p-7">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-300 via-pink-500 to-fuchsia-600" />
          <p className="flex items-center justify-center gap-2 font-display text-xs font-bold uppercase tracking-[0.3em] text-pink-200">
            <Heart className="h-4 w-4 fill-pink-400 text-pink-400" /> Couple Room
          </p>
          <button type="button" onClick={copy} className="mx-auto mt-2 block font-display text-4xl font-black tracking-[0.3em] sm:text-5xl" aria-label={`Copy room code ${room.code}`}>
            <span className="text-gradient-love">{room.code}</span>
          </button>
          <p className="mt-2 text-sm text-pink-100/80">Someone special is waiting for you ❤ Share this code with your partner.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button size="sm" variant="secondary" icon={copied ? Check : Copy} onClick={copy}>
              {copied ? 'Copied' : 'Copy code'}
            </Button>
            <Button size="sm" variant="secondary" icon={Share2} onClick={share}>
              Invite partner
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="relative overflow-hidden px-4 py-8">
          <div className="flex items-center justify-around gap-2">
            <Seat player={one} meId={room.meId} isHostView={isHost} onKick={() => setConfirm({ type: 'kick', player: one })} label="Player 1" />
            <motion.div
              className="text-4xl heart-glow sm:text-5xl"
              animate={two ? { scale: [1, 1.25, 1, 1.15, 1] } : { scale: 1, opacity: 0.4 }}
              transition={two ? { repeat: Infinity, duration: 1.6 } : {}}
              aria-hidden="true"
            >
              {two ? '❤️' : '🤍'}
            </motion.div>
            <Seat player={two} meId={room.meId} isHostView={isHost} onKick={() => setConfirm({ type: 'kick', player: two })} label="Player 2" />
          </div>
          <AnimatePresence>
            {two && (
              <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 text-center font-display text-sm font-bold text-pink-100">
                Two hearts, one game. 💞
              </motion.p>
            )}
          </AnimatePresence>
        </GlassCard>

        <GlassCard className="p-5 text-center">
          {isHost ? (
            <>
              <p className="text-sm text-pink-100/80">
                {bothHere ? 'You are both here. Ready when you are ❤' : 'The game starts once your partner joins.'}
              </p>
              <Button size="lg" className="mt-3 w-full" icon={Play} disabled={!bothHere} loading={busy && !confirm} onClick={onStart}>
                Start Game ❤
              </Button>
            </>
          ) : (
            <>
              <motion.p className="text-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
                💌
              </motion.p>
              <h3 className="mt-2 font-display text-lg font-bold">Waiting for {one?.username || 'your partner'} to start…</h3>
              <p className="mt-1 text-sm text-slate-400">10 rounds · no timer · same letter for both of you.</p>
            </>
          )}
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
      </Page>

      <ConfirmModal open={confirm?.type === 'kick'} onClose={() => setConfirm(null)} onConfirm={runConfirm} loading={busy} tone="danger" icon={UserMinus} title={`Remove ${confirm?.player?.username || ''}?`} message="They will be removed from this Couple Room and can't rejoin it." confirmLabel="Remove" />
      <ConfirmModal open={confirm?.type === 'close'} onClose={() => setConfirm(null)} onConfirm={runConfirm} loading={busy} tone="danger" icon={Power} title="Close this Couple Room?" message="Your partner will be sent back to the home screen." confirmLabel="Close room" />
      <ConfirmModal open={confirm?.type === 'leave'} onClose={() => setConfirm(null)} onConfirm={runConfirm} loading={busy} icon={LogOut} title="Leave the room?" message="You can rejoin with the code while the room is open." confirmLabel="Leave" />
    </>
  );
}
