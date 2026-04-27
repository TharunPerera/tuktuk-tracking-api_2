import { describe, it, expect } from '@jest/globals';
import {
  loginSchema,
  registerUserSchema,
} from '../../src/validators/authValidator.js';
import {
  createTukTukSchema,
  locationPingSchema,
} from '../../src/validators/tuktukValidator.js';

describe('Auth validators', () => {
  describe('loginSchema', () => {
    it('accepts valid credentials', () => {
      const { error } = loginSchema.validate({
        email: 'admin@police.lk',
        password: 'Admin@123',
      });
      expect(error).toBeUndefined();
    });

    it('rejects invalid email', () => {
      const { error } = loginSchema.validate({
        email: 'not-an-email',
        password: 'Admin@123',
      });
      expect(error).toBeDefined();
    });

    it('rejects short password', () => {
      const { error } = loginSchema.validate({
        email: 'admin@police.lk',
        password: 'abc',
      });
      expect(error).toBeDefined();
    });
  });

  describe('registerUserSchema', () => {
    it('requires uppercase, lowercase, and digit in password', () => {
      const { error } = registerUserSchema.validate({
        badgeNumber: 'P-001',
        email: 'p1@police.lk',
        password: 'lowercase',
        fullName: 'Test',
        role: 'STATION_OFFICER',
      });
      expect(error).toBeDefined();
    });

    it('accepts strong password', () => {
      const { error } = registerUserSchema.validate({
        badgeNumber: 'P-001',
        email: 'p1@police.lk',
        password: 'StrongPass123',
        fullName: 'Test Officer',
        role: 'STATION_OFFICER',
      });
      expect(error).toBeUndefined();
    });
  });
});

describe('TukTuk validators', () => {
  it('createTukTukSchema rejects missing required fields', () => {
    const { error } = createTukTukSchema.validate({});
    expect(error).toBeDefined();
  });

  it('createTukTukSchema accepts valid payload', () => {
    const { error } = createTukTukSchema.validate({
      registrationNumber: 'WP CAB-1234',
      chassisNumber: 'CHX1234567',
      ownerName: 'Kasun Perera',
      ownerNic: '199012345678V',
      provinceId: 1,
      districtId: 1,
    });
    expect(error).toBeUndefined();
  });

  it('locationPingSchema validates lat/lng range', () => {
    const valid = locationPingSchema.validate({
      latitude: 6.9271,
      longitude: 79.8612,
      recordedAt: new Date().toISOString(),
    });
    expect(valid.error).toBeUndefined();

    const invalid = locationPingSchema.validate({
      latitude: 100,
      longitude: 200,
      recordedAt: new Date().toISOString(),
    });
    expect(invalid.error).toBeDefined();
  });
});
