import { io } from 'socket.io-client';

// Same origin in production (Express serves the app) and via the Vite proxy in development.
const url = import.meta.env.VITE_SOCKET_URL || undefined;

export const socket = io(url, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 500,
  reconnectionDelayMax: 4000,
  timeout: 15000,
});

/** Emits an event and resolves with the server's acknowledgement (or a timeout error). */
export function emitAck(event, payload = {}, timeoutMs = 10000) {
  return new Promise((resolve) => {
    if (!socket.connected) {
      resolve({ ok: false, error: 'Not connected. Reconnecting…', code: 'OFFLINE' });
      return;
    }
    socket.timeout(timeoutMs).emit(event, payload, (err, res) => {
      if (err) resolve({ ok: false, error: 'The server did not respond. Please try again.', code: 'TIMEOUT' });
      else resolve(res || { ok: false, error: 'Unexpected response' });
    });
  });
}
