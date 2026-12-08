const STATUS_COLOR_MAP = {
  booked: {
    label: 'Booked',
    color: 'blue',
    className: 'badge-blue',
  },
  'in-transit': {
    label: 'In Transit',
    color: 'orange',
    className: 'badge-orange',
  },
  'out-for-delivery': {
    label: 'Out for Delivery',
    color: 'purple',
    className: 'badge-purple',
  },
  delivered: {
    label: 'Delivered',
    color: 'green',
    className: 'badge-green',
  },
  cancelled: {
    label: 'Cancelled',
    color: 'grey',
    className: 'badge-grey',
  },
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : '';
  const statusMeta = STATUS_COLOR_MAP[normalizedStatus] || {
    label: status || 'Unknown',
    color: 'grey',
    className: 'badge-grey',
  };

  const isExpress = typeof serviceType === 'string' && serviceType.toLowerCase() === 'express';
  const isBooked = normalizedStatus === 'booked';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId}</h3>
        </div>

        <div className="parcel-badges">
          {isExpress && <span className="express-tag">EXPRESS</span>}
          <span className={`status-pill ${statusMeta.className}`} data-color={statusMeta.color}>
            {statusMeta.label}
          </span>
        </div>
      </div>

      <div className="parcel-details-grid">
        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Destination City</span>
          <span className="parcel-detail-value">{destinationCity}</span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Weight</span>
          <span className="parcel-detail-value">{weightKg} kg</span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Service Type</span>
          <span className="parcel-detail-value parcel-service-text">{serviceType}</span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Charge</span>
          <span className="parcel-detail-value parcel-charge">₹{charge}</span>
        </div>
      </div>

      {isBooked && (
        <div className="parcel-card-footer">
          <button
            type="button"
            className="btn-cancel-parcel"
            onClick={() => onCancel && onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
