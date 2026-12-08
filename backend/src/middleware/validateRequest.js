import { validationResult } from 'express-validator';
import AppError from '../utils/AppError.js';

/**
 * Shared express-validator result checker that forwards a 400 AppError on failure.
 */
export default function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new AppError(errors[0].message, 400, errors));
  }
  return next();
}
