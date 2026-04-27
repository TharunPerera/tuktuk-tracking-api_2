import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import * as Sentry from '@sentry/node';

import config from './config/index.js';
import { swaggerSpec } from './config/swagger.js';
import logger from './utils/logger.js';

import { requestId } from './middleware/audit.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import routes from './routes/index.js';
import systemRoutes from './routes/systemRoutes.js';

const app = express();

// ===== Sentry initialisation =====
if (config.sentry.dsn) {
  Sentry.init({
    dsn: config.sentry.dsn,
    environment: config.sentry.environment,
    tracesSampleRate: config.sentry.tracesSampleRate,
    integrations: [
      new Sentry.Integrations.Http({ tracing: true }),
      new Sentry.Integrations.Express({ app }),
    ],
  });

  app.use(Sentry.Handlers.requestHandler());
  app.use(Sentry.Handlers.tracingHandler());
}

// ===== Trust proxy (Railway / behind LB) =====
app.set('trust proxy', 1);

// ===== Security & performance =====
app.use(helmet({
  contentSecurityPolicy: false, // disabled for Swagger UI
}));
app.use(cors({
  origin: config.cors.origin === '*' ? true : config.cors.origin.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Device-Key', 'X-Device-Serial', 'X-Request-ID', 'If-None-Match'],
  exposedHeaders: ['X-Request-ID', 'ETag', 'Last-Modified', 'X-Total-Count'],
}));
app.use(compression());

// ===== Body parsing =====
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ===== Request ID + logging =====
app.use(requestId);
app.use(morgan('combined', { stream: logger.stream }));

// ===== Rate limiting (global) =====
app.use('/api/', apiLimiter);

// ===== Swagger documentation =====
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Tuk-Tuk Tracking API Docs',
    customCss: '.swagger-ui .topbar { display: none }',
  })
);
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ===== System routes (root, health) =====
app.use('/', systemRoutes);

// ===== API v1 =====
app.use('/api/v1', routes);

// ===== Sentry error handler (before our error handler) =====
if (config.sentry.dsn) {
  app.use(Sentry.Handlers.errorHandler());
}

// ===== 404 + error handler =====
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
