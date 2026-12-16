import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const STATUS_BADGE = {
  Pending: 'bg-warning text-dark',
  Confirmed: 'bg-info text-dark',
  Shipped: 'bg-primary text-white',
  Delivered: 'bg-success text-white',
  Cancelled: 'bg-danger text-white',
};

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/')
      .then((res) => setOrders(res.data))
      .catch((err) => console.error('Order history fetch error:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading your order history..." />;

  return (
    <div className="container py-5 fade-in-up">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="mb-1">Order History</h1>
          <p className="text-muted mb-0">Track your past and active book orders</p>
        </div>
        <Link to="/books" className="btn btn-bn-primary btn-sm">
          Shop More Books
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="bn-card p-5 text-center">
          <i className="fas fa-box-open fa-3x text-muted mb-3" />
          <h4>No orders placed yet</h4>
          <p className="text-muted mb-4">
            Once you place an order, you can track its status and details here.
          </p>
          <Link to="/books" className="btn btn-bn-primary px-4">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {orders.map((order) => (
            <div className="bn-card p-4" key={order.id}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
                <div>
                  <span className="fw-bold me-3" style={{ color: 'var(--bn-navy)' }}>
                    Order #{order.order_number}
                  </span>
                  <small className="text-muted">
                    Placed on {new Date(order.created_at).toLocaleDateString()}
                  </small>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <span className={`badge ${STATUS_BADGE[order.status] || 'bg-secondary'}`}>
                    {order.status}
                  </span>
                  <span className="bn-price fs-5">
                    ₹{Number(order.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="row g-3 align-items-center">
                <div className="col-md-8">
                  <ul className="list-unstyled mb-0 small">
                    {order.items.map((item) => (
                      <li key={item.id} className="mb-1">
                        <strong>{item.quantity}x</strong> {item.book_title}{' '}
                        <span className="text-muted">
                          (₹{Number(item.price).toFixed(2)} each)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-md-4 text-md-end">
                  <div className="small text-muted mb-2">
                    Payment: {order.payment_method}
                  </div>
                  <Link
                    to={`/order-confirmation/${order.id}`}
                    className="btn btn-bn-outline btn-sm"
                  >
                    View Receipt
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
