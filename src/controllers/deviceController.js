import deviceService from '../services/deviceService.js';
import { ApiResponse, asyncHandler } from '../utils/apiResponse.js';

export const register = asyncHandler(async (req, res) => {
  const { device, apiKey } = await deviceService.register(req.body);
  return ApiResponse.created(res, {
    device,
    apiKey,
    warning: 'This API key will not be shown again. Store it securely.',
  }, 'Device registered');
});

export const list = asyncHandler(async (req, res) => {
  const result = await deviceService.list(req.query);
  return ApiResponse.success(res, result.items, 'Devices fetched', 200, {
    totalCount: result.totalCount,
  });
});

export const regenerateKey = asyncHandler(async (req, res) => {
  const { device, apiKey } = await deviceService.regenerateApiKey(req.params.id);
  return ApiResponse.success(res, {
    device,
    apiKey,
    warning: 'This API key will not be shown again. Store it securely.',
  }, 'API key regenerated');
});

export const deactivate = asyncHandler(async (req, res) => {
  const device = await deviceService.deactivate(req.params.id);
  return ApiResponse.success(res, device, 'Device deactivated');
});
