import { Router } from 'express';
import { body } from 'express-validator';
import { getHubs, updateHub } from '../controllers/hubController.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

router.get('/', getHubs);

router.patch(
  '/:id',
  authGuard,
  authorize('agent'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Hub name must be between 2 and 100 characters.'),
    body('city')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('City must be between 2 and 80 characters.'),
    body('capacity')
      .optional()
      .isInt({ min: 1, max: 100000 })
      .withMessage('Capacity must be a positive integer.'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean.'),
    validateRequest,
  ],
  updateHub
);

export default router;
