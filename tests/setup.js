import { jest } from '@jest/globals';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_testing_only_32_chars';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_testing_only_32c';
process.env.LOG_LEVEL = 'error';

// Suppress console during tests
jest.setTimeout(15000);
