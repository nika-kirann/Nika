import { prisma } from '../db/prisma.js';

export const upsertPlayer = ({ id, roomId, userId, username, avatar }) =>
  prisma.player.upsert({
    where: { roomId_userId: { roomId, userId } },
    create: { id, roomId, userId, username, avatar, isConnected: true },
    update: { username, avatar, isConnected: true },
  });

export const setPlayerConnected = (id, isConnected) =>
  prisma.player.update({ where: { id }, data: { isConnected } });

export const setPlayerScore = (id, totalScore) =>
  prisma.player.update({ where: { id }, data: { totalScore } });
