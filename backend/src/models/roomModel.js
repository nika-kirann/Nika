import { prisma } from '../db/prisma.js';

export const createRoom = ({ id, roomCode, hostId, mode = 'CLASSIC' }) =>
  prisma.room.create({ data: { id, roomCode, hostId, mode, status: 'LOBBY' } });

export const updateRoom = (id, data) => prisma.room.update({ where: { id }, data });

export const closeRoom = (id) =>
  prisma.room.update({ where: { id }, data: { status: 'CLOSED', closedAt: new Date() } });

/** Called at boot: rooms live in memory, so anything left open by a previous process is closed. */
export async function closeStaleRooms() {
  const now = new Date();
  const [rooms, games] = await prisma.$transaction([
    prisma.room.updateMany({ where: { status: { not: 'CLOSED' } }, data: { status: 'CLOSED', closedAt: now } }),
    prisma.game.updateMany({ where: { status: 'IN_PROGRESS' }, data: { status: 'ABANDONED', finishedAt: now } }),
    prisma.player.updateMany({ where: { isConnected: true }, data: { isConnected: false } }),
  ]);
  return { rooms: rooms.count, games: games.count };
}
