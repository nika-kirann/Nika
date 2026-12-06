import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { io as connect } from 'socket.io-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Starts the real server with short timers. Returns { url, stop }. */
export async function startServer(port, { roundMs = 2500 } = {}) {
  const server = spawn(process.execPath, ['src/index.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, PORT: String(port), NODE_ENV: 'test', ROUND_DURATION_MS: String(roundMs), COUNTDOWN_MS: '150', REVIEW_MS: '400' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server did not start')), 15000);
    server.stdout.on('data', (d) => {
      if (String(d).includes('listening')) {
        clearTimeout(t);
        resolve();
      }
    });
  });
  const sockets = [];
  return {
    url: `http://127.0.0.1:${port}`,
    sockets,
    async stop() {
      for (const s of sockets) s.disconnect();
      server.kill('SIGTERM');
      await new Promise((r) => server.on('exit', r));
    },
  };
}

/** A scripted player: a real Socket.IO client that tracks the latest room state. */
export function client(srv) {
  const socket = connect(srv.url, { transports: ['websocket'], forceNew: true, reconnection: false });
  srv.sockets.push(socket);
  const c = {
    socket,
    state: null,
    notes: [],
    listeners: new Set(),
    emit(event, payload = {}) {
      return new Promise((resolve) => socket.emit(event, payload, resolve));
    },
    waitFor(fn, label = 'state', timeout = 8000) {
      return new Promise((resolve, reject) => {
        if (c.state && fn(c.state)) return resolve(c.state);
        const t = setTimeout(() => {
          c.listeners.delete(check);
          reject(new Error(`timeout waiting for ${label}`));
        }, timeout);
        const check = (s) => {
          if (fn(s)) {
            clearTimeout(t);
            c.listeners.delete(check);
            resolve(s);
          }
        };
        c.listeners.add(check);
      });
    },
  };
  socket.on('room:state', (s) => {
    c.state = s;
    for (const l of [...c.listeners]) l(s);
  });
  socket.on('notify', (n) => c.notes.push(n));
  return new Promise((resolve) => socket.on('connect', () => resolve(c)));
}

export const answersFor = (letter, overrides = {}) => ({
  name: `${letter}obby`,
  place: `${letter}ville`,
  flower: `${letter}loom`,
  food: `${letter}urrito`,
  animal: `${letter}eaver`,
  thing: `${letter}ox`,
  ...overrides,
});

export const phaseIs = (round, phase) => (s) => s.game?.round === round && s.game?.phase === phase;
