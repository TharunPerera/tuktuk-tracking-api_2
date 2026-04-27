import authService from '../services/authService.js';
import { ApiResponse, asyncHandler } from '../utils/apiResponse.js';
import { User } from '../models/index.js';
import logger from '../utils/logger.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const meta = {
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  };

  const result = await authService.login(email, password, meta);
  logger.info('User logged in', { userId: result.user.id, email });

  return ApiResponse.success(res, result, 'Login successful');
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const result = await authService.refresh(refreshToken);
  return ApiResponse.success(res, result, 'Token refreshed');
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await authService.logout(refreshToken);
  }
  return ApiResponse.success(res, null, 'Logged out successfully');
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user.id);
  return ApiResponse.success(res, null, 'Logged out from all devices');
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id);
  return ApiResponse.success(res, user);
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user.id, currentPassword, newPassword);
  return ApiResponse.success(res, null, 'Password changed successfully');
});

export const register = asyncHandler(async (req, res) => {
  const user = await User.create(req.body);
  logger.info('New user registered', { userId: user.id, role: user.role });
  return ApiResponse.created(res, user, 'User registered successfully');
});
