import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import {
  startIntelligenceScheduler,
  stopIntelligenceScheduler
} from './services/intelligence/intelligenceSyncService.js';

async function start() {
  await connectDatabase();
  const app = createApp();

  const server = app.listen(env.port, '0.0.0.0', () => {
    logger.info(`VH. API server listening on port ${env.port} (${env.nodeEnv})`);
    startIntelligenceScheduler();
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}. Closing server gracefully...`);
    stopIntelligenceScheduler();
    server.close(async () => {
      await disconnectDatabase();
      logger.info('Shutdown complete.');
      process.exit(0);
    });
    setTimeout(() => {
      logger.error('Forceful shutdown after timeout');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  logger.error('Failed to start VH. API server', { error: err.message, stack: err.stack });
  process.exit(1);
});
