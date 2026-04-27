import { BadRequestError } from '../utils/apiResponse.js';

/**
 * Joi validation middleware factory
 * Validates request body, query, or params against a Joi schema
 */
export const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const data = req[source];
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      return next(new BadRequestError('Validation failed', errors));
    }

    // Replace with sanitised values
    req[source] = value;
    next();
  };
};
