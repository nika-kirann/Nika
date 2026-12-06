import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import { env } from './config/env.js';
import { securityHeaders, corsMiddleware } from './middleware/security.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.js';
import { gameRoutes } from './routes/games.js';
import { roomRoutes } from './routes/rooms.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_STATIC = path.resolve(__dirname, '../../frontend/dist');

export function createApp({ manager }) {
  const app = express();
  app.set('trust proxy', env.trustProxy); // Koyeb reverse proxy
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(compression());
  app.use(express.json({ limit: '10kb' }));

  app.use(healthRoutes({ manager }));
  app.use('/api', corsMiddleware, apiLimiter);
  app.use('/api/games', gameRoutes());
  app.use('/api/rooms', roomRoutes({ manager }));
  app.use('/api', notFound);

  // Production: serve the built React app from the same origin and port as Socket.IO.
  const staticDir = process.env.STATIC_DIR || DEFAULT_STATIC;
  if (fs.existsSync(path.join(staticDir, 'index.html'))) {
    app.use(
      express.static(staticDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    app.get(/^\/(?!api\/|socket\.io\/).*/, (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
