/**
 * Standard API Response Helper
 * Provides consistent response structure across all endpoints
 */

export class ApiResponse {
  static success(res, data = null, message = 'Success', statusCode = 200, meta = {}) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      ...meta,
      timestamp: new Date().toISOString(),
    });
  }

  static created(res, data, message = 'Resource created successfully', meta = {}) {
    return ApiResponse.success(res, data, message, 201, meta);
  }

  static noContent(res) {
    return res.status(204).send();
  }

  static paginated(res, data, pagination, message = 'Success') {
    return res.status(200).json({
      success: true,
      message,
      data,
      pagination,
      timestamp: new Date().toISOString(),
    });
  }

  static error(res, message = 'An error occurred', statusCode = 500, errors = null) {
    const response = {
      success: false,
      message,
      timestamp: new Date().toISOString(),
    };
    if (errors) {
      response.errors = errors;
    }
    return res.status(statusCode).json(response);
  }
}

/**
 * Custom Error Classes
 */
export class ApiError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends ApiError {
  constructor(message = 'Bad Request', errors = null) {
    super(message, 400, errors);
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Unauthorized') {
    super(message, 401);
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Forbidden') {
    super(message, 403);
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

export class ConflictError extends ApiError {
  constructor(message = 'Conflict') {
    super(message, 409);
  }
}

export class TooManyRequestsError extends ApiError {
  constructor(message = 'Too many requests') {
    super(message, 429);
  }
}

/**
 * Async handler wrapper - catches errors automatically
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Build pagination metadata
 */
export const buildPagination = (totalCount, page, limit) => {
  const totalPages = Math.ceil(totalCount / limit);
  return {
    totalCount,
    totalPages,
    currentPage: page,
    pageSize: limit,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};

/**
 * Build HATEOAS links (Richardson Maturity Level 3)
 */
export const buildHateoasLinks = (req, resourceId, resourceName) => {
  const baseUrl = `${req.protocol}://${req.get('host')}/api/v1/${resourceName}`;
  return {
    self: `${baseUrl}/${resourceId}`,
    collection: baseUrl,
    update: { href: `${baseUrl}/${resourceId}`, method: 'PUT' },
    delete: { href: `${baseUrl}/${resourceId}`, method: 'DELETE' },
  };
};
