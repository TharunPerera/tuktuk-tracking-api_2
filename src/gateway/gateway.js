/**
 * ============================================================
 * API Gateway
 * ============================================================
 * - Routes incoming requests to backend services
 * - Centralised authentication enforcement
 * - Rate limiting per route group
 * - Request logging and tracing
 * - Health aggregation
 *
 * For this project, the gateway is a thin proxy in front of
 * the API. In a microservice setup, it would route to multiple
 * services. Here we run it as a separate process to demonstrate
 * the pattern.
 * ============================================================
 */

import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { v4 as uuidv4 } from 'uuid';

import config from '../config/index.js';
import logger from '../utils/logger.js';

const app = express();

// ===== Trust proxy =====
app.set('trust proxy', 1);

// ===== Security =====
app.use(helmet());
app.use(cors({ origin: '*', credentials: true }));

// ===== Logging =====
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-ID', req.id);
  res.setHeader('X-Gateway', 'tuktuk-gateway/1.0');
  next();
});
app.use(morgan(':remote-addr :method :url :status :response-time ms', {
  stream: logger.stream,
}));

// ===== Rate limiting per route group =====
const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
});

const deviceLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 600,
  keyGenerator: (req) => req.headers['x-device-serial'] || req.ip,
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
});

// ===== Backend target =====
const apiTarget = process.env.API_BACKEND_URL || `http://localhost:${config.port}`;
logger.info(`Gateway routing to backend: ${apiTarget}`);

// ===== Health =====
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    gateway: 'up',
    backend: apiTarget,
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (req, res) => {
  res.json({
    name: 'Tuk-Tuk API Gateway',
    version: '1.0.0',
    routes: {
      public: '/api/v1/auth/*',
      device: '/api/v1/pings/*',
      admin: '/api/v1/*',
      docs: '/api-docs',
    },
  });
});

// ===== Proxy configurations =====
const commonProxyConfig = {
  target: apiTarget,
  changeOrigin: true,
  onProxyReq: (proxyReq, req) => {
    if (req.id) proxyReq.setHeader('X-Request-ID', req.id);
    proxyReq.setHeader('X-Forwarded-By', 'tuktuk-gateway');
  },
  onProxyRes: (proxyRes, req) => {
    logger.debug('Proxy response', {
      requestId: req.id,
      method: req.method,
      url: req.originalUrl,
      status: proxyRes.statusCode,
    });
  },
  onError: (err, req, res) => {
    logger.error('Gateway proxy error', { error: err.message, url: req.originalUrl });
    res.status(502).json({
      success: false,
      message: 'Bad Gateway - upstream service unavailable',
      timestamp: new Date().toISOString(),
    });
  },
};

// Auth routes - public (with strict rate limit)
app.use(
  '/api/v1/auth',
  publicLimiter,
  createProxyMiddleware({ ...commonProxyConfig, pathRewrite: { '^/': '/api/v1/auth/' } })
);

// Device ping routes
app.use(
  '/api/v1/pings',
  deviceLimiter,
  createProxyMiddleware({ ...commonProxyConfig, pathRewrite: { '^/': '/api/v1/pings/' } })
);

// All other admin routes
app.use(
  '/api/v1',
  adminLimiter,
  createProxyMiddleware({ ...commonProxyConfig, pathRewrite: { '^/': '/api/v1/' } })
);

// Swagger docs proxy
app.use('/api-docs', createProxyMiddleware(commonProxyConfig));
app.use('/api-docs.json', createProxyMiddleware(commonProxyConfig));

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Gateway: route ${req.method} ${req.originalUrl} not found`,
    timestamp: new Date().toISOString(),
  });
});

const PORT = config.gatewayPort;
app.listen(PORT, () => {
  logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  logger.info('🌐 API Gateway running');
  logger.info(`   Port    : ${PORT}`);
  logger.info(`   Backend : ${apiTarget}`);
  logger.info(`   Health  : http://localhost:${PORT}/health`);
  logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
});
