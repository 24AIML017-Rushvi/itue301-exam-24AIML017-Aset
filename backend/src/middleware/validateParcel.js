import { body, validationResult } from 'express-validator';
import AppError from '../utils/AppError.js';

/**
 * Validation rules and error check for parcel booking requests (POST /api/v1/parcels).
 */
const validateParcel = [
  body('originHub')
    .trim()
    .notEmpty()
    .withMessage('originHub is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('originHub must be between 2 and 100 characters.'),
  body('destinationCity')
    .trim()
    .notEmpty()
    .withMessage('destinationCity is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('destinationCity must be between 2 and 100 characters.'),
  body('weightKg')
    .notEmpty()
    .withMessage('weightKg is required.')
    .isFloat({ gt: 0, max: 100 })
    .withMessage('weightKg must be a number greater than 0 and at most 100.'),
  body('serviceType')
    .trim()
    .toLowerCase()
    .isIn(['standard', 'express'])
    .withMessage('serviceType must be either "standard" or "express".'),
  (req, _res, next) => {
    const result = validationResult(req);
    if (!result.isEmpty()) {
      const errors = result.array().map((err) => ({
        field: err.path,
        message: err.msg,
      }));
      return next(new AppError(errors[0].message, 400, errors));
    }
    return next();
  },
];

export default validateParcel;
