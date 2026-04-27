import swaggerJSDoc from 'swagger-jsdoc';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Sri Lanka Tuk-Tuk Tracking API',
    version: '1.0.0',
    description:
      'Real-Time Three-Wheeler Tracking & Movement Logging System for Sri Lanka Police. ' +
      'A RESTful API providing live location tracking, historical movement logs, and ' +
      'province/district-wise operational visibility.',
    contact: {
      name: 'Sri Lanka Police - Web API Development Coursework',
      email: 'admin@police.lk',
    },
    license: {
      name: 'MIT',
    },
  },
  servers: [
    { url: 'http://localhost:3000', description: 'Local development' },
    { url: 'http://localhost:8080', description: 'Local API Gateway' },
    {
      url: 'https://your-app.up.railway.app',
      description: 'Production (Railway)',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      deviceAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-Device-Key',
      },
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: { type: 'object' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: { type: 'array', items: { type: 'object' } },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      TukTuk: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          registrationNumber: { type: 'string' },
          chassisNumber: { type: 'string' },
          ownerName: { type: 'string' },
          ownerNic: { type: 'string' },
          provinceId: { type: 'integer' },
          districtId: { type: 'integer' },
          status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'IMPOUNDED'] },
        },
      },
      LocationPing: {
        type: 'object',
        properties: {
          latitude: { type: 'number', format: 'double' },
          longitude: { type: 'number', format: 'double' },
          speed: { type: 'number' },
          heading: { type: 'number' },
          recordedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  tags: [
    { name: 'System', description: 'System health and metadata' },
    { name: 'Authentication', description: 'Auth endpoints' },
    { name: 'Master Data', description: 'Provinces, districts, stations' },
    { name: 'Tuk-Tuks', description: 'Three-wheeler management' },
    { name: 'Location Pings', description: 'Device-authenticated GPS pings' },
    { name: 'Devices', description: 'GPS device management' },
  ],
};

const options = {
  definition: swaggerDefinition,
  apis: ['./src/routes/*.js'],
};

export const swaggerSpec = swaggerJSDoc(options);
