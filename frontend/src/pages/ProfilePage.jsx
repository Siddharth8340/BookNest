import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';

import api from '../services/api';
import './ProfilePage.css';

export default function ProfilePage() {
  const { user, isSeller, updateProfile, logout } = useAuth();
  const { resetLocalCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { wishlistItems, wishlistLoading } = useWishlist();
  const [orderCount, setOrderCount] = useState(null);
  const [orderError, setOrderError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setOrderCount(null);
    setOrderError(false);
    api.get('/orders/', { signal: controller.signal })
      .then(({ data }) => setOrderCount(data.length))
      .catch(() => {
        if (!controller.signal.aborted) setOrderError(true);
      });
    return () => controller.abort();
  }, [user?.id]);

  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    email: user?.email || '',
    store_name: user?.store_name || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(formData);
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      const msg =
        err.response?.data?.email?.[0] ||
        err.response?.data?.detail ||
        'Could not update profile.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container py-5 fade-in-up bn-profile-page">
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="bn-card p-4 text-center">
            <div
              className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle text-white fw-bold"
              style={{
                width: '84px',
                height: '84px',
                backgroundColor: 'var(--bn-navy)',
                fontSize: '2rem',
              }}
            >
              {(user?.first_name?.[0] || user?.username?.[0] || 'U').toUpperCase()}
            </div>
            <h4 className="mb-1">
              {user?.first_name || user?.last_name
                ? `${user.first_name} ${user.last_name}`.trim()
                : user?.username}
            </h4>
            <p className="text-muted small mb-2">@{user?.username}</p>
            <span
              className={`badge ${
                user?.is_staff
                  ? 'bg-warning text-dark'
                  : isSeller
                  ? 'bg-info text-dark'
                  : 'bg-secondary'
              }`}
            >
              {user?.is_staff
                ? 'Administrator'
                : isSeller
                ? 'Seller Account'
                : 'Reader Account'}
            </span>

            <div className="row g-0 mt-4 pt-3 border-top">
              <Link to="/orders" className="col-6 border-end text-decoration-none">
                <div className="fw-bold fs-5">{orderError ? '—' : orderCount ?? '…'}</div>
                <div className="text-muted small">Orders</div>
              </Link>
              <Link to="/wishlist" className="col-6 text-decoration-none">
                <div className="fw-bold fs-5">{wishlistLoading ? '…' : wishlistItems.length}</div>
                <div className="text-muted small">Wishlist</div>
              </Link>
            </div>

            <div className="d-grid gap-2 mt-4">
              {isSeller && (
                <Link to="/seller" className="btn btn-bn-accent btn-sm">
                  Open Seller Dashboard
                </Link>
              )}
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={async () => {
                  await logout();
                  resetLocalCart();
                  showToast('You have been logged out.', 'info');
                  navigate('/', { replace: true });
                }}
              >
                <i className="fas fa-sign-out-alt me-1" /> Logout
              </button>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="bn-card p-4 p-md-5">
            <h3 className="mb-1">Account Settings</h3>
            <p className="text-muted small mb-4">
              Update your personal information and contact email
            </p>

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">First Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.first_name}
                    onChange={(e) =>
                      setFormData({ ...formData, first_name: e.target.value })
                    }
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Last Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.last_name}
                    onChange={(e) =>
                      setFormData({ ...formData, last_name: e.target.value })
                    }
                  />
                </div>
                {isSeller && (
                  <div className="col-12">
                    <label className="form-label small fw-semibold">
                      Bookstore / Store Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.store_name}
                      onChange={(e) =>
                        setFormData({ ...formData, store_name: e.target.value })
                      }
                    />
                  </div>
                )}
                <div className="col-12">
                  <label className="form-label small fw-semibold">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Username</label>
                  <input
                    type="text"
                    className="form-control"
                    value={user?.username || ''}
                    disabled
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-bn-primary px-4 mt-4"
                disabled={saving}
              >
                {saving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
