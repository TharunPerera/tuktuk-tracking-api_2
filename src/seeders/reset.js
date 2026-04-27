import { sequelize } from '../models/index.js';
import logger from '../utils/logger.js';

const reset = async () => {
  try {
    logger.info('Dropping all tables...');
    await sequelize.drop();
    logger.info('✓ All tables dropped');
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    logger.error('Reset failed:', error);
    process.exit(1);
  }
};

reset();
