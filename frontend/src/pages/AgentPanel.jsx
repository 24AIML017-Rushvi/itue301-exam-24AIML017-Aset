import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const SAMPLE_DISPATCH_QUEUE = [
  {
    trackingId: 'SP-2026-1001',
    route: 'Mumbai Central Hub → Bengaluru',
    serviceType: 'express',
    status: 'booked',
  },
  {
    trackingId: 'SP-2026-1002',
    route: 'Delhi NCR Hub → Pune',
    serviceType: 'standard',
    status: 'booked',
  },
  {
    trackingId: 'SP-2026-1003',
    route: 'Chennai Port Hub → New Delhi',
    serviceType: 'express',
    status: 'in-transit',
  },
  {
    trackingId: 'SP-2026-1004',
    route: 'Pune Hub → Hyderabad',
    serviceType: 'standard',
    status: 'out-for-delivery',
  },
];

const STATUS_OPTIONS = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function AgentPanel() {
  const { customer } = useAuth();
  const [selectedStatuses, setSelectedStatuses] = useState({
    'SP-2026-1001': 'booked',
    'SP-2026-1002': 'booked',
    'SP-2026-1003': 'in-transit',
    'SP-2026-1004': 'out-for-delivery',
  });
  const [placeholderNotice, setPlaceholderNotice] = useState('');

  const handleStatusPlaceholderClick = (trackingId) => {
    setPlaceholderNotice(
      `Status update placeholder triggered for ${trackingId} → "${selectedStatuses[trackingId]}". Backend API persistence is not part of Task 1.`
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Agent Operations</span>
          <h1>Agent Dashboard</h1>
          <p className="muted-text">
            Signed in as agent <strong>{customer?.name || customer?.email}</strong>. Manage hub
            dispatch and shipment status updates.
          </p>
        </div>
        <span className="agent-role-badge">Role: Agent</span>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Assigned Queue</span>
          <strong className="stat-value">{SAMPLE_DISPATCH_QUEUE.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Awaiting Dispatch</span>
          <strong className="stat-value stat-blue">2</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">In Transit</span>
          <strong className="stat-value stat-orange">1</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Out for Delivery</span>
          <strong className="stat-value stat-purple">1</strong>
        </div>
      </div>

      <section className="card">
        <div className="agent-section-header">
          <div>
            <h2>Parcel Status Update Placeholder</h2>
            <p className="muted-text">
              UI preview for updating parcel statuses across courier hubs (no backend API in Task 1).
            </p>
          </div>
          <span className="demo-badge">Task 1 Placeholder</span>
        </div>

        {placeholderNotice && (
          <div className="alert alert-info" role="status">
            {placeholderNotice}
          </div>
        )}

        <div className="table-responsive">
          <table className="agent-table">
            <thead>
              <tr>
                <th>Tracking ID</th>
                <th>Route</th>
                <th>Service</th>
                <th>Target Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_DISPATCH_QUEUE.map((item) => (
                <tr key={item.trackingId}>
                  <td>
                    <strong>{item.trackingId}</strong>
                  </td>
                  <td>{item.route}</td>
                  <td>
                    <span
                      className={`service-chip ${
                        item.serviceType === 'express' ? 'service-chip-express' : ''
                      }`}
                    >
                      {item.serviceType.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <select
                      aria-label={`Select status for ${item.trackingId}`}
                      value={selectedStatuses[item.trackingId]}
                      onChange={(e) =>
                        setSelectedStatuses((prev) => ({
                          ...prev,
                          [item.trackingId]: e.target.value,
                        }))
                      }
                      className="table-select"
                    >
                      {STATUS_OPTIONS.map((statusOpt) => (
                        <option key={statusOpt} value={statusOpt}>
                          {statusOpt}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      onClick={() => handleStatusPlaceholderClick(item.trackingId)}
                    >
                      Update Status
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
