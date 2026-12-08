import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from '../api/parcelsApi';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { customer, token, role, login, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const authenticateWithBackend = async (loginEmail, loginPassword) => {
    setFormError('');
    setSubmitting(true);

    try {
      const data = await loginUser({
        email: loginEmail,
        password: loginPassword,
      });

      const freshToken = data?.token;
      const userRole = data?.role || data?.user?.role || 'customer';
      const userObj = data?.customer || data?.user || { email: loginEmail };

      if (!freshToken) {
        throw new Error('Authentication succeeded but no JWT token was returned.');
      }

      login({
        customer: userObj,
        token: freshToken,
        role: userRole,
      });

      navigate(userRole === 'agent' ? '/agent' : '/my-parcels');
    } catch (err) {
      setFormError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!validate()) {
      return;
    }

    await authenticateWithBackend(email.trim().toLowerCase(), password);
  };

  const handleDemoCustomerLogin = async () => {
    setErrors({});
    setEmail('customer@swiftparcel.demo');
    setPassword('customer123');
    await authenticateWithBackend('customer@swiftparcel.demo', 'customer123');
  };

  const handleDemoAgentLogin = async () => {
    setErrors({});
    setEmail('agent@swiftparcel.demo');
    setPassword('agent123');
    await authenticateWithBackend('agent@swiftparcel.demo', 'agent123');
  };

  return (
    <div className="page-container login-layout">
      <section className="login-hero">
        <span className="hero-eyebrow">SwiftParcel Logistics Platform</span>
        <h1 className="hero-title">Fast, Transparent Courier Booking &amp; Live Tracking</h1>
        <p className="hero-subtitle">
          Book domestic parcels with instant rate estimates, manage active shipments, and monitor
          delivery progress across major hubs.
        </p>

        <div className="hero-highlights">
          <div className="highlight-card">
            <span className="highlight-number">₹50</span>
            <span className="highlight-label">Flat Base Handling</span>
          </div>
          <div className="highlight-card">
            <span className="highlight-number">₹20/kg</span>
            <span className="highlight-label">Standard Weight Rate</span>
          </div>
          <div className="highlight-card">
            <span className="highlight-number">1.5×</span>
            <span className="highlight-label">Express Priority Delivery</span>
          </div>
        </div>

        <div className="demo-notice">
          <strong>JWT Authentication:</strong> Sign in with your account or the seeded demo
          credentials via <code>POST /api/v1/auth/login</code> to receive a fresh JWT token.
        </div>
      </section>

      <section className="card login-card">
        {token ? (
          <div className="signed-in-panel">
            <div className="panel-header">
              <span className="badge badge-green">Authenticated Session</span>
              <h2>Welcome back, {customer?.name || customer?.email}</h2>
              <p className="muted-text">
                Signed in as <strong>{customer?.email}</strong> with role{' '}
                <strong className="role-text">{role}</strong>.
              </p>
            </div>

            <div className="quick-nav-actions">
              <Link to="/book" className="btn btn-primary">
                Book a Parcel
              </Link>
              <Link to="/my-parcels" className="btn btn-secondary">
                View My Parcels
              </Link>
              {role === 'agent' && (
                <Link to="/agent" className="btn btn-accent">
                  Open Agent Panel
                </Link>
              )}
              <button type="button" className="btn btn-outline" onClick={logout}>
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="card-header">
              <h2>Sign in to SwiftParcel</h2>
              <p className="muted-text">Use your credentials or choose a one-click demo login below.</p>
            </div>

            {formError && (
              <div className="alert alert-error" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="auth-form">
              <div className="form-group">
                <label htmlFor="login-email">Email Address</label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="customer@swiftparcel.demo"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  className={errors.email ? 'input-error' : ''}
                  autoComplete="email"
                  disabled={submitting}
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  className={errors.password ? 'input-error' : ''}
                  autoComplete="current-password"
                  disabled={submitting}
                />
                {errors.password && <span className="field-error">{errors.password}</span>}
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                {submitting ? 'Signing In...' : 'Login'}
              </button>
            </form>

            <div className="divider">
              <span>Quick Demo Access</span>
            </div>

            <div className="demo-buttons">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleDemoCustomerLogin}
                disabled={submitting}
              >
                Demo Customer Login
              </button>
              <button
                type="button"
                className="btn btn-accent"
                onClick={handleDemoAgentLogin}
                disabled={submitting}
              >
                Demo Agent Login
              </button>
            </div>

            <div className="sample-credentials">
              <p className="credentials-title">Seeded Backend Credentials</p>
              <div className="credentials-grid">
                <div>
                  <span className="cred-role">Customer:</span>{' '}
                  <code>customer@swiftparcel.demo</code> / <code>customer123</code>
                </div>
                <div>
                  <span className="cred-role">Agent:</span>{' '}
                  <code>agent@swiftparcel.demo</code> / <code>agent123</code>
                </div>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
