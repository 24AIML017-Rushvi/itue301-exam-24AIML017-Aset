import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL, cancelParcelBooking, createParcelBooking } from '../api/parcelsApi';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const ORIGIN_HUBS = [
  'Mumbai Central Hub',
  'Delhi NCR Hub',
  'Bengaluru Tech Hub',
  'Chennai Port Hub',
  'Hyderabad Hub',
  'Pune Hub',
  'Kolkata East Hub',
  'Ahmedabad Hub',
];

export default function BookParcelPage() {
  const { token } = useAuth();

  const [originHub, setOriginHub] = useState('Mumbai Central Hub');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2');
  const [serviceType, setServiceType] = useState('standard');

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [bookedParcels, setBookedParcels] = useState([]);
  const [confirmationMsg, setConfirmationMsg] = useState('');

  // Calculate estimated charge during render (never stored in separate state)
  const parsedWeight = parseFloat(weightKg);
  const isWeightValid = Number.isFinite(parsedWeight) && parsedWeight > 0;
  const baseCharge = isWeightValid ? 50 + 20 * parsedWeight : null;
  const estimatedCharge =
    baseCharge !== null
      ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
      : null;

  const validate = () => {
    const nextErrors = {};

    if (!originHub) {
      nextErrors.originHub = 'Please select an origin hub.';
    }

    if (!destinationCity.trim()) {
      nextErrors.destinationCity = 'Destination city is required.';
    } else if (destinationCity.trim().length < 2) {
      nextErrors.destinationCity = 'Please enter a valid city name.';
    }

    if (!isWeightValid) {
      nextErrors.weightKg = 'Weight must be greater than 0 kg.';
    } else if (parsedWeight > 100) {
      nextErrors.weightKg = 'Maximum parcel weight for online booking is 100 kg.';
    }

    if (serviceType !== 'standard' && serviceType !== 'express') {
      nextErrors.serviceType = 'Select either standard or express service.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setConfirmationMsg('');
    setApiError('');

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const createdParcel = await createParcelBooking(token, {
        originHub,
        destinationCity: destinationCity.trim(),
        weightKg: Number(parsedWeight.toFixed(2)),
        serviceType,
      });

      setBookedParcels((prev) => [createdParcel, ...prev]);
      setConfirmationMsg(
        `Parcel ${createdParcel.trackingId} booked successfully from ${originHub} to ${createdParcel.destinationCity}.`
      );
      setDestinationCity('');
    } catch (err) {
      setApiError(err.message || 'Failed to book parcel. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBookedParcel = async (trackingId) => {
    setApiError('');
    try {
      const updated = await cancelParcelBooking(token, trackingId);
      const nextStatus = updated?.status || 'cancelled';
      setBookedParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId ? { ...parcel, status: nextStatus } : parcel
        )
      );
      setConfirmationMsg(`Parcel ${trackingId} cancelled.`);
    } catch (err) {
      setApiError(`Could not cancel parcel ${trackingId}: ${err.message}`);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Shipment Booking</span>
          <h1>Book a New Parcel</h1>
          <p className="muted-text">
            Enter parcel details for an instant rate estimate and submit to{' '}
            <code>{API_BASE_URL}/api/v1/parcels</code>.
          </p>
        </div>
        <Link to="/my-parcels" className="btn btn-outline">
          View My Parcels
        </Link>
      </div>

      <div className="booking-grid">
        <section className="card">
          <form onSubmit={handleSubmit} noValidate className="booking-form">
            <div className="form-group">
              <label htmlFor="origin-hub">Origin Hub</label>
              <select
                id="origin-hub"
                value={originHub}
                onChange={(e) => {
                  setOriginHub(e.target.value);
                  if (errors.originHub) setErrors((prev) => ({ ...prev, originHub: '' }));
                }}
                className={errors.originHub ? 'input-error' : ''}
              >
                <option value="">-- Select Origin Hub --</option>
                {ORIGIN_HUBS.map((hub) => (
                  <option key={hub} value={hub}>
                    {hub}
                  </option>
                ))}
              </select>
              {errors.originHub && <span className="field-error">{errors.originHub}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="destination-city">Destination City</label>
              <input
                id="destination-city"
                type="text"
                placeholder="e.g., Bengaluru, Pune, Jaipur"
                value={destinationCity}
                onChange={(e) => {
                  setDestinationCity(e.target.value);
                  if (errors.destinationCity) {
                    setErrors((prev) => ({ ...prev, destinationCity: '' }));
                  }
                }}
                className={errors.destinationCity ? 'input-error' : ''}
              />
              {errors.destinationCity && (
                <span className="field-error">{errors.destinationCity}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="parcel-weight">Weight (kg)</label>
              <input
                id="parcel-weight"
                type="number"
                min="0.1"
                max="100"
                step="0.1"
                placeholder="Enter weight in kg"
                value={weightKg}
                onChange={(e) => {
                  setWeightKg(e.target.value);
                  if (errors.weightKg) setErrors((prev) => ({ ...prev, weightKg: '' }));
                }}
                className={errors.weightKg ? 'input-error' : ''}
              />
              {errors.weightKg && <span className="field-error">{errors.weightKg}</span>}
            </div>

            <div className="form-group">
              <span className="field-label">Service Type</span>
              <div className="service-options">
                <label
                  className={`service-option ${
                    serviceType === 'standard' ? 'service-option-active' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceType"
                    value="standard"
                    checked={serviceType === 'standard'}
                    onChange={(e) => setServiceType(e.target.value)}
                  />
                  <div>
                    <strong>Standard Delivery</strong>
                    <span>3–5 business days • Base rate</span>
                  </div>
                </label>

                <label
                  className={`service-option ${
                    serviceType === 'express' ? 'service-option-active' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceType"
                    value="express"
                    checked={serviceType === 'express'}
                    onChange={(e) => setServiceType(e.target.value)}
                  />
                  <div>
                    <strong>Express Delivery</strong>
                    <span>Next-day priority • 1.5× tariff</span>
                  </div>
                </label>
              </div>
              {errors.serviceType && <span className="field-error">{errors.serviceType}</span>}
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Booking Parcel...' : 'Book Parcel'}
            </button>
          </form>

          {apiError && (
            <div className="alert alert-error booking-feedback" role="alert">
              {apiError}
            </div>
          )}

          {confirmationMsg && (
            <div className="alert alert-success" role="status">
              {confirmationMsg}
            </div>
          )}
        </section>

        <aside className="card charge-summary-card">
          <h2>Live Estimated Charge</h2>
          <p className="muted-text">Calculated dynamically from weight and service tier.</p>

          <div className="charge-display">
            <span className="charge-caption">Estimated Total</span>
            <span className="charge-amount" data-testid="estimated-charge">
              {estimatedCharge !== null ? `₹${estimatedCharge}` : '—'}
            </span>
          </div>

          <div className="charge-breakdown">
            <div className="breakdown-row">
              <span>Base Handling Fee</span>
              <span>₹50</span>
            </div>
            <div className="breakdown-row">
              <span>Weight Charge (₹20 × {isWeightValid ? parsedWeight : 0} kg)</span>
              <span>₹{isWeightValid ? (20 * parsedWeight).toFixed(0) : 0}</span>
            </div>
            <div className="breakdown-row">
              <span>Service Multiplier</span>
              <span>{serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</span>
            </div>
          </div>

          <div className="formula-box">
            <strong>Tariff Formula:</strong>
            <code>
              charge = 50 + (20 × weightKg)
              {serviceType === 'express' ? ' × 1.5' : ''}
            </code>
          </div>
        </aside>
      </div>

      {bookedParcels.length > 0 && (
        <section className="demo-bookings-section">
          <h2>Booked Parcels (This Session)</h2>
          <div className="parcels-grid">
            {bookedParcels.map((parcel) => (
              <ParcelCard
                key={parcel.trackingId || parcel._id}
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={handleCancelBookedParcel}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
