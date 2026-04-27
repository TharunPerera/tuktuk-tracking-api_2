import Joi from 'joi';

export const createTukTukSchema = Joi.object({
  registrationNumber: Joi.string().max(20).required(),
  chassisNumber: Joi.string().max(50).required(),
  engineNumber: Joi.string().max(50).optional().allow(null, ''),
  make: Joi.string().max(50).optional().allow(null, ''),
  model: Joi.string().max(50).optional().allow(null, ''),
  manufactureYear: Joi.number().integer().min(1980).max(new Date().getFullYear()).optional(),
  color: Joi.string().max(30).optional().allow(null, ''),
  ownerName: Joi.string().max(150).required(),
  ownerNic: Joi.string().max(20).required(),
  ownerPhone: Joi.string().max(20).optional().allow(null, ''),
  driverName: Joi.string().max(150).optional().allow(null, ''),
  driverLicense: Joi.string().max(30).optional().allow(null, ''),
  provinceId: Joi.number().integer().positive().required(),
  districtId: Joi.number().integer().positive().required(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE', 'SUSPENDED', 'IMPOUNDED').optional(),
});

export const updateTukTukSchema = createTukTukSchema.fork(
  Object.keys(createTukTukSchema.describe().keys),
  (s) => s.optional()
);

export const listTukTukQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().valid('createdAt', 'registrationNumber', 'ownerName').default('createdAt'),
  order: Joi.string().valid('asc', 'desc', 'ASC', 'DESC').default('DESC'),
  provinceId: Joi.number().integer().positive().optional(),
  districtId: Joi.number().integer().positive().optional(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE', 'SUSPENDED', 'IMPOUNDED').optional(),
  search: Joi.string().max(100).optional(),
});

export const locationPingSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  altitude: Joi.number().optional().allow(null),
  speed: Joi.number().min(0).max(300).optional().allow(null),
  heading: Joi.number().min(0).max(360).optional().allow(null),
  accuracy: Joi.number().min(0).optional().allow(null),
  recordedAt: Joi.date().iso().required(),
});

export const batchPingSchema = Joi.object({
  pings: Joi.array().items(locationPingSchema).min(1).max(100).required(),
});

export const historyQuerySchema = Joi.object({
  from: Joi.date().iso().required(),
  to: Joi.date().iso().min(Joi.ref('from')).required(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(1000).default(100),
});

export const liveQuerySchema = Joi.object({
  provinceId: Joi.number().integer().positive().optional(),
  districtId: Joi.number().integer().positive().optional(),
  staleMinutes: Joi.number().integer().min(1).max(1440).default(15),
});

export const createDeviceSchema = Joi.object({
  deviceSerial: Joi.string().max(50).required(),
  imei: Joi.string().max(20).optional().allow(null, ''),
  manufacturer: Joi.string().max(50).optional().allow(null, ''),
  tukTukId: Joi.number().integer().positive().required(),
});
