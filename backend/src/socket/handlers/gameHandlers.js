import { GameError } from '../../game/Room.js';

export function registerGameHandlers(ctx, socket, on) {
  on('game:start', (_p, { room, player }) => {
    room.startGame(player.id);
    return {};
  }, { seated: true });

  on('game:draft', (payload, { room, player }) => {
    room.saveDraft(player.id, payload.answers);
    return {};
  }, { seated: true, bucket: 'draft' });

  on('game:submit', (payload, { room, player }) => room.submit(player.id, payload.answers), { seated: true });

  on('game:review', (payload, { room, player }) => {
    room.reviewAnswer(player.id, payload);
    return {};
  }, { seated: true });

  on('game:continue', (_p, { room, player }) => {
    room.continueNow(player.id);
    return {};
  }, { seated: true });

  // Host: start a new game right away. Others: ask the host for a rematch.
  on('game:rematch', (_p, { room, player }) => {
    if (room.status !== 'LOBBY') throw new GameError('A game is already running.');
    if (room.isHost(player.id)) {
      room.startGame(player.id);
      return { started: true };
    }
    const now = Date.now();
    if (player.lastRematchAsk && now - player.lastRematchAsk < 10_000) return { started: false };
    player.lastRematchAsk = now;
    room.notify('rematch', `${player.username} wants a rematch!`, { playerId: player.id });
    return { started: false };
  }, { seated: true });

  on('time:sync', () => ({ serverNow: Date.now() }));
}
