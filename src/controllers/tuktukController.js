import crypto from 'crypto';
import tuktukService from '../services/tuktukService.js';
import {
  ApiResponse,
  asyncHandler,
  buildPagination,
  buildHateoasLinks,
} from '../utils/apiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const result = await tuktukService.list(req.query, req.scope);
  const pagination = buildPagination(
    result.totalCount,
    req.query.page,
    req.query.limit
  );

  // ETag for conditional GET
  const etag = `"${crypto.createHash('md5').update(JSON.stringify(result)).digest('hex')}"`;
  res.setHeader('ETag', etag);
  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  return ApiResponse.paginated(res, result.items, pagination);
});

export const getById = asyncHandler(async (req, res) => {
  const tuktuk = await tuktukService.getById(req.params.id, req.scope);

  const etag = `"${crypto.createHash('md5').update(tuktuk.updatedAt.toISOString()).digest('hex')}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Last-Modified', tuktuk.updatedAt.toUTCString());

  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  const data = tuktuk.toJSON();
  data._links = buildHateoasLinks(req, tuktuk.id, 'tuktuks');
  data._links.history = `${req.protocol}://${req.get('host')}/api/v1/tuktuks/${tuktuk.id}/history`;
  data._links.live = `${req.protocol}://${req.get('host')}/api/v1/tuktuks/${tuktuk.id}/live`;

  return ApiResponse.success(res, data);
});

export const create = asyncHandler(async (req, res) => {
  const tuktuk = await tuktukService.create(req.body);
  res.setHeader(
    'Location',
    `${req.protocol}://${req.get('host')}/api/v1/tuktuks/${tuktuk.id}`
  );
  return ApiResponse.created(res, tuktuk);
});

export const update = asyncHandler(async (req, res) => {
  const tuktuk = await tuktukService.update(req.params.id, req.body, req.scope);
  return ApiResponse.success(res, tuktuk, 'Tuk-tuk updated');
});

export const remove = asyncHandler(async (req, res) => {
  await tuktukService.delete(req.params.id, req.scope);
  return ApiResponse.noContent(res);
});

export const liveLocations = asyncHandler(async (req, res) => {
  const results = await tuktukService.getLiveLocations(req.query, req.scope);
  return ApiResponse.success(res, results, 'Live locations fetched', 200, {
    count: results.length,
  });
});

export const history = asyncHandler(async (req, res) => {
  const result = await tuktukService.getHistory(
    req.params.id,
    req.query,
    req.scope
  );
  const pagination = buildPagination(
    result.totalCount,
    req.query.page,
    req.query.limit
  );
  return ApiResponse.paginated(res, result.items, pagination);
});

export const liveSingle = asyncHandler(async (req, res) => {
  const tuktuk = await tuktukService.getById(req.params.id, req.scope);
  const result = await tuktukService.getLiveLocations(
    { staleMinutes: 60 },
    req.scope
  );
  const live = result.find((r) => r.tuktuk.id === tuktuk.id);
  return ApiResponse.success(res, live || { tuktuk: { id: tuktuk.id }, location: null });
});
