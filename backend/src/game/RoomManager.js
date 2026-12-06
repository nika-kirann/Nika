import { Room, GameError } from './Room.js';
import { ROOM_LIMITS } from './constants.js';
import { generateRoomCode } from '../utils/roomCode.js';

/** In-memory registry of live rooms plus the reconnect-token index. */
export class RoomManager {
  constructor({ io, persist = true }) {
    this.io = io;
    this.persist = persist;
    /** @type {Map<string, Room>} */
    this.rooms = new Map();
    this.sweepTimer = setInterval(() => this.sweep(), 15_000);
    this.sweepTimer.unref?.();
  }

  createRoom(mode = 'CLASSIC') {
    if (this.rooms.size >= ROOM_LIMITS.maxRooms) {
      throw new GameError('The server is busy right now. Please try again in a minute.', 'BUSY');
    }
    const code = generateRoomCode((c) => this.rooms.has(c));
    const room = new Room({
      code,
      io: this.io,
      persist: this.persist,
      mode,
      onDispose: (r) => this.rooms.delete(r.code),
    });
    this.rooms.set(code, room);
    return room;
  }

  getRoom(code) {
    return this.rooms.get(code) || null;
  }

  /** Finds the seat that belongs to a reconnect token. */
  findByToken(code, token) {
    const room = this.getRoom(code);
    if (!room || typeof token !== 'string') return null;
    for (const p of room.players.values()) {
      if (p.token === token) return { room, player: p };
    }
    return null;
  }

  sweep() {
    const now = Date.now();
    for (const room of [...this.rooms.values()]) room.sweep(now);
  }

  stats() {
    let players = 0;
    let playing = 0;
    for (const r of this.rooms.values()) {
      players += r.players.size;
      if (r.status === 'PLAYING') playing += 1;
    }
    return { rooms: this.rooms.size, playing, players };
  }

  async shutdown() {
    clearInterval(this.sweepTimer);
    const rooms = [...this.rooms.values()];
    for (const room of rooms) {
      this.io.to(room.channel).emit('server:shutdown', {
        message: 'The server is restarting. Please create a new room in a moment.',
      });
      room.dispose('shutdown');
    }
    await Promise.allSettled(rooms.map((r) => r.db.drain()));
  }
}
