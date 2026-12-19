import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import './OrderConfirmationPage.css';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [cancelling, setCancelling] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!order) {
      api
        .get(`/orders/${id}/`)
        .then((res) => setOrder(res.data))
        .catch((err) => console.error('Order load error:', err))
        .finally(() => setLoading(false));
    }
  }, [id, order]);

  const cancelOrder = async () => {
    setCancelling(true);
    try {
      const { data } = await api.post(`/orders/${id}/cancel/`);
      setOrder(data);
      showToast('Order cancelled.', 'success');
    } catch (error) {
      showToast(error.response?.data?.detail || 'Could not cancel this order.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading order confirmation..." />;

  if (!order) {
    return (
      <div className="container py-5 text-center">
        <h3>Order details could not be loaded.</h3>
        <Link to="/orders" className="btn btn-bn-primary mt-3">
          Go to Order History
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-5 fade-in-up bn-order-detail">
      <div className="bn-card p-4 p-md-5 mx-auto" style={{ maxWidth: '820px' }}>
        <div className="text-center mb-4">
          <div
            className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
            style={{
              width: '72px',
              height: '72px',
              backgroundColor: '#DCFCE7',
              color: '#16A34A',
              fontSize: '2rem',
            }}
          >
            <i className="fas fa-check" />
          </div>
          <h1 className="mb-1">Thank You for Your Order!</h1>
          <p className="text-muted mb-2">
            Your order has been placed and saved in our system.
          </p>
          <span className="badge bg-dark px-3 py-2 fs-6">
            Order #{order.order_number}
          </span>
        </div>

        <div className="row g-3 p-3 rounded-3 mb-4" style={{ backgroundColor: 'var(--bn-cream)' }}>
          <div className="col-sm-6">
            <div className="small text-muted">Shipping To</div>
            <div className="fw-semibold">{order.full_name}</div>
            <div className="small text-muted">
              {order.address}, {order.city}, {order.state} - {order.postal_code}
            </div>
            <div className="small text-muted">Phone: {order.phone}</div>
          </div>
          <div className="col-sm-6 text-sm-end">
            <div className="small text-muted">Payment Method</div>
            <div className="fw-semibold">{order.payment_method}</div>
            <div className="small text-muted mt-2">Status</div>
            <StatusBadge status={order.status} />
          </div>
        </div>

        <h5 className="mb-3">Ordered Books</h5>
        <div className="table-responsive mb-4">
          <table className="table align-middle">
            <thead className="table-light">
              <tr>
                <th>Book</th>
                <th className="text-center">Qty</th>
                <th className="text-end">Price</th>
                <th className="text-end">Subtotal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="fw-medium">{item.book_title}</td>
                  <td className="text-center">{item.quantity}</td>
                  <td className="text-end">₹{Number(item.price).toFixed(2)}</td>
                  <td className="text-end fw-semibold">
                    ₹{Number(item.subtotal).toFixed(2)}
                  </td>
                  <td><StatusBadge status={item.status} /></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  Total Paid / Due:
                </td>
                <td className="text-end bn-price fs-5">
                  ₹{Number(order.total_amount).toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="d-flex flex-wrap justify-content-center gap-3">
          {order.can_cancel && (
            <button type="button" className="btn btn-outline-danger px-4" onClick={cancelOrder} disabled={cancelling}>
              {cancelling ? 'Cancelling…' : 'Cancel Order'}
            </button>
          )}
          <Link to="/orders" className="btn btn-bn-primary px-4">
            View Order History
          </Link>
          <Link to="/books" className="btn btn-bn-outline px-4">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
