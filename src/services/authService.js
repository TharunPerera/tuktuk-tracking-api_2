import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Op } from 'sequelize';
import config from '../config/index.js';
import { User, RefreshToken } from '../models/index.js';
import {
  UnauthorizedError,
  BadRequestError,
  NotFoundError,
} from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30 * 60 * 1000; // 30 minutes

class AuthService {
  generateAccessToken(user) {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        provinceId: user.provinceId,
        districtId: user.districtId,
        stationId: user.stationId,
      },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn, issuer: 'tuktuk-api' }
    );
  }

  generateRefreshToken() {
    return crypto.randomBytes(40).toString('hex');
  }

  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  async login(email, password, meta = {}) {
    const user = await User.scope('withPassword').findOne({ where: { email } });

    if (!user) {
      logger.warn('Login attempt with unknown email', { email });
      throw new UnauthorizedError('Invalid credentials');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedError(
        `Account is locked until ${user.lockedUntil.toISOString()}`
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
        logger.warn('Account locked due to failed attempts', { userId: user.id });
      }
      await user.save();
      throw new UnauthorizedError('Invalid credentials');
    }

    // Reset failed attempts
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken();

    await RefreshToken.create({
      userId: user.id,
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: config.jwt.expiresIn,
      user: user.toJSON(),
    };
  }

  async refresh(refreshTokenString) {
    const tokenHash = this.hashToken(refreshTokenString);

    const tokenRecord = await RefreshToken.findOne({
      where: {
        tokenHash,
        isRevoked: false,
        expiresAt: { [Op.gt]: new Date() },
      },
      include: [{ model: User, as: 'user' }],
    });

    if (!tokenRecord || !tokenRecord.user) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    if (!tokenRecord.user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    // Rotate refresh token
    tokenRecord.isRevoked = true;
    await tokenRecord.save();

    const newAccessToken = this.generateAccessToken(tokenRecord.user);
    const newRefreshToken = this.generateRefreshToken();

    await RefreshToken.create({
      userId: tokenRecord.userId,
      tokenHash: this.hashToken(newRefreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress: tokenRecord.ipAddress,
      userAgent: tokenRecord.userAgent,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      tokenType: 'Bearer',
      expiresIn: config.jwt.expiresIn,
    };
  }

  async logout(refreshTokenString) {
    const tokenHash = this.hashToken(refreshTokenString);
    await RefreshToken.update(
      { isRevoked: true },
      { where: { tokenHash } }
    );
  }

  async logoutAll(userId) {
    await RefreshToken.update(
      { isRevoked: true },
      { where: { userId, isRevoked: false } }
    );
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.scope('withPassword').findByPk(userId);
    if (!user) throw new NotFoundError('User not found');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) throw new BadRequestError('Current password is incorrect');

    user.password = newPassword;
    await user.save();

    // Revoke all refresh tokens
    await this.logoutAll(userId);
  }
}

export default new AuthService();
