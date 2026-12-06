import helmet from 'helmet';
import cors from 'cors';
import { env } from '../config/env.js';

/** Allowed browser origins: CLIENT_URL list in production, anything during local development. */
export function corsOrigin(origin, callback) {
  // Same-origin requests (the normal case when Express serves the React build) send no Origin
  // for most requests, or the app's own origin.
  if (!origin) return callback(null, true);
  const clean = origin.replace(/\/$/, '');
  if (env.clientUrls.includes(clean)) return callback(null, true);
  if (!env.isProd) return callback(null, true);
  if (env.clientUrls.length === 0) return callback(null, true); // single-service deploy without CLIENT_URL
  return callback(null, false);
}

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'img-src': ["'self'", 'data:'],
      // canvas-confetti renders in a blob: web worker
      'worker-src': ["'self'", 'blob:'],
      'connect-src': ["'self'", 'ws:', 'wss:', ...env.clientUrls],
    },
  },
  crossOriginEmbedderPolicy: false,
});

export const corsMiddleware = cors({ origin: corsOrigin, credentials: true });
