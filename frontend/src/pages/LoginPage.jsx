import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function getRedirectTarget(user, fromPath) {
  if (!user) return '/';
  if (user.is_staff) return '/admin';
  if (user.role === 'seller') return '/seller';

  const blockedForBuyer = ['/login', '/register', '/admin', '/seller'];
  if (fromPath && !blockedForBuyer.includes(fromPath)) {
    return fromPath;
  }
  return '/';
}

export default function LoginPage() {
  const { login, user, isAuthenticated, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const initialRole = location.state?.preferredRole === 'seller' ? 'seller' : 'buyer';
  const [role, setRole] = useState(initialRole);
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const from = location.state?.from?.pathname || '/';

  // If already logged in and visiting /login, redirect cleanly to the user's home/dashboard
  useEffect(() => {
    if (!loading && isAuthenticated && user && !submitting) {
      navigate(getRedirectTarget(user, from), { replace: true });
    }
  }, [loading, isAuthenticated, user, from, navigate, submitting]);

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    setError('');
  };

  const handleQuickFill = (targetRole) => {
    setRole(targetRole);
    setError('');
    if (targetRole === 'seller') {
      setFormData({ username: 'seller', password: 'Seller@123' });
    } else {
      setFormData({ username: 'buyer', password: 'Buyer@123' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.username.trim() || !formData.password) {
      setError('Please enter both your username/email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({
        username: formData.username.trim(),
        password: formData.password,
        role,
      });
      const destination = getRedirectTarget(data.user, from);
      showToast(
        `Welcome back, ${data.user.first_name || data.user.username}!`,
        'success'
      );
      navigate(destination, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        (err.message === 'Network Error'
          ? 'Cannot reach the Django server at http://127.0.0.1:8000. Please ensure the backend is running.'
          : 'Login failed. Please verify your credentials.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5 fade-in-up">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="bn-card p-4 p-md-5">
            <div className="text-center mb-4">
              <div
                className="bn-brand-icon mx-auto mb-3"
                style={{ width: 52, height: 52, fontSize: '1.35rem' }}
              >
                <i className="fas fa-book-open" />
              </div>
              <h2 className="mb-1">Welcome Back</h2>
              <p className="text-muted small mb-0">
                Choose your account type and sign in to BookNest
              </p>
            </div>

            {/* Role Selector Tabs: Buyer vs Seller */}
            <div
              className="d-grid gap-2 mb-4 p-1 rounded-3"
              style={{
                gridTemplateColumns: '1fr 1fr',
                backgroundColor: 'var(--bn-cream)',
                border: '1px solid var(--bn-border)',
              }}
              role="tablist"
              aria-label="Account role"
            >
              <button
                type="button"
                role="tab"
                aria-selected={role === 'buyer'}
                className={`btn btn-sm py-2 fw-semibold rounded-2 ${
                  role === 'buyer' ? 'btn-bn-primary' : 'btn-link text-dark text-decoration-none'
                }`}
                onClick={() => handleRoleSwitch('buyer')}
              >
                <i className="fas fa-bag-shopping me-2" />
                Buyer Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'seller'}
                className={`btn btn-sm py-2 fw-semibold rounded-2 ${
                  role === 'seller' ? 'btn-bn-accent' : 'btn-link text-dark text-decoration-none'
                }`}
                onClick={() => handleRoleSwitch('seller')}
              >
                <i className="fas fa-store me-2" />
                Seller Login
              </button>
            </div>

            {error && (
              <div className="alert alert-danger py-2 small" role="alert">
                <i className="fas fa-exclamation-circle me-2" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label fw-semibold small">
                  {role === 'seller' ? 'Seller Username or Email' : 'Buyer Username or Email'}
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder={
                    role === 'seller'
                      ? 'Enter seller username or email'
                      : 'Enter buyer username or email'
                  }
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="login-password" className="form-label fw-semibold small">Password</label>
                <div className="input-group">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {showPassword ? (
                        <>
                          <path d="M3 3l18 18" />
                          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.3 4.5 9 7-.3 1-1.2 2.3-2.5 3.5" />
                          <path d="M6.2 6.2C3.9 7.6 2.4 9.7 2 12c.7 2.5 4 7 10 7 1.1 0 2.1-.2 3-.5" />
                        </>
                      ) : (
                        <>
                          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </>
                      )}
                    </svg>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className={`btn w-100 py-2 ${
                  role === 'seller' ? 'btn-bn-accent' : 'btn-bn-primary'
                }`}
                disabled={submitting}
              >
                {submitting
                  ? 'Signing in...'
                  : role === 'seller'
                  ? 'Sign In as Seller'
                  : 'Sign In as Buyer'}
              </button>
            </form>

            <div
              className="mt-4 p-3 rounded small"
              style={{ backgroundColor: 'var(--bn-cream)' }}
            >
              <div className="fw-semibold mb-2" style={{ color: 'var(--bn-navy)' }}>
                Quick Demo Accounts
              </div>
              <div className="d-flex flex-wrap gap-2 mb-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm flex-fill"
                  onClick={() => handleQuickFill('buyer')}
                >
                  Use Buyer (<code>buyer</code>)
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm flex-fill"
                  onClick={() => handleQuickFill('seller')}
                >
                  Use Seller (<code>seller</code>)
                </button>
              </div>
              <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                Buyer: <code>buyer</code> / <code>Buyer@123</code> &bull; Seller:{' '}
                <code>seller</code> / <code>Seller@123</code> &bull; Admin:{' '}
                <code>admin</code> / <code>Admin@123</code>
              </div>
            </div>

            <p className="text-center small text-muted mt-4 mb-0">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                state={{ preferredRole: role }}
                className="fw-semibold"
                style={{ color: 'var(--bn-navy)' }}
              >
                Register as {role === 'seller' ? 'Seller' : 'Buyer'}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
