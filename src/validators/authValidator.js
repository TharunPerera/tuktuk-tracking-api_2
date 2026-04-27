import Joi from 'joi';

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

export const registerUserSchema = Joi.object({
  badgeNumber: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(8)
    .pattern(/[A-Z]/, 'uppercase')
    .pattern(/[a-z]/, 'lowercase')
    .pattern(/[0-9]/, 'digit')
    .required()
    .messages({
      'string.pattern.name': 'Password must contain at least one {#name} character',
    }),
  fullName: Joi.string().min(2).max(150).required(),
  rank: Joi.string().max(50).optional(),
  role: Joi.string()
    .valid('HQ_ADMIN', 'PROVINCIAL_ADMIN', 'DISTRICT_ADMIN', 'STATION_OFFICER')
    .required(),
  provinceId: Joi.number().integer().positive().optional().allow(null),
  districtId: Joi.number().integer().positive().optional().allow(null),
  stationId: Joi.number().integer().positive().optional().allow(null),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string()
    .min(8)
    .pattern(/[A-Z]/)
    .pattern(/[a-z]/)
    .pattern(/[0-9]/)
    .required(),
});
