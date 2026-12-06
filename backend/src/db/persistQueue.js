import { logger } from '../utils/logger.js';

/**
 * Game state lives in memory (single Koyeb instance) and is written to Postgres in the
 * background, in order, per room. A slow or briefly unavailable database never blocks
 * a round timer.
 */
export class PersistQueue {
  constructor(label) {
    this.label = label;
    this.tail = Promise.resolve();
    this.failures = 0;
  }

  push(description, fn) {
    this.tail = this.tail.then(async () => {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          await fn();
          return;
        } catch (err) {
          if (attempt === 3) {
            this.failures += 1;
            logger.error(`[db:${this.label}] ${description} failed:`, err.message);
            return;
          }
          await new Promise((r) => setTimeout(r, 300 * attempt));
        }
      }
    });
    return this.tail;
  }

  drain() {
    return this.tail;
  }
}
