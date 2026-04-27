import locationService from '../services/locationService.js';
import { ApiResponse, asyncHandler } from '../utils/apiResponse.js';

export const recordPing = asyncHandler(async (req, res) => {
  const ping = await locationService.recordPing(req.device, req.tuktuk, req.body);
  return ApiResponse.created(res, {
    id: ping.id,
    recordedAt: ping.recordedAt,
    receivedAt: ping.receivedAt,
  }, 'Ping recorded');
});

export const recordBatch = asyncHandler(async (req, res) => {
  const pings = await locationService.recordBatch(
    req.device,
    req.tuktuk,
    req.body.pings
  );
  return ApiResponse.created(res, {
    count: pings.length,
    firstId: pings[0]?.id,
    lastId: pings[pings.length - 1]?.id,
  }, 'Batch recorded');
});
