import { CATEGORIES, GAME_RULES, PHASES, ROOM_LIMITS, LOVE_MESSAGES, modeConfig } from './constants.js';
import { pickLetter } from './letters.js';
import { scoreRound, rankPlayers, autoCheck } from './scoring.js';
import { PersistQueue } from '../db/persistQueue.js';
import * as roomModel from '../models/roomModel.js';
import * as playerModel from '../models/playerModel.js';
import * as gameModel from '../models/gameModel.js';
import { newId, newToken } from '../utils/ids.js';
import { cleanText } from '../utils/sanitize.js';
import { logger } from '../utils/logger.js';

export class GameError extends Error {
  constructor(message, code = 'BAD_REQUEST') {
    super(message);
    this.code = code;
  }
}

const emptyAnswers = () => Object.fromEntries(CATEGORIES.map((c) => [c, '']));

function cleanAnswers(raw) {
  const out = emptyAnswers();
  if (raw && typeof raw === 'object') {
    for (const c of CATEGORIES) out[c] = cleanText(raw[c], GAME_RULES.maxAnswerLength);
  }
  return out;
}

/**
 * One private room and its (optional) running game. All rules are enforced here, on the
 * server: timers, letters, submission order and scores. Clients only send intents.
 */
export class Room {
  /**
   * @param {object} opts
   * @param {string} opts.code
   * @param {import('socket.io').Server} opts.io
   * @param {(room: Room) => void} opts.onDispose
   * @param {boolean} opts.persist
   */
  constructor({ code, io, onDispose, persist = true, mode = 'CLASSIC' }) {
    this.id = newId();
    this.code = code;
    this.limits = modeConfig(mode);
    this.mode = this.limits.id;
    // Couple Mode has no round timer and no review timer: a round ends when both partners have
    // submitted, and the next one starts when either partner taps "Next round".
    this.untimed = this.mode === 'COUPLE';
    this.io = io;
    this.onDispose = onDispose;
    this.persist = persist;
    this.channel = `room:${code}`;
    this.status = 'LOBBY';
    this.hostId = null;
    /** @type {Map<string, any>} playerId -> player */
    this.players = new Map();
    this.userToPlayer = new Map();
    this.bannedUserIds = new Set();
    this.game = null;
    this.lastResults = null;
    this.createdAt = Date.now();
    this.lastActivity = Date.now();
    this.disposed = false;
    this.db = new PersistQueue(code);
    this.timers = new Set();
  }

  // ---------------------------------------------------------------- helpers

  dbWrite(description, fn) {
    if (this.persist) this.db.push(description, fn);
  }

  setTimer(fn, ms) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      try {
        fn();
      } catch (err) {
        logger.error(`[room ${this.code}] timer error`, err);
      }
    }, ms);
    this.timers.add(t);
    return t;
  }

  clearTimer(t) {
    if (!t) return;
    clearTimeout(t);
    clearInterval(t);
    this.timers.delete(t);
  }

  touch() {
    this.lastActivity = Date.now();
  }

  get playerList() {
    return [...this.players.values()].sort((a, b) => a.joinedAt - b.joinedAt);
  }

  get connectedPlayers() {
    return this.playerList.filter((p) => p.connected);
  }

  getPlayer(id) {
    return this.players.get(id) || null;
  }

  isHost(playerId) {
    return this.hostId === playerId;
  }

  requireHost(playerId) {
    if (!this.isHost(playerId)) throw new GameError('Only the host can do that.', 'FORBIDDEN');
  }

  notify(type, message, extra = {}) {
    this.io.to(this.channel).emit('notify', { type, message, at: Date.now(), ...extra });
  }

  // ---------------------------------------------------------------- players

  /** Adds a new player, or returns the existing one when the same user joins again. */
  addPlayer({ userId, username, avatar }) {
    if (this.disposed) throw new GameError('This room has been closed.', 'NOT_FOUND');
    if (this.bannedUserIds.has(userId)) {
      throw new GameError('The host removed you from this room.', 'FORBIDDEN');
    }

    const existingId = this.userToPlayer.get(userId);
    const existing = existingId && this.players.get(existingId);
    if (existing) {
      // Same browser joining again (e.g. lost token): hand back the same seat.
      existing.username = username;
      existing.avatar = avatar;
      existing.token = newToken();
      return existing;
    }

    if (this.status !== 'LOBBY') {
      throw new GameError('A game is in progress in this room. Ask the host to let you in after it ends.', 'IN_PROGRESS');
    }
    if (this.players.size >= this.limits.maxPlayers) {
      throw new GameError(
        this.mode === 'COUPLE'
          ? 'This Couple Room already has two players ❤'
          : `This room is full (${this.limits.maxPlayers} players max).`,
        'ROOM_FULL',
      );
    }
    const lower = username.toLowerCase();
    if (this.playerList.some((p) => p.username.toLowerCase() === lower)) {
      throw new GameError('That name is already taken in this room.', 'NAME_TAKEN');
    }

    const player = {
      id: existingId || newId(),
      userId,
      username,
      avatar,
      token: newToken(),
      socketId: null,
      connected: false,
      disconnectedAt: null,
      joinedAt: Date.now(),
    };
    this.players.set(player.id, player);
    this.userToPlayer.set(userId, player.id);

    const isFirst = !this.hostId;
    if (isFirst) {
      this.hostId = player.id;
      this.creatorId = player.id; // "Player 1" in Couple Mode
    }

    if (isFirst) {
      this.dbWrite('create room', () =>
        roomModel.createRoom({ id: this.id, roomCode: this.code, hostId: userId, mode: this.mode }),
      );
    }
    this.dbWrite('upsert player', async () => {
      const row = await playerModel.upsertPlayer({
        id: player.id,
        roomId: this.id,
        userId,
        username,
        avatar,
      });
      // If this user had a row in this room already, keep using its id.
      if (row.id !== player.id) logger.warn(`[room ${this.code}] player id mismatch`);
    });
    if (!isFirst) this.notify('join', `${username} joined the room`, { playerId: player.id });
    this.touch();
    return player;
  }

  attachSocket(player, socket) {
    const wasConnected = player.connected;
    if (player.socketId && player.socketId !== socket.id) {
      // Another tab took over this seat.
      const old = this.io.sockets.sockets.get(player.socketId);
      if (old) {
        old.emit('session:replaced');
        old.leave(this.channel);
        old.data.playerId = null;
        old.data.roomCode = null;
      }
    }
    player.socketId = socket.id;
    player.connected = true;
    const wasAway = player.disconnectedAt !== null;
    player.disconnectedAt = null;
    socket.join(this.channel);
    socket.data.roomCode = this.code;
    socket.data.playerId = player.id;
    if (!wasConnected) {
      this.dbWrite('player connected', () => playerModel.setPlayerConnected(player.id, true));
      if (wasAway) {
        // Tell everyone else; the player who reconnected doesn't need a toast about themselves.
        socket.to(this.channel).emit('notify', {
          type: 'reconnect',
          message: `${player.username} reconnected`,
          playerId: player.id,
          at: Date.now(),
        });
      }
    }
    this.touch();
    this.broadcast();
  }

  handleDisconnect(playerId, socketId) {
    const player = this.players.get(playerId);
    if (!player || player.socketId !== socketId) return;
    player.connected = false;
    player.socketId = null;
    player.disconnectedAt = Date.now();
    this.dbWrite('player disconnected', () => playerModel.setPlayerConnected(player.id, false));
    this.notify('disconnect', `${player.username} disconnected`, { playerId });
    this.broadcast();
    // If everybody else already submitted, the round should not wait for this player.
    this.maybeEndRoundEarly();
  }

  removePlayer(playerId, reason = 'left') {
    const player = this.players.get(playerId);
    if (!player) return;
    this.players.delete(playerId);
    if (reason === 'kicked') this.bannedUserIds.add(player.userId);

    if (player.socketId) {
      const s = this.io.sockets.sockets.get(player.socketId);
      if (s) {
        s.leave(this.channel);
        s.data.roomCode = null;
        s.data.playerId = null;
        if (reason === 'kicked') s.emit('room:kicked', { message: 'The host removed you from the room.' });
      }
    }
    this.dbWrite('player left', () => playerModel.setPlayerConnected(player.id, false));

    const verb = { left: 'left the room', kicked: 'was removed by the host', timeout: 'timed out' }[reason];
    this.notify('leave', `${player.username} ${verb}`, { playerId });

    if (this.players.size === 0) {
      this.dispose('empty');
      return;
    }
    if (this.hostId === playerId) this.transferHost();

    if (this.game) {
      if (this.players.size < this.limits.minPlayers) {
        this.notify('info', 'Not enough players left — ending the game early.');
        this.finishGame({ early: true });
        return;
      }
      this.maybeEndRoundEarly();
    }
    this.broadcast();
  }

  transferHost() {
    const next = this.connectedPlayers.find((p) => p.id !== this.hostId) ||
      this.playerList.find((p) => p.id !== this.hostId);
    if (!next) return;
    this.hostId = next.id;
    this.dbWrite('transfer host', () => roomModel.updateRoom(this.id, { hostId: next.userId }));
    this.notify('host', `${next.username} is now the host`, { playerId: next.id });
  }

  kick(hostPlayerId, targetId) {
    this.requireHost(hostPlayerId);
    if (targetId === hostPlayerId) throw new GameError("You can't kick yourself.");
    if (!this.players.has(targetId)) throw new GameError('That player is not in this room.', 'NOT_FOUND');
    this.removePlayer(targetId, 'kicked');
  }

  close(hostPlayerId) {
    this.requireHost(hostPlayerId);
    this.io.to(this.channel).emit('room:closed', { message: 'The host closed the room.' });
    this.dispose('closed');
  }

  /** Periodic housekeeping: disconnected players, missing host, empty rooms. */
  sweep(now = Date.now()) {
    if (this.disposed) return;
    const host = this.players.get(this.hostId);
    if (host && !host.connected && now - host.disconnectedAt > ROOM_LIMITS.hostDisconnectGraceMs &&
      this.connectedPlayers.length > 0) {
      this.transferHost();
      this.broadcast();
    }
    if (this.status === 'LOBBY') {
      for (const p of this.playerList) {
        if (!p.connected && now - p.disconnectedAt > ROOM_LIMITS.lobbyDisconnectGraceMs) {
          this.removePlayer(p.id, 'timeout');
          if (this.disposed) return;
        }
      }
    }
    if (this.connectedPlayers.length === 0 && now - this.lastActivity > ROOM_LIMITS.emptyRoomTtlMs) {
      this.dispose('idle');
    }
  }

  dispose(reason) {
    if (this.disposed) return;
    this.disposed = true;
    for (const t of this.timers) {
      clearTimeout(t);
      clearInterval(t);
    }
    this.timers.clear();
    if (this.game) {
      const g = this.game;
      this.dbWrite('abandon game', () => gameModel.abandonGame(g.id, g.round));
      this.game = null;
    }
    this.dbWrite('close room', () => roomModel.closeRoom(this.id));
    for (const p of this.players.values()) {
      const s = p.socketId && this.io.sockets.sockets.get(p.socketId);
      if (s) {
        s.leave(this.channel);
        s.data.roomCode = null;
        s.data.playerId = null;
      }
    }
    logger.info(`[room ${this.code}] disposed (${reason})`);
    this.onDispose?.(this);
  }

  // ---------------------------------------------------------------- game flow

  startGame(hostPlayerId) {
    this.requireHost(hostPlayerId);
    if (this.status !== 'LOBBY') throw new GameError('A game is already running.');
    const ready = this.connectedPlayers;
    if (ready.length < this.limits.minPlayers) {
      throw new GameError(
        this.mode === 'COUPLE'
          ? 'Your partner needs to join (and be online) before you can start ❤'
          : `At least ${this.limits.minPlayers} connected players are needed to start.`,
      );
    }
    // Disconnected lobby players are left out of the new game.
    for (const p of this.playerList) if (!p.connected) this.removePlayer(p.id, 'timeout');

    this.status = 'PLAYING';
    this.lastResults = null;
    const participants = new Map(
      this.playerList.map((p) => [p.id, { id: p.id, username: p.username, avatar: p.avatar }]),
    );
    this.game = {
      id: newId(),
      round: 0,
      totalRounds: GAME_RULES.totalRounds,
      usedLetters: [],
      phase: null,
      phaseEndsAt: null,
      letter: null,
      roundId: null,
      roundStartedAt: null,
      entries: new Map(),
      submitCounter: 0,
      scores: new Map([...participants.keys()].map((id) => [id, { total: 0, correct: 0, speed: 0, wins: 0 }])),
      participants,
      history: [],
      review: null,
      phaseTimer: null,
      tickTimer: null,
      startedAt: Date.now(),
    };
    const g = this.game;
    this.dbWrite('room playing', () => roomModel.updateRoom(this.id, { status: 'PLAYING' }));
    this.dbWrite('create game', () =>
      gameModel.createGame({ id: g.id, roomId: this.id, totalRounds: g.totalRounds, mode: this.mode }),
    );
    this.notify('start', 'The game is starting!');
    this.startRound();
  }

  startRound() {
    const g = this.game;
    if (!g) return;
    g.round += 1;
    g.letter = pickLetter(g.usedLetters);
    g.usedLetters.push(g.letter);
    g.roundId = newId();
    g.entries = new Map();
    g.submitCounter = 0;
    g.review = null;
    for (const p of this.playerList) {
      g.participants.set(p.id, { id: p.id, username: p.username, avatar: p.avatar });
      if (!g.scores.has(p.id)) g.scores.set(p.id, { total: 0, correct: 0, speed: 0, wins: 0 });
      g.entries.set(p.id, {
        playerId: p.id,
        answers: emptyAnswers(),
        submitted: false,
        submitOrder: null,
        submissionTime: null,
        invalidFields: new Set(),
        progress: 0,
      });
    }
    const { id: gameId, roundId, round, letter } = g;
    this.dbWrite('create round', () =>
      gameModel.createRound({ id: roundId, gameId, roundNumber: round, letter }),
    );

    // Couple Mode has no timers at all: the round opens immediately and waits for both partners.
    if (this.untimed) {
      g.roundStartedAt = Date.now();
      this.setPhase(PHASES.ACTIVE, null);
      return;
    }
    // Classic: short "get ready" countdown, then the 60 second round.
    this.setPhase(PHASES.COUNTDOWN, GAME_RULES.countdownMs, () => {
      g.roundStartedAt = Date.now();
      this.setPhase(PHASES.ACTIVE, GAME_RULES.roundDurationMs, () => this.endRound('timeout'));
    });
  }

  /** durationMs = null means the phase has no time limit (Couple Mode rounds and reviews). */
  setPhase(phase, durationMs, onEnd) {
    const g = this.game;
    this.clearTimer(g.phaseTimer);
    this.clearTimer(g.tickTimer);
    g.phase = phase;
    if (durationMs == null) {
      g.phaseEndsAt = null;
      g.phaseTimer = null;
      g.tickTimer = null;
      this.broadcast();
      return;
    }
    g.phaseEndsAt = Date.now() + durationMs;
    g.phaseTimer = this.setTimer(onEnd, durationMs);
    // Server-driven clock: every client renders the remaining time it receives.
    const tick = () => {
      if (!this.game || this.game !== g || g.phase !== phase) return;
      this.io.to(this.channel).emit('round:tick', {
        phase,
        round: g.round,
        remainingMs: Math.max(0, g.phaseEndsAt - Date.now()),
        serverNow: Date.now(),
      });
    };
    g.tickTimer = setInterval(tick, 1000);
    this.timers.add(g.tickTimer);
    this.broadcast();
  }

  /** Stores a player's in-progress answers so they survive refreshes and score at timeout. */
  saveDraft(playerId, rawAnswers) {
    const g = this.game;
    if (!g || g.phase !== PHASES.ACTIVE) return;
    const entry = g.entries.get(playerId);
    if (!entry || entry.submitted) return;
    entry.answers = cleanAnswers(rawAnswers);
    // Live progress (how many answers look valid) is shared with everyone; the words are not.
    const progress = this.progressOf(entry);
    if (progress !== entry.progress) {
      entry.progress = progress;
      this.broadcast();
    }
  }

  progressOf(entry) {
    return CATEGORIES.filter((c) => !autoCheck(entry.answers[c], this.game.letter)).length;
  }

  submit(playerId, rawAnswers) {
    const g = this.game;
    if (!g || g.phase !== PHASES.ACTIVE) throw new GameError('The round is not accepting answers right now.');
    const entry = g.entries.get(playerId);
    if (!entry) throw new GameError('You are not part of this round.');
    if (entry.submitted) throw new GameError('You already submitted this round.', 'DUPLICATE');

    const answers = cleanAnswers(rawAnswers);
    const missing = CATEGORIES.filter((c) => !answers[c]);
    if (missing.length) throw new GameError(`Fill in every category first (missing: ${missing.join(', ')}).`);

    g.submitCounter += 1;
    entry.answers = answers;
    entry.submitted = true;
    entry.submitOrder = g.submitCounter;
    entry.submissionTime = Date.now() - g.roundStartedAt;
    entry.progress = this.progressOf(entry);
    this.touch();

    const player = this.players.get(playerId);
    const secs = (entry.submissionTime / 1000).toFixed(1);
    const ordinal = ['first', 'second', 'third'][entry.submitOrder - 1];
    this.notify(
      'submit',
      ordinal ? `${player.username} submitted ${ordinal} (${secs}s)` : `${player.username} submitted (${secs}s)`,
      { playerId, order: entry.submitOrder },
    );
    this.broadcast();
    this.maybeEndRoundEarly();
    return { order: entry.submitOrder, submissionTime: entry.submissionTime };
  }

  maybeEndRoundEarly() {
    const g = this.game;
    if (!g || g.phase !== PHASES.ACTIVE) return;
    const waiting = this.connectedPlayers.filter((p) => {
      const e = g.entries.get(p.id);
      return e && !e.submitted;
    });
    const anySubmitted = [...g.entries.values()].some((e) => e.submitted);
    if (waiting.length === 0 && anySubmitted) this.endRound('all-submitted');
  }

  computeReview() {
    const g = this.game;
    const entries = [...g.entries.values()].filter((e) => g.participants.has(e.playerId));
    const { winnerId, results } = scoreRound(g.letter, entries);
    g.review = { winnerId, results };
    return g.review;
  }

  endRound(reason) {
    const g = this.game;
    if (!g || g.phase !== PHASES.ACTIVE) return;
    g.endReason = reason;
    this.computeReview();
    if (this.mode === 'COUPLE') this.pickLoveMessage();
    const winner = g.review.winnerId && g.participants.get(g.review.winnerId);
    this.notify(
      'round',
      winner ? `${winner.username} wins round ${g.round}!` : `Round ${g.round}: no winner`,
    );
    this.setPhase(PHASES.REVIEW, this.untimed ? null : GAME_RULES.reviewMs, () => this.finalizeRound());
  }

  /** Couple Mode: a random cute message that fits whether the round had a winner. */
  pickLoveMessage() {
    const g = this.game;
    const pool = g.review.winnerId ? LOVE_MESSAGES.won : LOVE_MESSAGES.noWinner;
    g.loveMessage = pool[Math.floor(Math.random() * pool.length)];
  }

  /** Host review: toggle a single answer between valid and invalid. */
  reviewAnswer(hostPlayerId, { playerId, category, invalid }) {
    this.requireHost(hostPlayerId);
    const g = this.game;
    if (!g || g.phase !== PHASES.REVIEW) throw new GameError('Answers can only be reviewed between rounds.');
    if (!CATEGORIES.includes(category)) throw new GameError('Unknown category.');
    const entry = g.entries.get(playerId);
    if (!entry) throw new GameError('No answers for that player.');
    if (invalid) entry.invalidFields.add(category);
    else entry.invalidFields.delete(category);
    const hadWinner = Boolean(g.review?.winnerId);
    this.computeReview();
    if (this.mode === 'COUPLE' && hadWinner !== Boolean(g.review.winnerId)) this.pickLoveMessage();
    this.touch();
    this.broadcast();
  }

  continueNow(hostPlayerId) {
    // Without a review timer, either partner may move a Couple game on.
    if (!this.untimed) this.requireHost(hostPlayerId);
    const g = this.game;
    if (!g || g.phase !== PHASES.REVIEW) throw new GameError('Nothing to continue right now.');
    this.finalizeRound();
  }

  /** Adds a reviewed round to the running totals, the history and the database. */
  applyRoundResults({ winnerId, results }) {
    const g = this.game;
    const perPlayer = {};
    for (const r of results.values()) {
      const s = g.scores.get(r.playerId);
      s.total += r.total;
      s.correct += r.correct;
      s.speed += r.speedBonus;
      if (r.playerId === winnerId) s.wins += 1;
      perPlayer[r.playerId] = {
        points: r.points,
        speedBonus: r.speedBonus,
        total: r.total,
        correct: r.correct,
        submitted: r.submitted,
        submissionTime: r.submissionTime,
        answers: Object.fromEntries(CATEGORIES.map((c) => [c, r.fields[c].value])),
        invalid: CATEGORIES.filter((c) => !r.fields[c].valid),
      };
    }
    g.history.push({ round: g.round, letter: g.letter, winnerId, perPlayer });
    const rows = [...results.values()];
    const roundId = g.roundId;
    this.dbWrite('complete round', () => gameModel.completeRound({ roundId, winnerId, results: rows }));
  }

  finalizeRound() {
    const g = this.game;
    if (!g || g.phase !== PHASES.REVIEW) return;
    this.applyRoundResults(g.review || this.computeReview());
    if (g.round >= g.totalRounds) this.finishGame({ early: false });
    else this.startRound();
  }

  finishGame({ early }) {
    const g = this.game;
    if (!g) return;
    this.clearTimer(g.phaseTimer);
    this.clearTimer(g.tickTimer);

    // A round still under review counts; a round still being played does not.
    if (early && g.phase === PHASES.REVIEW) {
      g.phase = null;
      this.applyRoundResults(g.review);
    }

    const players = [...g.scores.entries()].map(([id, s]) => ({ id, ...s }));
    const { ranking, winners, isTie } = rankPlayers(players);
    const roundsPlayed = g.history.length;

    this.lastResults = {
      gameId: g.id,
      mode: this.mode,
      playerOneId: this.creatorId,
      endedEarly: early,
      roundsPlayed,
      totalRounds: g.totalRounds,
      isTie,
      winners,
      ranking: ranking.map((p) => ({ ...g.participants.get(p.id), ...p })),
      rounds: g.history.map((h) => ({
        round: h.round,
        letter: h.letter,
        winnerId: h.winnerId,
        perPlayer: h.perPlayer,
      })),
      finishedAt: Date.now(),
    };

    const persistedRanking = ranking.map((p) => ({ ...p }));
    const status = roundsPlayed > 0 ? 'FINISHED' : 'ABANDONED';
    this.dbWrite('finish game', () =>
      status === 'FINISHED'
        ? gameModel.finishGame({ gameId: g.id, currentRound: roundsPlayed, isTie, ranking: persistedRanking })
        : gameModel.abandonGame(g.id, 0),
    );
    this.dbWrite('room lobby', () => roomModel.updateRoom(this.id, { status: 'LOBBY' }));

    this.game = null;
    this.status = 'LOBBY';
    const names = winners.map((id) => g.participants.get(id)?.username).join(' & ');
    this.notify('finish', isTie ? `It's a tie between ${names}!` : `${names} wins the game!`);
    this.touch();
    this.broadcast();
  }

  // ---------------------------------------------------------------- state

  publicGameState() {
    const g = this.game;
    if (!g) return null;
    const entries = [...g.entries.values()];
    const status = entries
      .filter((e) => g.participants.has(e.playerId))
      .map((e) => ({
        playerId: e.playerId,
        submitted: e.submitted,
        submitOrder: e.submitOrder,
        submissionTime: e.submissionTime,
        progress: e.progress ?? 0,
      }));

    let review = null;
    if (g.phase === PHASES.REVIEW && g.review) {
      review = {
        winnerId: g.review.winnerId,
        endReason: g.endReason,
        loveMessage: this.mode === 'COUPLE' ? g.loveMessage : null,
        results: [...g.review.results.values()],
      };
    }

    return {
      id: g.id,
      round: g.round,
      totalRounds: g.totalRounds,
      phase: g.phase,
      letter: g.phase === PHASES.COUNTDOWN ? null : g.letter,
      usedLetters: g.phase === PHASES.COUNTDOWN ? g.usedLetters.slice(0, -1) : g.usedLetters,
      timed: !this.untimed,
      phaseEndsAt: g.phaseEndsAt,
      remainingMs: g.phaseEndsAt == null ? null : Math.max(0, g.phaseEndsAt - Date.now()),
      roundDurationMs: this.untimed ? null : GAME_RULES.roundDurationMs,
      reviewMs: GAME_RULES.reviewMs,
      status,
      scores: [...g.scores.entries()].map(([playerId, s]) => ({ playerId, ...s })),
      participants: [...g.participants.values()],
      review,
      history: g.history.map((h) => ({
        round: h.round,
        letter: h.letter,
        winnerId: h.winnerId,
        totals: Object.fromEntries(Object.entries(h.perPlayer).map(([id, v]) => [id, v.total])),
      })),
    };
  }

  stateFor(playerId) {
    const g = this.game;
    const entry = g?.entries.get(playerId);
    return {
      code: this.code,
      mode: this.mode,
      creatorId: this.creatorId,
      status: this.status,
      hostId: this.hostId,
      meId: playerId,
      serverNow: Date.now(),
      rules: {
        minPlayers: this.limits.minPlayers,
        maxPlayers: this.limits.maxPlayers,
        totalRounds: GAME_RULES.totalRounds,
        roundDurationMs: this.untimed ? null : GAME_RULES.roundDurationMs,
        maxAnswerLength: GAME_RULES.maxAnswerLength,
      },
      players: this.playerList.map((p) => ({
        id: p.id,
        username: p.username,
        avatar: p.avatar,
        connected: p.connected,
        isHost: p.id === this.hostId,
        score: g?.scores.get(p.id)?.total ?? 0,
      })),
      game: this.publicGameState(),
      me: entry
        ? {
            answers: entry.answers,
            submitted: entry.submitted,
            submitOrder: entry.submitOrder,
            submissionTime: entry.submissionTime,
          }
        : null,
      lastResults: this.lastResults,
    };
  }

  broadcast() {
    if (this.disposed) return;
    for (const p of this.players.values()) {
      if (!p.socketId) continue;
      this.io.to(p.socketId).emit('room:state', this.stateFor(p.id));
    }
  }
}
