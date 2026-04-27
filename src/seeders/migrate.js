import { sequelize } from '../models/index.js';
import logger from '../utils/logger.js';

const migrate = async () => {
  try {
    logger.info('Running migrations (sync)...');
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    logger.info('✓ Schema synchronised');
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    logger.error('Migration failed:', error);
    process.exit(1);
  }
};

migrate();
