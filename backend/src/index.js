import http from 'node:http';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { createSocketServer } from './socket/index.js';
import { corsOrigin } from './middleware/security.js';
import { prisma, checkDatabase } from './db/prisma.js';
import { closeStaleRooms } from './models/roomModel.js';
import { logger } from './utils/logger.js';

async function main() {
  try {
    await checkDatabase();
    const cleaned = await closeStaleRooms();
    logger.info(`Database connected. Closed ${cleaned.rooms} stale rooms, ${cleaned.games} unfinished games.`);
  } catch (err) {
    // Keep serving: Neon may be waking up. Writes retry in the background.
    logger.error('Database check failed at startup:', err.message);
  }

  const server = http.createServer();
  const { io, manager } = createSocketServer(server, { corsOrigin });
  const app = createApp({ manager });
  server.on('request', app);
  // Keep idle connections alive longer than the proxy's timeout.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  server.listen(env.port, '0.0.0.0', () => {
    logger.info(`Alphabet Rush listening on port ${env.port} (${env.nodeEnv})`);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully...`);
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    server.close();
    await manager.shutdown();
    io.close();
    await prisma.$disconnect().catch(() => {});
    logger.info('Shutdown complete.');
    process.exit(0);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (err) => logger.error('Unhandled rejection', err));
}

main();
