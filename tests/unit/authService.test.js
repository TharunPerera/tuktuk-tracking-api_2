import { describe, it, expect } from '@jest/globals';
import jwt from 'jsonwebtoken';
import authService from '../../src/services/authService.js';

describe('AuthService - token utilities', () => {
  it('should generate a valid JWT access token', () => {
    const user = {
      id: 1,
      email: 'test@police.lk',
      role: 'HQ_ADMIN',
      provinceId: null,
      districtId: null,
      stationId: null,
    };
    const token = authService.generateAccessToken(user);
    expect(typeof token).toBe('string');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.userId).toBe(1);
    expect(decoded.role).toBe('HQ_ADMIN');
  });

  it('should generate a unique refresh token', () => {
    const t1 = authService.generateRefreshToken();
    const t2 = authService.generateRefreshToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThan(40);
  });

  it('should produce a deterministic SHA-256 hash', () => {
    const token = 'sample-refresh-token';
    expect(authService.hashToken(token)).toBe(authService.hashToken(token));
    expect(authService.hashToken(token).length).toBe(64);
  });
});
