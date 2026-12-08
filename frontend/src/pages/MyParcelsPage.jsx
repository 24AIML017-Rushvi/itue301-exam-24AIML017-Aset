import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL, cancelParcelBooking, fetchMyParcels } from '../api/parcelsApi';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'booked', label: 'Booked' },
  { key: 'in-transit', label: 'In Transit' },
  { key: 'out-for-delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function MyParcelsPage() {
  const { token } = useAuth();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await fetchMyParcels(token);
      setParcels(result);
    } catch (err) {
      setError(err.message || 'Failed to load parcels from backend API.');
      setParcels([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let ignore = false;

    async function initFetch() {
      setLoading(true);
      setError('');

      try {
        const result = await fetchMyParcels(token);
        if (!ignore) {
          setParcels(result);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Failed to load parcels from backend API.');
          setParcels([]);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    initFetch();

    return () => {
      ignore = true;
    };
  }, [token]);

  const handleCancelParcel = async (trackingId) => {
    if (cancellingId) {
      return;
    }

    setActionFeedback(null);
    setCancellingId(trackingId);

    try {
      const updated = await cancelParcelBooking(token, trackingId);
      const nextStatus = updated?.status || 'cancelled';

      setParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId ? { ...parcel, status: nextStatus } : parcel
        )
      );
      setActionFeedback({
        type: 'success',
        message: `Parcel ${trackingId} has been cancelled.`,
      });
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: `Could not cancel parcel ${trackingId}: ${err.message}`,
      });
    } finally {
      setCancellingId(null);
    }
  };

  const filteredParcels =
    statusFilter === 'all'
      ? parcels
      : parcels.filter((parcel) => parcel.status?.toLowerCase() === statusFilter);

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const activeCount = parcels.filter(
    (p) => p.status === 'in-transit' || p.status === 'out-for-delivery'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Customer Shipments</span>
          <h1>My Parcels</h1>
          <p className="muted-text">
            Live parcel shipments fetched from <code>{API_BASE_URL}/api/v1/parcels/my</code>.
          </p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadParcels}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <Link to="/book" className="btn btn-primary">
            + Book Parcel
          </Link>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Total Parcels</span>
          <strong className="stat-value">{parcels.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Booked (Cancellable)</span>
          <strong className="stat-value stat-blue">{bookedCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Active Transit</span>
          <strong className="stat-value stat-orange">{activeCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Delivered</span>
          <strong className="stat-value stat-green">{deliveredCount}</strong>
        </div>
      </div>

      <div className="filter-bar" role="tablist" aria-label="Filter parcels by status">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === option.key}
            className={`filter-pill ${statusFilter === option.key ? 'filter-pill-active' : ''}`}
            onClick={() => setStatusFilter(option.key)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {actionFeedback && (
        <div
          className={`alert ${actionFeedback.type === 'error' ? 'alert-error' : 'alert-success'}`}
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
        >
          {actionFeedback.message}
        </div>
      )}

      {cancellingId && (
        <div className="alert alert-info" role="status">
          Cancelling parcel <strong>{cancellingId}</strong>...
        </div>
      )}

      {loading ? (
        <div className="card loading-card" role="status" aria-live="polite">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your parcels...</p>
        </div>
      ) : error ? (
        <div className="card error-state-card" role="alert">
          <h2>Unable to Load Parcels</h2>
          <p className="error-state-message">{error}</p>
          <button type="button" className="btn btn-primary" onClick={loadParcels}>
            Retry Connection
          </button>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="card empty-state">
          <p>
            {parcels.length === 0
              ? 'You have no booked parcels yet.'
              : 'No parcels match the selected status filter.'}
          </p>
          {parcels.length === 0 && (
            <Link to="/book" className="btn btn-primary">
              Book Your First Parcel
            </Link>
          )}
        </div>
      ) : (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel.trackingId || parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancelParcel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
