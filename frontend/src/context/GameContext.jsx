import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket, emitAck } from '../lib/socket.js';
import { storage } from '../utils/storage.js';
import { randomAvatarId } from '../utils/avatars.js';
import { useToast } from './ToastContext.jsx';
import { useSound } from './SoundContext.jsx';

const GameContext = createContext(null);

const NOTIFY_TOAST = {
  join: 'join',
  leave: 'leave',
  disconnect: 'disconnect',
  reconnect: 'reconnect',
  host: 'host',
  submit: 'submit',
  round: 'celebrate',
  finish: 'celebrate',
  start: 'info',
  rematch: 'celebrate',
  info: 'info',
};

export function GameProvider({ children }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { play } = useSound();

  const [connection, setConnection] = useState('connecting');
  const [room, setRoom] = useState(null);
  const [resuming, setResuming] = useState(() => Boolean(storage.getSession()));
  const [deadline, setDeadline] = useState(null); // local timestamp when the current phase ends
  const [dismissedResults, setDismissedResults] = useState(null);
  const [notice, setNotice] = useState(null); // blocking modal: kicked / closed / replaced
  // Visual theme: a page can ask for a mode's look (landing/play/history); otherwise the room decides.
  const [pageMode, setPageMode] = useState(null);
  const [preferredMode, setPreferredModeState] = useState(() => storage.getMode());
  const setPreferredMode = useCallback((m) => {
    storage.setMode(m);
    setPreferredModeState(m);
  }, []);
  const [profile, setProfileState] = useState(() => {
    const p = storage.getProfile();
    return p && p.username ? p : { username: p?.username || '', avatar: p?.avatar || randomAvatarId(), userId: p?.userId || null };
  });

  // The socket listeners are registered once; they read the latest helpers through refs so that
  // route changes (which give useNavigate a new identity) never tear down the connection.
  const navRef = useRef(navigate);
  navRef.current = navigate;
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const playRef = useRef(play);
  playRef.current = play;

  const roomRef = useRef(null);
  roomRef.current = room;
  const meIdRef = useRef(null);

  const setProfile = useCallback((p) => {
    setProfileState((prev) => {
      const next = { ...prev, ...p };
      storage.setProfile(next);
      return next;
    });
  }, []);

  const applyState = useCallback((state) => {
    if (!state) return;
    meIdRef.current = state.meId;
    setRoom(state);
    // Untimed phases (Couple Mode rounds) have no deadline.
    if (state.game && state.game.remainingMs != null) setDeadline(Date.now() + state.game.remainingMs);
    else setDeadline(null);
  }, []);

  const leaveLocal = useCallback(() => {
    storage.clearSession();
    setRoom(null);
    setDeadline(null);
  }, []);

  // ------------------------------------------------------------- socket wiring
  useEffect(() => {
    const navigate = (...args) => navRef.current(...args);
    const toast = {
      info: (m) => toastRef.current.info(m),
      success: (m) => toastRef.current.success(m),
      show: (...args) => toastRef.current.show(...args),
    };
    const play = (name) => playRef.current(name);
    const tryResume = async () => {
      const saved = storage.getSession();
      if (!saved?.code || !saved?.token) {
        setResuming(false);
        return;
      }
      setResuming(true);
      const res = await emitAck('session:resume', saved);
      if (res.ok) {
        applyState(res.state);
      } else if (res.code === 'NOT_FOUND') {
        const wasInRoom = Boolean(roomRef.current) || window.location.pathname.startsWith('/room/');
        leaveLocal();
        if (wasInRoom) toast.info('That game has ended or the room was closed.');
      }
      setResuming(false);
    };

    const onConnect = () => {
      setConnection('connected');
      tryResume();
    };
    const onDisconnect = (reason) => {
      setConnection(reason === 'io client disconnect' ? 'offline' : 'reconnecting');
    };
    const onConnectError = () => setConnection('reconnecting');
    const onState = (state) => applyState(state);
    const onTick = ({ remainingMs }) => setDeadline(Date.now() + remainingMs);
    const onNotify = (n) => {
      const mine = n.playerId && n.playerId === meIdRef.current;
      if (n.type === 'submit' && mine) return; // we already celebrate our own submission
      if ((n.type === 'join' || n.type === 'reconnect') && mine) return;
      toast.show(n.message, NOTIFY_TOAST[n.type] || 'info');
      if (n.type === 'join') play('pop');
      if (n.type === 'submit') play('pop');
      if (n.type === 'round') play('roundEnd');
      if (n.type === 'finish') play('victory');
    };
    const endWith = (title, message) => {
      leaveLocal();
      setNotice({ title, message });
      navigate('/');
    };
    const onKicked = (d) => endWith('Removed from room', d?.message || 'The host removed you from the room.');
    const onClosed = (d) => {
      const r = roomRef.current;
      if (r && r.hostId === r.meId) {
        leaveLocal();
        toast.success('Room closed');
        navigate('/');
        return;
      }
      endWith('Room closed', d?.message || 'The host closed the room.');
    };
    const onShutdown = (d) => endWith('Server restarting', d?.message || 'Please create a new room in a moment.');
    const onReplaced = () => {
      setRoom(null);
      setNotice({ title: 'Opened in another tab', message: 'You continued this game in another tab or window.' });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('room:state', onState);
    socket.on('round:tick', onTick);
    socket.on('notify', onNotify);
    socket.on('room:kicked', onKicked);
    socket.on('room:closed', onClosed);
    socket.on('server:shutdown', onShutdown);
    socket.on('session:replaced', onReplaced);
    socket.connect();

    // Phones suspend background tabs: reconnect as soon as the page is visible again.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !socket.connected) socket.connect();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('room:state', onState);
      socket.off('round:tick', onTick);
      socket.off('notify', onNotify);
      socket.off('room:kicked', onKicked);
      socket.off('room:closed', onClosed);
      socket.off('server:shutdown', onShutdown);
      socket.off('session:replaced', onReplaced);
      document.removeEventListener('visibilitychange', onVisible);
      socket.disconnect();
    };
  }, [applyState, leaveLocal]);

  // ------------------------------------------------------------- actions
  const seat = useCallback(
    (res) => {
      if (!res.ok) return res;
      storage.setSession({ code: res.code, token: res.token });
      setProfile({ userId: res.userId });
      setDismissedResults(null);
      applyState(res.state);
      return res;
    },
    [applyState, setProfile],
  );

  const createRoom = useCallback(
    async ({ username, avatar, mode = 'CLASSIC' }) => {
      setProfile({ username, avatar });
      const res = await emitAck('room:create', { username, avatar, mode, userId: profile.userId });
      return seat(res);
    },
    [profile.userId, seat, setProfile],
  );

  const joinRoom = useCallback(
    async ({ code, username, avatar }) => {
      setProfile({ username, avatar });
      const res = await emitAck('room:join', { code, username, avatar, userId: profile.userId });
      return seat(res);
    },
    [profile.userId, seat, setProfile],
  );

  const leaveRoom = useCallback(async () => {
    await emitAck('room:leave', {});
    leaveLocal();
    navigate('/');
  }, [leaveLocal, navigate]);

  const action = useCallback(
    async (event, payload = {}, { silent = false } = {}) => {
      const res = await emitAck(event, payload);
      if (!res.ok && !silent) {
        toast.error(res.error || 'Something went wrong');
        play('error');
      }
      return res;
    },
    [play, toast],
  );

  const draftTimer = useRef(null);
  const saveDraft = useCallback((answers) => {
    clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      if (socket.connected) socket.emit('game:draft', { answers }, () => {});
    }, 350);
  }, []);

  const value = useMemo(() => {
    const me = room?.players.find((p) => p.id === room.meId) || null;
    const themeMode = pageMode || room?.mode || 'CLASSIC';
    return {
      theme: themeMode === 'COUPLE' ? 'couple' : 'classic',
      setPageMode,
      preferredMode,
      setPreferredMode,
      connection,
      room,
      me,
      isHost: Boolean(room && room.hostId === room.meId),
      resuming,
      deadline,
      profile,
      setProfile,
      notice,
      clearNotice: () => setNotice(null),
      dismissedResults,
      dismissResults: (gameId) => setDismissedResults(gameId),
      createRoom,
      joinRoom,
      leaveRoom,
      saveDraft,
      startGame: () => action('game:start'),
      kick: (playerId) => action('room:kick', { playerId }),
      closeRoom: () => action('room:close'),
      submit: (answers) => {
        clearTimeout(draftTimer.current);
        return action('game:submit', { answers });
      },
      review: (playerId, category, invalid) => action('game:review', { playerId, category, invalid }),
      continueRound: () => action('game:continue'),
      rematch: () => action('game:rematch'),
    };
  }, [pageMode, preferredMode, setPreferredMode, connection, room, resuming, deadline, profile, setProfile, notice, dismissedResults, createRoom, joinRoom, leaveRoom, saveDraft, action]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export const useGame = () => useContext(GameContext);
