import { Server } from 'socket.io';
import { ZodError } from 'zod';
import { RoomManager } from '../game/RoomManager.js';
import { GameError } from '../game/Room.js';
import { schemas } from './schemas.js';
import { TokenBucket, KeyedWindowLimiter } from './rateLimiter.js';
import { registerRoomHandlers } from './handlers/roomHandlers.js';
import { registerGameHandlers } from './handlers/gameHandlers.js';
import { logger } from '../utils/logger.js';

const MAX_CONNECTIONS_PER_IP = 30;

function clientIp(socket) {
  // Koyeb terminates TLS in a proxy and forwards the original address.
  const fwd = socket.handshake.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return socket.handshake.address;
}

export function createSocketServer(httpServer, { corsOrigin, persist = true }) {
  const io = new Server(httpServer, {
    cors: { origin: corsOrigin, credentials: true },
    maxHttpBufferSize: 16 * 1024,
    pingInterval: 20_000,
    pingTimeout: 20_000,
    connectionStateRecovery: { maxDisconnectionDuration: 0 },
  });

  const manager = new RoomManager({ io, persist });
  const ctx = {
    io,
    manager,
    limits: {
      createRoom: new KeyedWindowLimiter(15, 10 * 60_000),
      joinRoom: new KeyedWindowLimiter(40, 60_000),
    },
  };
  const connectionsPerIp = new Map();

  io.on('connection', (socket) => {
    const ip = clientIp(socket);
    socket.data.ip = ip;
    const count = (connectionsPerIp.get(ip) || 0) + 1;
    connectionsPerIp.set(ip, count);
    if (count > MAX_CONNECTIONS_PER_IP) {
      socket.emit('server:error', { message: 'Too many connections from your network.' });
      socket.disconnect(true);
    }

    const buckets = {
      default: new TokenBucket(20, 8),
      draft: new TokenBucket(6, 3),
    };
    let violations = 0;

    /**
     * Registers a validated, rate-limited, error-safe handler. Every client event must
     * pass its zod schema; handlers that need a seat get { room, player } resolved here.
     */
    const on = (event, handler, { seated = false, bucket = 'default' } = {}) => {
      const schema = schemas[event];
      socket.on(event, async (...args) => {
        const ack = typeof args[args.length - 1] === 'function' ? args.pop() : () => {};
        const reply = (body) => {
          try {
            ack(body);
          } catch {
            /* client went away */
          }
        };
        if (!buckets[bucket].take()) {
          violations += 1;
          if (violations > 100) socket.disconnect(true);
          return reply({ ok: false, error: 'Slow down a little!', code: 'RATE_LIMITED' });
        }
        try {
          const payload = schema ? schema.parse(args[0] ?? undefined) : args[0];
          let seat = null;
          if (seated) {
            const room = socket.data.roomCode && manager.getRoom(socket.data.roomCode);
            const player = room?.getPlayer(socket.data.playerId);
            if (!room || !player) throw new GameError('You are not in a room.', 'NOT_IN_ROOM');
            seat = { room, player };
          }
          const result = await handler(payload ?? {}, seat);
          reply({ ok: true, ...(result || {}) });
        } catch (err) {
          if (err instanceof GameError) return reply({ ok: false, error: err.message, code: err.code });
          if (err instanceof ZodError) {
            violations += 1;
            return reply({ ok: false, error: 'Invalid request.', code: 'INVALID' });
          }
          logger.error(`[socket] ${event} failed`, err);
          return reply({ ok: false, error: 'Something went wrong. Please try again.', code: 'SERVER' });
        }
      });
    };

    registerRoomHandlers(ctx, socket, on);
    registerGameHandlers(ctx, socket, on);

    socket.on('disconnect', (reason) => {
      logger.debug(`[socket] ${socket.id} disconnected: ${reason}`);
      const n = (connectionsPerIp.get(ip) || 1) - 1;
      if (n <= 0) connectionsPerIp.delete(ip);
      else connectionsPerIp.set(ip, n);
      const { roomCode, playerId } = socket.data;
      if (roomCode && playerId) manager.getRoom(roomCode)?.handleDisconnect(playerId, socket.id);
    });
  });

  return { io, manager };
}
