import { Province, District, PoliceStation } from '../models/index.js';
import { ApiResponse, asyncHandler, NotFoundError } from '../utils/apiResponse.js';

export const listProvinces = asyncHandler(async (req, res) => {
  const provinces = await Province.findAll({
    order: [['code', 'ASC']],
    include: [{ model: District, as: 'districts', attributes: ['id', 'code', 'name'] }],
  });
  return ApiResponse.success(res, provinces);
});

export const getProvince = asyncHandler(async (req, res) => {
  const province = await Province.findByPk(req.params.id, {
    include: [{ model: District, as: 'districts' }],
  });
  if (!province) throw new NotFoundError('Province not found');
  return ApiResponse.success(res, province);
});

export const listDistricts = asyncHandler(async (req, res) => {
  const where = {};
  if (req.query.provinceId) where.provinceId = req.query.provinceId;

  const districts = await District.findAll({
    where,
    order: [['code', 'ASC']],
    include: [{ model: Province, as: 'province', attributes: ['id', 'code', 'name'] }],
  });
  return ApiResponse.success(res, districts);
});

export const getDistrict = asyncHandler(async (req, res) => {
  const district = await District.findByPk(req.params.id, {
    include: [
      { model: Province, as: 'province' },
      { model: PoliceStation, as: 'stations' },
    ],
  });
  if (!district) throw new NotFoundError('District not found');
  return ApiResponse.success(res, district);
});

export const listStations = asyncHandler(async (req, res) => {
  const where = { isActive: true };
  if (req.query.districtId) where.districtId = req.query.districtId;

  const stations = await PoliceStation.findAll({
    where,
    order: [['name', 'ASC']],
    include: [
      {
        model: District,
        as: 'district',
        attributes: ['id', 'code', 'name'],
        include: [{ model: Province, as: 'province', attributes: ['id', 'code', 'name'] }],
      },
    ],
  });
  return ApiResponse.success(res, stations);
});

export const getStation = asyncHandler(async (req, res) => {
  const station = await PoliceStation.findByPk(req.params.id, {
    include: [
      {
        model: District,
        as: 'district',
        include: [{ model: Province, as: 'province' }],
      },
    ],
  });
  if (!station) throw new NotFoundError('Police station not found');
  return ApiResponse.success(res, station);
});
