import dotenv from 'dotenv';

dotenv.config();

export default {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  gatewayPort: parseInt(process.env.GATEWAY_PORT || '8080', 10),
  apiVersion: process.env.API_VERSION || 'v1',

  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret_change_me',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'default_refresh_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  device: {
    apiKeySalt: process.env.DEVICE_API_KEY_SALT || 'default_device_salt',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    deviceMax: parseInt(process.env.DEVICE_RATE_LIMIT_MAX || '600', 10),
  },

  redis: {
    url: process.env.REDIS_URL || '',
  },

  sentry: {
    dsn: process.env.SENTRY_DSN || '',
    environment: process.env.SENTRY_ENVIRONMENT || 'development',
    tracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || '0.1'),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
    dir: process.env.LOG_DIR || 'logs',
  },

  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  },

  defaultAdmin: {
    email: process.env.DEFAULT_ADMIN_EMAIL || 'admin@police.lk',
    password: process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@123456',
  },
};
