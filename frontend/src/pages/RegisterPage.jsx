import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import './RegisterPage.css';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const initialRole = location.state?.preferredRole === 'seller' ? 'seller' : 'buyer';

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    role: initialRole,
    store_name: '',
    password: '',
    password2: '',
  });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validateClient = () => {
    const nextErrors = {};
    if (!formData.username.trim()) nextErrors.username = 'Username is required.';
    if (!formData.email.trim()) nextErrors.email = 'Email is required.';
    if (formData.role === 'seller' && !formData.store_name.trim()) {
      nextErrors.store_name = 'Bookstore / Seller name is required for sellers.';
    }
    if (formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (formData.password !== formData.password2) {
      nextErrors.password2 = 'Passwords do not match.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      const data = await register(formData);
      showToast(data.message || 'Account created! Please sign in.', 'success');
      navigate('/login', { replace: true, state: { preferredRole: formData.role } });
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const mapped = {};
        Object.entries(data).forEach(([key, val]) => {
          mapped[key] = Array.isArray(val) ? val[0] : String(val);
        });
        setErrors(mapped);
        if (mapped.detail || mapped.non_field_errors) {
          setGeneralError(mapped.detail || mapped.non_field_errors);
        }
      } else {
        setGeneralError('Registration failed. Please check your details.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5 fade-in-up bn-register-page">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="bn-card p-4 p-md-5">
            <div className="text-center mb-4">
              <h2 className="mb-1">Create Your BookNest Account</h2>
              <p className="text-muted small mb-0">
                Join as a reader to shop books, or as a seller to list your collection
              </p>
            </div>

            {/* Role Toggle */}
            <div
              className="d-grid gap-2 mb-4 p-1 rounded-3"
              style={{
                gridTemplateColumns: '1fr 1fr',
                backgroundColor: 'var(--bn-cream)',
                border: '1px solid var(--bn-border)',
              }}
            >
              <button
                type="button"
                className={`btn btn-sm py-2 fw-semibold rounded-2 ${
                  formData.role === 'buyer'
                    ? 'btn-bn-primary'
                    : 'btn-link text-dark text-decoration-none'
                }`}
                onClick={() => setFormData({ ...formData, role: 'buyer' })}
              >
                <i className="fas fa-bag-shopping me-2" />
                Register as Reader
              </button>
              <button
                type="button"
                className={`btn btn-sm py-2 fw-semibold rounded-2 ${
                  formData.role === 'seller'
                    ? 'btn-bn-accent'
                    : 'btn-link text-dark text-decoration-none'
                }`}
                onClick={() => setFormData({ ...formData, role: 'seller' })}
              >
                <i className="fas fa-store me-2" />
                Register as Seller
              </button>
            </div>

            {generalError && (
              <div className="alert alert-danger py-2 small">{generalError}</div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="row g-3">
                <div className="col-sm-6">
                  <label className="form-label fw-semibold small">First Name</label>
                  <input
                    type="text"
                    name="first_name"
                    className="form-control"
                    placeholder="e.g. Aarav"
                    value={formData.first_name}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label fw-semibold small">Last Name</label>
                  <input
                    type="text"
                    name="last_name"
                    className="form-control"
                    placeholder="e.g. Sharma"
                    value={formData.last_name}
                    onChange={handleChange}
                  />
                </div>

                {formData.role === 'seller' && (
                  <div className="col-12">
                    <label className="form-label fw-semibold small">
                      Bookstore / Seller Name *
                    </label>
                    <input
                      type="text"
                      name="store_name"
                      className={`form-control ${errors.store_name ? 'is-invalid' : ''}`}
                      placeholder="e.g. Horizon Book House"
                      value={formData.store_name}
                      onChange={handleChange}
                      required
                    />
                    {errors.store_name && (
                      <div className="invalid-feedback">{errors.store_name}</div>
                    )}
                  </div>
                )}

                <div className="col-12">
                  <label className="form-label fw-semibold small">Username *</label>
                  <input
                    type="text"
                    name="username"
                    className={`form-control ${errors.username ? 'is-invalid' : ''}`}
                    placeholder="Choose a unique username"
                    value={formData.username}
                    onChange={handleChange}
                    required
                  />
                  {errors.username && (
                    <div className="invalid-feedback">{errors.username}</div>
                  )}
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold small">Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                  {errors.email && (
                    <div className="invalid-feedback">{errors.email}</div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label className="form-label fw-semibold small">Password *</label>
                  <input
                    type="password"
                    name="password"
                    className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                    placeholder="Min. 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  {errors.password && (
                    <div className="invalid-feedback">{errors.password}</div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label className="form-label fw-semibold small">Confirm Password *</label>
                  <input
                    type="password"
                    name="password2"
                    className={`form-control ${errors.password2 ? 'is-invalid' : ''}`}
                    placeholder="Repeat password"
                    value={formData.password2}
                    onChange={handleChange}
                    required
                  />
                  {errors.password2 && (
                    <div className="invalid-feedback">{errors.password2}</div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className={`btn w-100 py-2 mt-4 ${
                  formData.role === 'seller' ? 'btn-bn-primary' : 'btn-bn-accent'
                }`}
                disabled={submitting}
              >
                {submitting
                  ? 'Creating Account...'
                  : formData.role === 'seller'
                  ? 'Create Seller Account'
                  : 'Create Buyer Account'}
              </button>
            </form>

            <p className="text-center small text-muted mt-4 mb-0">
              Already have an account?{' '}
              <Link
                to="/login"
                state={{ preferredRole: formData.role }}
                className="fw-semibold"
                style={{ color: 'var(--bn-navy)' }}
              >
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
