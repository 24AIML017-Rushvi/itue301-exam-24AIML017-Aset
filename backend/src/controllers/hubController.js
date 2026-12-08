import mongoose from 'mongoose';
import {
  getCachedHubs,
  invalidateHubsCache,
  setCachedHubs,
} from '../config/cache.js';
import Hub from '../models/Hub.js';
import AppError from '../utils/AppError.js';

/**
 * GET /api/v1/hubs
 */
export async function getHubs(_req, res, next) {
  try {
    const cachedPayload = getCachedHubs();
    if (cachedPayload !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json(cachedPayload);
    }

    const hubs = await Hub.find().sort({ code: 1 });
    const serializedHubs = hubs.map((hub) => hub.toJSON());
    const payload = {
      count: serializedHubs.length,
      hubs: serializedHubs,
    };

    setCachedHubs(payload);
    res.set('X-Cache', 'MISS');
    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/hubs/:id
 */
export async function updateHub(req, res, next) {
  try {
    const { id } = req.params;
    const hub = mongoose.isValidObjectId(id)
      ? await Hub.findById(id)
      : await Hub.findOne({ code: id.trim().toUpperCase() });

    if (!hub) {
      return next(new AppError(`Hub '${id}' not found.`, 404));
    }

    const { name, city, capacity, isActive } = req.body;
    const hasUpdates =
      name !== undefined || city !== undefined || capacity !== undefined || isActive !== undefined;

    if (!hasUpdates) {
      return next(
        new AppError(
          'Provide at least one field to update (name, city, capacity, or isActive).',
          400
        )
      );
    }

    if (name !== undefined) hub.name = name.trim();
    if (city !== undefined) hub.city = city.trim();
    if (capacity !== undefined) hub.capacity = Number(capacity);
    if (isActive !== undefined) hub.isActive = Boolean(isActive);

    await hub.save();
    invalidateHubsCache();

    return res.status(200).json({
      message: 'Hub updated successfully.',
      hub,
    });
  } catch (err) {
    return next(err);
  }
}
