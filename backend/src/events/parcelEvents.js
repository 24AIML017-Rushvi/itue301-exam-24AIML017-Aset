import { EventEmitter } from 'node:events';

export const PARCEL_BOOKED_EVENT = 'parcel-booked';
export const PARCEL_BOOKED_NOTIFY_DONE_EVENT = 'parcel-booked:done';

const parcelEventEmitter = new EventEmitter();

/**
 * Process parcel booking notification asynchronously without blocking the HTTP response.
 */
parcelEventEmitter.on(PARCEL_BOOKED_EVENT, (parcelPayload) => {
  setTimeout(async () => {
    try {
      // Simulate asynchronous notification dispatch (e.g., email/SMS queue)
      await Promise.resolve();
      console.log(
        `NOTIFY done | trackingId=${parcelPayload.trackingId} | customer=${parcelPayload.customerEmail} | destination=${parcelPayload.destinationCity}`
      );
      parcelEventEmitter.emit(PARCEL_BOOKED_NOTIFY_DONE_EVENT, parcelPayload);
    } catch (err) {
      console.error('NOTIFY failed:', err.message);
    }
  }, 15);
});

export function emitParcelBooked(parcel) {
  const payload = typeof parcel?.toJSON === 'function' ? parcel.toJSON() : { ...parcel };
  parcelEventEmitter.emit(PARCEL_BOOKED_EVENT, payload);
}

export default parcelEventEmitter;
