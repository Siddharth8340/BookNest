import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/LoadingSpinner';
import './WishlistPage.css';

export default function WishlistPage() {
  const { wishlistItems, wishlistLoading, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (wishlistLoading) return <LoadingSpinner message="Loading your wishlist..." />;

  const handleMoveToCart = async (item) => {
    const ok = await addToCart(item.book.id, 1);
    if (ok) {
      await removeFromWishlist(item.id);
    }
  };

  return (
    <div className="container py-5 fade-in-up bn-wishlist-page">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="mb-1">My Wishlist</h1>
          <p className="text-muted mb-0">Books you&apos;ve saved to read later</p>
        </div>
        <Link to="/books" className="btn btn-bn-outline btn-sm">
          Explore More Books
        </Link>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="bn-card p-5 text-center">
          <i className="far fa-heart fa-3x text-muted mb-3" />
          <h4>Your wishlist is empty</h4>
          <p className="text-muted mb-4">
            Tap the heart icon on any book to save it here for later.
          </p>
          <Link to="/books" className="btn btn-bn-primary px-4">
            Discover Books
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          {wishlistItems.map((item) => {
            const book = item.book;
            return (
              <div className="col-md-6 col-lg-4" key={item.id}>
                <div className="bn-card p-3 h-100 d-flex gap-3">
                  <Link to={`/books/${book.id}`} className="flex-shrink-0">
                    <img
                      src={book.cover_image || '/covers/default-cover.svg'}
                      alt={book.title}
                      className="rounded-3 shadow-sm"
                      style={{ width: '92px', height: '132px', objectFit: 'cover' }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/covers/default-cover.svg';
                      }}
                    />
                  </Link>
                  <div className="d-flex flex-column flex-grow-1 min-w-0">
                    <span className="bn-category-pill align-self-start mb-1">
                      {book.category_name}
                    </span>
                    <Link to={`/books/${book.id}`}>
                      <h6 className="mb-0 text-truncate">{book.title}</h6>
                    </Link>
                    <small className="text-muted text-truncate mb-2">
                      by {book.author}
                    </small>
                    <div className="bn-price mb-2">₹{Number(book.price).toFixed(2)}</div>
                    <div className="mt-auto d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-bn-primary btn-sm flex-grow-1"
                        disabled={book.stock <= 0}
                        onClick={() => handleMoveToCart(item)}
                      >
                        <i className="fas fa-cart-plus me-1" />
                        Move to Cart
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => removeFromWishlist(item.id)}
                        title="Remove from wishlist"
                      >
                        <i className="fas fa-trash" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
