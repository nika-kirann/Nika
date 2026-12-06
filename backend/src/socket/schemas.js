import { z } from 'zod';
import { CATEGORIES } from '../game/constants.js';

const answer = z.string().max(200);
export const answersSchema = z.object(
  Object.fromEntries(CATEGORIES.map((c) => [c, answer.optional().default('')])),
).strict();

const identity = {
  username: z.string().min(1).max(64),
  avatar: z.string().max(32),
  userId: z.string().max(64).optional().nullable(),
};

export const schemas = {
  'room:create': z.object({ ...identity, mode: z.enum(['CLASSIC', 'COUPLE']).optional() }).strict(),
  'room:join': z.object({ ...identity, code: z.string().min(1).max(12) }).strict(),
  'session:resume': z.object({ code: z.string().max(12), token: z.string().min(10).max(64) }).strict(),
  'room:leave': z.object({}).strict().optional(),
  'room:kick': z.object({ playerId: z.string().uuid() }).strict(),
  'room:close': z.object({}).strict().optional(),
  'game:start': z.object({}).strict().optional(),
  'game:draft': z.object({ answers: answersSchema }).strict(),
  'game:submit': z.object({ answers: answersSchema }).strict(),
  'game:review': z
    .object({ playerId: z.string().uuid(), category: z.enum(CATEGORIES), invalid: z.boolean() })
    .strict(),
  'game:continue': z.object({}).strict().optional(),
  'game:rematch': z.object({}).strict().optional(),
  'time:sync': z.object({ clientNow: z.number() }).strict().optional(),
};
