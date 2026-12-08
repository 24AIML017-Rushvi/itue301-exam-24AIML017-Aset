import crypto from 'node:crypto';
import { emitParcelBooked } from '../events/parcelEvents.js';
import Parcel, { PARCEL_STATUSES } from '../models/Parcel.js';
import AppError from '../utils/AppError.js';

function calculateParcelCharge(weightKg, serviceType) {
  const base = 50 + 20 * Number(weightKg);
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round(base * multiplier);
}

function generateTrackingId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `SP-${year}-${suffix}`;
}

/**
 * POST /api/v1/parcels
 */
export async function createParcel(req, res, next) {
  try {
    const { originHub, destinationCity, weightKg, serviceType } = req.body;
    const numericWeight = Number(parseFloat(weightKg).toFixed(2));
    const normalizedService = serviceType.trim().toLowerCase();
    const charge = calculateParcelCharge(numericWeight, normalizedService);

    let newParcel = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        newParcel = await Parcel.create({
          trackingId: generateTrackingId(),
          customerId: req.user.id,
          customerEmail: req.user.email,
          originHub: originHub.trim(),
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType: normalizedService,
          status: 'booked',
          charge,
        });
        break;
      } catch (err) {
        if (err.code === 11000 && err.keyPattern?.trackingId && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    emitParcelBooked(newParcel);

    return res.status(201).json({
      message: 'Parcel booked successfully.',
      parcel: newParcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/my
 */
export async function getMyParcels(req, res, next) {
  try {
    const { status } = req.query;
    const filter = { customerId: req.user.id };

    if (status && status !== 'all') {
      const normalizedStatus = String(status).trim().toLowerCase();
      if (!PARCEL_STATUSES.includes(normalizedStatus)) {
        return next(
          new AppError(
            `Invalid status filter '${status}'. Allowed: ${PARCEL_STATUSES.join(', ')}.`,
            400
          )
        );
      }
      filter.status = normalizedStatus;
    }

    const parcels = await Parcel.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      count: parcels.length,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:trackingId/cancel
 */
export async function cancelParcel(req, res, next) {
  try {
    const trackingId = req.params.trackingId.trim().toUpperCase();
    const parcel = await Parcel.findOne({ trackingId });

    if (!parcel) {
      return next(new AppError(`Parcel '${req.params.trackingId}' not found.`, 404));
    }

    if (req.user.role !== 'agent' && parcel.customerId.toString() !== req.user.id) {
      return next(new AppError('You do not have permission to cancel this parcel.', 403));
    }

    if (parcel.status !== 'booked') {
      return next(
        new AppError(
          `Cannot cancel parcel with status '${parcel.status}'. Only 'booked' parcels can be cancelled.`,
          409
        )
      );
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      message: 'Parcel cancelled successfully.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:trackingId/status
 */
export async function updateParcelStatus(req, res, next) {
  try {
    const trackingId = req.params.trackingId.trim().toUpperCase();
    const nextStatus = req.body.status.trim().toLowerCase();

    const parcel = await Parcel.findOne({ trackingId });
    if (!parcel) {
      return next(new AppError(`Parcel '${req.params.trackingId}' not found.`, 404));
    }

    if (parcel.status === 'cancelled' && nextStatus !== 'cancelled') {
      return next(new AppError('Cannot update status of a cancelled parcel.', 409));
    }

    parcel.status = nextStatus;
    await parcel.save();

    return res.status(200).json({
      message: 'Parcel status updated successfully.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}
