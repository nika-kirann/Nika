import { prisma } from '../db/prisma.js';
import { CATEGORIES } from '../game/constants.js';

export const createGame = ({ id, roomId, totalRounds, mode = 'CLASSIC' }) =>
  prisma.game.create({ data: { id, roomId, mode, totalRounds, currentRound: 0, status: 'IN_PROGRESS' } });

export const createRound = ({ id, gameId, roundNumber, letter }) =>
  prisma.$transaction([
    prisma.round.create({ data: { id, gameId, roundNumber, letter, status: 'ACTIVE' } }),
    prisma.game.update({ where: { id: gameId }, data: { currentRound: roundNumber } }),
  ]);

/** Saves a finished round with every player's answers and points. */
export function completeRound({ roundId, winnerId, results }) {
  const ops = [
    prisma.round.update({
      where: { id: roundId },
      data: { winnerId, status: 'COMPLETED', endedAt: new Date() },
    }),
  ];
  for (const r of results) {
    const answerFields = Object.fromEntries(CATEGORIES.map((c) => [c, r.fields[c].value]));
    const data = {
      ...answerFields,
      invalidFields: CATEGORIES.filter((c) => r.fields[c].hostInvalid),
      submitted: r.submitted,
      submitOrder: r.submitOrder,
      submissionTime: r.submissionTime,
      points: r.points,
      speedBonus: r.speedBonus,
      correctCount: r.correct,
    };
    ops.push(
      prisma.answer.upsert({
        where: { roundId_playerId: { roundId, playerId: r.playerId } },
        create: { roundId, playerId: r.playerId, ...data },
        update: data,
      }),
    );
  }
  return prisma.$transaction(ops);
}

export function finishGame({ gameId, currentRound, isTie, ranking, status = 'FINISHED' }) {
  return prisma.$transaction([
    prisma.game.update({
      where: { id: gameId },
      data: { status, currentRound, isTie, finishedAt: new Date() },
    }),
    ...ranking.map((p) =>
      prisma.gameResult.upsert({
        where: { gameId_playerId: { gameId, playerId: p.id } },
        create: {
          gameId,
          playerId: p.id,
          rank: p.rank,
          totalScore: p.total,
          correctAnswers: p.correct,
          speedBonus: p.speed,
          roundsWon: p.wins,
        },
        update: {},
      }),
    ),
    ...ranking.map((p) =>
      prisma.player.update({ where: { id: p.id }, data: { totalScore: p.total } }),
    ),
  ]);
}

export const abandonGame = (gameId, currentRound) =>
  prisma.game.update({
    where: { id: gameId },
    data: { status: 'ABANDONED', currentRound, finishedAt: new Date() },
  });

const gameSummarySelect = {
  id: true,
  mode: true,
  totalRounds: true,
  currentRound: true,
  status: true,
  isTie: true,
  startedAt: true,
  finishedAt: true,
  room: { select: { roomCode: true, hostId: true } },
  results: {
    orderBy: { rank: 'asc' },
    select: {
      rank: true,
      totalScore: true,
      correctAnswers: true,
      speedBonus: true,
      roundsWon: true,
      player: { select: { id: true, username: true, avatar: true, userId: true } },
    },
  },
};

/** Finished games that a given (anonymous) user played in. */
export const listGamesForUser = (userId, { mode, take = 30 } = {}) =>
  prisma.game.findMany({
    where: { status: 'FINISHED', ...(mode ? { mode } : {}), results: { some: { player: { userId } } } },
    orderBy: { finishedAt: 'desc' },
    take,
    select: gameSummarySelect,
  });

/** Finished games played in a room with this code. */
export const listGamesForRoomCode = (roomCode, { mode, take = 30 } = {}) =>
  prisma.game.findMany({
    where: { status: 'FINISHED', ...(mode ? { mode } : {}), room: { roomCode } },
    orderBy: { finishedAt: 'desc' },
    take,
    select: gameSummarySelect,
  });

export const getGameDetail = (id) =>
  prisma.game.findFirst({
    where: { id, status: 'FINISHED' },
    select: {
      ...gameSummarySelect,
      rounds: {
        orderBy: { roundNumber: 'asc' },
        select: {
          roundNumber: true,
          letter: true,
          winnerId: true,
          answers: {
            select: {
              playerId: true,
              name: true,
              place: true,
              flower: true,
              food: true,
              animal: true,
              thing: true,
              invalidFields: true,
              submitted: true,
              submitOrder: true,
              submissionTime: true,
              points: true,
              speedBonus: true,
              correctCount: true,
            },
          },
        },
      },
    },
  });
