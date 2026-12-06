import { prisma } from '../db/prisma.js';

export const upsertUser = ({ id, username, avatar }) =>
  prisma.user.upsert({
    where: { id },
    create: { id, username, avatar },
    update: { username, avatar },
  });
