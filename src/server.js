import app from './app.js';
import config from './config/index.js';
import { connectDB, closeDB } from './config/database.js';
import logger from './utils/logger.js';
import './models/index.js'; // Load model associations

const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(config.port, () => {
      logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      logger.info('🚀 Tuk-Tuk Tracking API');
      logger.info(`   Environment : ${config.env}`);
      logger.info(`   Port        : ${config.port}`);
      logger.info(`   API base    : http://localhost:${config.port}/api/v1`);
      logger.info(`   Docs        : http://localhost:${config.port}/api-docs`);
      logger.info(`   Health      : http://localhost:${config.port}/health`);
      logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await closeDB();
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Force shutdown after 10s');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled rejection:', reason);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
