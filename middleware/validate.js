import { validationResult } from 'express-validator';
import { ApiError } from '../utils/apiResponse.js';

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new ApiError(400, 'Request validation failed', errors.array().map((error) => ({
      field: error.path || error.param,
      message: error.msg
    }))));
  }
  next();
}
