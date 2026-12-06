import { GameError } from '../../game/Room.js';
import { isValidAvatar, randomAvatar } from '../../game/constants.js';
import { normalizeRoomCode } from '../../utils/roomCode.js';
import { sanitizeUsername } from '../../utils/sanitize.js';
import { isUuid, newId } from '../../utils/ids.js';
import * as userModel from '../../models/userModel.js';

function identityFrom(payload) {
  const username = sanitizeUsername(payload.username);
  if (!username) {
    throw new GameError('Names must be 2-16 characters: letters, numbers, spaces, _ . or -');
  }
  const avatar = isValidAvatar(payload.avatar) ? payload.avatar : randomAvatar();
  const userId = isUuid(payload.userId) ? payload.userId : newId();
  return { username, avatar, userId };
}

/** Leaves whatever room this socket was seated in (used before creating/joining another). */
function leaveCurrent(ctx, socket) {
  const { roomCode, playerId } = socket.data;
  if (!roomCode || !playerId) return;
  const room = ctx.manager.getRoom(roomCode);
  room?.removePlayer(playerId, 'left');
  socket.data.roomCode = null;
  socket.data.playerId = null;
}

function seatResult(room, player) {
  return {
    code: room.code,
    token: player.token,
    playerId: player.id,
    userId: player.userId,
    state: room.stateFor(player.id),
  };
}

export function registerRoomHandlers(ctx, socket, on) {
  on('room:create', (payload) => {
    if (!ctx.limits.createRoom.hit(socket.data.ip)) {
      throw new GameError('You are creating rooms too quickly. Please wait a few minutes.', 'RATE_LIMITED');
    }
    const id = identityFrom(payload);
    leaveCurrent(ctx, socket);
    const room = ctx.manager.createRoom(payload.mode || 'CLASSIC');
    try {
      room.dbWrite('upsert user', () => userModel.upsertUser({ id: id.userId, username: id.username, avatar: id.avatar }));
      const player = room.addPlayer(id);
      room.attachSocket(player, socket);
      return seatResult(room, player);
    } catch (err) {
      room.dispose('create-failed');
      throw err;
    }
  });

  on('room:join', (payload) => {
    if (!ctx.limits.joinRoom.hit(socket.data.ip)) {
      throw new GameError('Too many join attempts. Please wait a minute.', 'RATE_LIMITED');
    }
    const code = normalizeRoomCode(payload.code);
    if (!code) throw new GameError('Room codes are 6 letters/numbers.', 'INVALID_CODE');
    const room = ctx.manager.getRoom(code);
    if (!room) throw new GameError('No room with that code. Check the code and try again.', 'NOT_FOUND');
    const id = identityFrom(payload);
    if (socket.data.roomCode !== code) leaveCurrent(ctx, socket);
    room.dbWrite('upsert user', () => userModel.upsertUser({ id: id.userId, username: id.username, avatar: id.avatar }));
    const player = room.addPlayer(id);
    room.attachSocket(player, socket);
    return seatResult(room, player);
  });

  // Refresh / network drop: get your seat back with the token stored in the browser.
  on('session:resume', (payload) => {
    const code = normalizeRoomCode(payload.code);
    const found = code && ctx.manager.findByToken(code, payload.token);
    if (!found) throw new GameError('That game is no longer available.', 'NOT_FOUND');
    if (socket.data.roomCode && socket.data.roomCode !== code) leaveCurrent(ctx, socket);
    found.room.attachSocket(found.player, socket);
    return seatResult(found.room, found.player);
  });

  on('room:leave', () => {
    leaveCurrent(ctx, socket);
    return {};
  });

  on('room:kick', (payload, { room, player }) => {
    room.kick(player.id, payload.playerId);
    return {};
  }, { seated: true });

  on('room:close', (_p, { room, player }) => {
    room.close(player.id);
    return {};
  }, { seated: true });
}
