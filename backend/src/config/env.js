import 'dotenv/config';

const toInt = (v, fallback) => {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
};

const nodeEnv = process.env.NODE_ENV || 'development';

// CLIENT_URL may be a comma separated list of allowed origins.
const clientUrls = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: toInt(process.env.PORT, 8000),
  databaseUrl: process.env.DATABASE_URL || '',
  clientUrls,
  // Number of reverse proxies in front of the app (Koyeb = 1).
  trustProxy: toInt(process.env.TRUST_PROXY, 1),
  // Timing overrides are only used by automated tests to run a 10-round game quickly.
  roundDurationMs: toInt(process.env.ROUND_DURATION_MS, 60_000),
  countdownMs: toInt(process.env.COUNTDOWN_MS, 3_000),
  reviewMs: toInt(process.env.REVIEW_MS, 20_000),
};
