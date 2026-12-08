import { Router } from 'express';
import { body } from 'express-validator';
import {
  cancelParcel,
  createParcel,
  getMyParcels,
  updateParcelStatus,
} from '../controllers/parcelController.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';
import validateParcel from '../middleware/validateParcel.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

router.post('/', authGuard, authorize('customer', 'agent'), validateParcel, createParcel);

router.get('/my', authGuard, authorize('customer', 'agent'), getMyParcels);

router.patch('/:trackingId/cancel', authGuard, authorize('customer', 'agent'), cancelParcel);

router.patch(
  '/:trackingId/status',
  authGuard,
  authorize('agent'),
  [
    body('status')
      .trim()
      .toLowerCase()
      .isIn(['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'])
      .withMessage(
        'status must be one of: booked, in-transit, out-for-delivery, delivered, cancelled.'
      ),
    validateRequest,
  ],
  updateParcelStatus
);

export default router;
