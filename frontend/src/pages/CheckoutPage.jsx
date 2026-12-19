import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import './CheckoutPage.css';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, fetchCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.username || '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    payment_method: 'COD',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (cart.items.length === 0) {
    return (
      <div className="container py-5 text-center fade-in-up">
        <div className="bn-card p-5 mx-auto" style={{ maxWidth: '520px' }}>
          <i className="fas fa-shopping-cart fa-3x text-muted mb-3" />
          <h4>Your cart is empty</h4>
          <p className="text-muted mb-4">
            Add books to your cart before proceeding to checkout.
          </p>
          <Link to="/books" className="btn btn-bn-primary px-4">
            Explore Books
          </Link>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const next = {};
    if (!formData.full_name.trim()) next.full_name = 'Full name is required.';
    if (formData.phone.trim().length < 7) next.phone = 'Enter a valid phone number.';
    if (!formData.address.trim()) next.address = 'Street address is required.';
    if (!formData.city.trim()) next.city = 'City is required.';
    if (!formData.state.trim()) next.state = 'State is required.';
    if (!formData.postal_code.trim()) next.postal_code = 'Postal code is required.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/orders/create/', {
        payment_method: formData.payment_method,
        address: {
          full_name: formData.full_name,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.postal_code,
        },
      });
      await fetchCart();
      showToast('Order placed successfully!', 'success');
      navigate(`/order-confirmation/${data.id}`, { state: { order: data } });
    } catch (err) {
      const responseData = err.response?.data;
      const firstFieldError = responseData && Object.values(responseData)
        .flatMap((value) => Array.isArray(value) ? value : [value])
        .find((value) => typeof value === 'string');
      const msg = responseData?.detail || firstFieldError || 'Could not place order. Please review your details.';
      setSubmitError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5 fade-in-up bn-checkout-page">
      <h1 className="mb-1">Checkout</h1>
      <p className="text-muted mb-4">Complete your shipping and payment details</p>
      {submitError && <div className="alert alert-danger" role="alert">{submitError}</div>}

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="bn-card p-4">
            <h5 className="mb-3">Shipping Details</h5>
            <form onSubmit={handleSubmit} noValidate>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name *</label>
                  <input
                    type="text"
                    name="full_name"
                    className={`form-control ${errors.full_name ? 'is-invalid' : ''}`}
                    value={formData.full_name}
                    onChange={handleChange}
                  />
                  {errors.full_name && (
                    <div className="invalid-feedback">{errors.full_name}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Phone Number *</label>
                  <input
                    type="text"
                    name="phone"
                    className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                    placeholder="+1 555-0199"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                  {errors.phone && (
                    <div className="invalid-feedback">{errors.phone}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Postal Code *</label>
                  <input
                    type="text"
                    name="postal_code"
                    className={`form-control ${errors.postal_code ? 'is-invalid' : ''}`}
                    placeholder="e.g. 560001"
                    value={formData.postal_code}
                    onChange={handleChange}
                  />
                  {errors.postal_code && (
                    <div className="invalid-feedback">{errors.postal_code}</div>
                  )}
                </div>

                <div className="col-12">
                  <label className="form-label small fw-semibold">Delivery Address *</label>
                  <textarea
                    name="address"
                    rows="2"
                    className={`form-control ${errors.address ? 'is-invalid' : ''}`}
                    placeholder="House/Apartment, Street, Landmark"
                    value={formData.address}
                    onChange={handleChange}
                  />
                  {errors.address && (
                    <div className="invalid-feedback">{errors.address}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">City *</label>
                  <input
                    type="text"
                    name="city"
                    className={`form-control ${errors.city ? 'is-invalid' : ''}`}
                    value={formData.city}
                    onChange={handleChange}
                  />
                  {errors.city && (
                    <div className="invalid-feedback">{errors.city}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">State / Province *</label>
                  <input
                    type="text"
                    name="state"
                    className={`form-control ${errors.state ? 'is-invalid' : ''}`}
                    value={formData.state}
                    onChange={handleChange}
                  />
                  {errors.state && (
                    <div className="invalid-feedback">{errors.state}</div>
                  )}
                </div>
              </div>

              <h5 className="mt-4 mb-3">Payment Method (Simulated)</h5>
              <div className="d-flex flex-column gap-2">
                {[
                  { value: 'COD', label: 'Cash on Delivery' },
                  { value: 'CARD', label: 'Card' },
                ].map(({ value, label }) => (
                    <label
                      key={value}
                      className="p-3 rounded border d-flex align-items-center gap-3 cursor-pointer"
                      style={{
                        backgroundColor:
                          formData.payment_method === value ? 'var(--bn-cream)' : '#fff',
                        borderColor:
                          formData.payment_method === value
                            ? 'var(--bn-navy)'
                            : 'var(--bn-border)',
                      }}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={value}
                        checked={formData.payment_method === value}
                        onChange={handleChange}
                      />
                      <span className="fw-medium">{label}</span>
                    </label>
                  )
                )}
              </div>

              <button
                type="submit"
                className="btn btn-bn-accent w-100 py-2 mt-4"
                disabled={submitting}
              >
                {submitting ? 'Placing Your Order...' : 'Place Order Now'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="bn-card bn-checkout-summary p-4">
            <h5 className="mb-3">Items in Order ({cart.total_items})</h5>
            <div className="d-flex flex-column gap-3 mb-3">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="d-flex justify-content-between align-items-center small"
                >
                  <div className="me-2">
                    <div className="fw-semibold">{item.book.title}</div>
                    <div className="text-muted">Qty: {item.quantity}</div>
                  </div>
                  <span className="fw-semibold">₹{Number(item.subtotal).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <hr />
            <div className="d-flex justify-content-between mb-2 small">
              <span className="text-muted">Shipping</span>
              <span className="text-success fw-semibold">FREE</span>
            </div>
            <div className="d-flex justify-content-between align-items-center">
              <span className="fw-bold">Order Total</span>
              <span className="bn-price fs-4">₹{Number(cart.total_price).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
