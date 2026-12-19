import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/LoadingSpinner';
import './CartPage.css';

export default function CartPage() {
  const { cart, cartLoading, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  if (cartLoading) return <LoadingSpinner message="Loading your shopping cart..." />;

  return (
    <div className="container py-5 fade-in-up bn-cart-page">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="mb-1">Shopping Cart</h1>
          <p className="text-muted mb-0">
            Review your selected books before checkout
          </p>
        </div>
        {cart.items.length > 0 && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={clearCart}
          >
            <i className="fas fa-trash me-1" /> Clear Cart
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="bn-card p-5 text-center">
          <i className="fas fa-shopping-bag fa-3x text-muted mb-3" />
          <h4>Your shopping cart is empty</h4>
          <p className="text-muted mb-4">
            Looks like you haven&apos;t added any books yet. Let&apos;s find your next read!
          </p>
          <Link to="/books" className="btn btn-bn-primary px-4">
            Browse Books
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="d-flex flex-column gap-3">
              {cart.items.map((item) => (
                <div
                  className="bn-card bn-cart-row p-3 d-flex flex-column flex-sm-row align-items-sm-center gap-3"
                  key={item.id}
                >
                  <Link to={`/books/${item.book.id}`} className="flex-shrink-0">
                    <img
                      src={item.book.cover_image || '/covers/default-cover.svg'}
                      alt={item.book.title}
                      className="rounded-3 shadow-sm"
                      style={{ width: '80px', height: '112px', objectFit: 'cover' }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/covers/default-cover.svg';
                      }}
                    />
                  </Link>

                  <div className="flex-grow-1 min-w-0">
                    <Link to={`/books/${item.book.id}`}>
                      <h6 className="mb-1">{item.book.title}</h6>
                    </Link>
                    <p className="text-muted small mb-1">by {item.book.author}</p>
                    <span className="fw-semibold" style={{ color: 'var(--bn-navy)' }}>
                      ₹{Number(item.book.price).toFixed(2)} each
                    </span>
                  </div>

                  <div className="d-flex align-items-center gap-3">
                    <div className="input-group input-group-sm" style={{ width: '115px' }}>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      >
                        -
                      </button>
                      <input
                        type="text"
                        className="form-control text-center fw-semibold"
                        value={item.quantity}
                        readOnly
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={item.quantity >= item.book.stock}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="text-end" style={{ minWidth: '80px' }}>
                      <div className="bn-price fs-6">₹{Number(item.subtotal).toFixed(2)}</div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeFromCart(item.id)}
                      title="Remove item"
                    >
                      <i className="fas fa-times" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-lg-4">
            <div className="bn-card bn-cart-summary p-4">
              <h5 className="mb-3">Order Summary</h5>
              <div className="d-flex justify-content-between mb-2 small">
                <span className="text-muted">Items ({cart.total_items})</span>
                <span className="fw-semibold">₹{Number(cart.total_price).toFixed(2)}</span>
              </div>
              <div className="d-flex justify-content-between mb-2 small">
                <span className="text-muted">Standard Shipping</span>
                <span className="text-success fw-semibold">FREE</span>
              </div>
              <hr />
              <div className="d-flex justify-content-between align-items-center mb-4">
                <span className="fw-bold">Total</span>
                <span className="bn-price fs-4">₹{Number(cart.total_price).toFixed(2)}</span>
              </div>
              <button
                type="button"
                className="btn btn-bn-accent w-100 py-2"
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout <i className="fas fa-arrow-right ms-2" />
              </button>
              <Link
                to="/books"
                className="btn btn-link w-100 text-decoration-none mt-2 small"
                style={{ color: 'var(--bn-navy)' }}
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
