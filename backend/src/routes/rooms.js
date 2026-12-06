import { Router } from 'express';
import { normalizeRoomCode } from '../utils/roomCode.js';

export function roomRoutes({ manager }) {
  const router = Router();
  // Lets the join screen validate a code before asking for a name. Reveals nothing private.
  router.get('/:code', (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    if (!code) return res.status(400).json({ error: 'Room codes are 6 letters/numbers.' });
    const room = manager.getRoom(code);
    if (!room) return res.status(404).json({ error: 'No room with that code.' });
    return res.json({
      code,
      mode: room.mode,
      status: room.status,
      players: room.players.size,
      maxPlayers: room.limits.maxPlayers,
      // Lets the join screen show who is waiting (Couple Mode invitation).
      host: room.getPlayer(room.hostId) ? { username: room.getPlayer(room.hostId).username, avatar: room.getPlayer(room.hostId).avatar } : null,
    });
  });
  return router;
}
