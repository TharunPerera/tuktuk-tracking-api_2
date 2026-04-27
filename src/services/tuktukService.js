import { Op } from 'sequelize';
import {
  TukTuk,
  Province,
  District,
  Device,
  LocationPing,
} from '../models/index.js';
import {
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from '../utils/apiResponse.js';

class TukTukService {
  /**
   * Apply scope filter based on user's jurisdiction
   */
  applyScope(where, scope) {
    if (scope.unrestricted) return where;
    if (scope.districtId) where.districtId = scope.districtId;
    else if (scope.provinceId) where.provinceId = scope.provinceId;
    return where;
  }

  async list({ page, limit, sort, order, provinceId, districtId, status, search }, scope) {
    const offset = (page - 1) * limit;
    let where = {};

    if (provinceId) where.provinceId = provinceId;
    if (districtId) where.districtId = districtId;
    if (status) where.status = status;

    if (search) {
      where[Op.or] = [
        { registrationNumber: { [Op.like]: `%${search}%` } },
        { ownerName: { [Op.like]: `%${search}%` } },
        { ownerNic: { [Op.like]: `%${search}%` } },
      ];
    }

    where = this.applyScope(where, scope);

    const { count, rows } = await TukTuk.findAndCountAll({
      where,
      include: [
        { model: Province, as: 'province', attributes: ['id', 'code', 'name'] },
        { model: District, as: 'district', attributes: ['id', 'code', 'name'] },
        { model: Device, as: 'device', attributes: ['id', 'deviceSerial', 'isActive'] },
      ],
      offset,
      limit,
      order: [[sort, order.toUpperCase()]],
    });

    return { totalCount: count, items: rows };
  }

  async getById(id, scope) {
    const tuktuk = await TukTuk.findByPk(id, {
      include: [
        { model: Province, as: 'province' },
        { model: District, as: 'district' },
        { model: Device, as: 'device' },
      ],
    });

    if (!tuktuk) throw new NotFoundError('Tuk-tuk not found');
    this.checkScopeAccess(tuktuk, scope);
    return tuktuk;
  }

  checkScopeAccess(tuktuk, scope) {
    if (scope.unrestricted) return;
    if (scope.districtId && tuktuk.districtId !== scope.districtId) {
      throw new ForbiddenError('Tuk-tuk is outside your district jurisdiction');
    }
    if (
      !scope.districtId &&
      scope.provinceId &&
      tuktuk.provinceId !== scope.provinceId
    ) {
      throw new ForbiddenError('Tuk-tuk is outside your province jurisdiction');
    }
  }

  async create(data) {
    const existing = await TukTuk.findOne({
      where: {
        [Op.or]: [
          { registrationNumber: data.registrationNumber },
          { chassisNumber: data.chassisNumber },
        ],
      },
    });
    if (existing) {
      throw new ConflictError(
        'A tuk-tuk with the same registration or chassis number already exists'
      );
    }

    const district = await District.findByPk(data.districtId);
    if (!district) throw new NotFoundError('District not found');
    if (district.provinceId !== data.provinceId) {
      throw new ConflictError('District does not belong to the specified province');
    }

    return TukTuk.create(data);
  }

  async update(id, data, scope) {
    const tuktuk = await this.getById(id, scope);
    return tuktuk.update(data);
  }

  async delete(id, scope) {
    const tuktuk = await this.getById(id, scope);
    await tuktuk.destroy();
  }

  /**
   * Get latest location for each tuktuk in scope
   */
  async getLiveLocations({ provinceId, districtId, staleMinutes }, scope) {
    const where = {};
    if (provinceId) where.provinceId = provinceId;
    if (districtId) where.districtId = districtId;
    where.status = 'ACTIVE';

    const scopedWhere = this.applyScope(where, scope);

    const tuktuks = await TukTuk.findAll({
      where: scopedWhere,
      attributes: ['id', 'registrationNumber', 'ownerName', 'provinceId', 'districtId', 'status'],
    });

    const cutoff = new Date(Date.now() - staleMinutes * 60 * 1000);
    const results = [];

    for (const tt of tuktuks) {
      const latest = await LocationPing.findOne({
        where: { tukTukId: tt.id, recordedAt: { [Op.gte]: cutoff } },
        order: [['recordedAt', 'DESC']],
      });

      if (latest) {
        results.push({
          tuktuk: {
            id: tt.id,
            registrationNumber: tt.registrationNumber,
            ownerName: tt.ownerName,
            provinceId: tt.provinceId,
            districtId: tt.districtId,
            status: tt.status,
          },
          location: {
            latitude: parseFloat(latest.latitude),
            longitude: parseFloat(latest.longitude),
            speed: latest.speed,
            heading: latest.heading,
            recordedAt: latest.recordedAt,
            ageSeconds: Math.floor((Date.now() - latest.recordedAt.getTime()) / 1000),
          },
        });
      }
    }

    return results;
  }

  /**
   * Get historical movement log for a tuktuk
   */
  async getHistory(tukTukId, { from, to, page, limit }, scope) {
    await this.getById(tukTukId, scope);

    const offset = (page - 1) * limit;
    const where = {
      tukTukId,
      recordedAt: { [Op.between]: [from, to] },
    };

    const { count, rows } = await LocationPing.findAndCountAll({
      where,
      offset,
      limit,
      order: [['recordedAt', 'ASC']],
      attributes: [
        'id', 'latitude', 'longitude', 'altitude', 'speed', 'heading',
        'accuracy', 'recordedAt', 'receivedAt',
      ],
    });

    return { totalCount: count, items: rows };
  }
}

export default new TukTukService();
