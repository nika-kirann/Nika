import { Router } from 'express';
import * as gameModel from '../models/gameModel.js';
import { isUuid } from '../utils/ids.js';
import { normalizeRoomCode } from '../utils/roomCode.js';
import { autoCheck } from '../game/scoring.js';
import { CATEGORIES } from '../game/constants.js';

/** Adds the list of rejected categories (automatic check or host review) to each saved answer. */
function withInvalidFields(game) {
  return {
    ...game,
    rounds: game.rounds.map((r) => ({
      ...r,
      answers: r.answers.map((a) => ({
        ...a,
        invalid: CATEGORIES.filter((c) => a.invalidFields.includes(c) || autoCheck(a[c], r.letter)),
      })),
    })),
  };
}

export function gameRoutes() {
  const router = Router();

  // GET /api/games?userId=<uuid>  or  /api/games?roomCode=ABC123
  router.get('/', async (req, res, next) => {
    try {
      const { userId, roomCode } = req.query;
      const mode = ['CLASSIC', 'COUPLE'].includes(req.query.mode) ? req.query.mode : undefined;
      if (req.query.mode && !mode) return res.status(400).json({ error: 'Invalid mode' });
      if (userId) {
        if (!isUuid(userId)) return res.status(400).json({ error: 'Invalid user id' });
        return res.json({ games: await gameModel.listGamesForUser(userId, { mode }) });
      }
      if (roomCode) {
        const code = normalizeRoomCode(roomCode);
        if (!code) return res.status(400).json({ error: 'Invalid room code' });
        return res.json({ games: await gameModel.listGamesForRoomCode(code, { mode }) });
      }
      return res.status(400).json({ error: 'Pass userId or roomCode' });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Invalid game id' });
      const game = await gameModel.getGameDetail(req.params.id);
      if (!game) return res.status(404).json({ error: 'Game not found' });
      return res.json({ game: withInvalidFields(game) });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
