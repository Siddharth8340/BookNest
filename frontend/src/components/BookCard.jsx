import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import './BookCard.css';

export default function BookCard({ book }) {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const wishlisted = isInWishlist(book.id);
  const outOfStock = book.availability === 'Out of Stock' || book.stock <= 0;

  return (
    <article className="bn-card bn-book-card h-100 d-flex flex-column">
      <div className="bn-book-cover-wrap">
        <Link to={`/books/${book.id}`} className="h-100 d-flex align-items-center">
          <img
            src={book.cover_image || '/covers/default-cover.svg'}
            alt={book.title}
            className="bn-book-cover-img"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/covers/default-cover.svg';
            }}
          />
        </Link>

        <button
          type="button"
          className={`bn-wishlist-float ${wishlisted ? 'active' : ''}`}
          onClick={() => toggleWishlist(book)}
          title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          <i className={`${wishlisted ? 'fas' : 'far'} fa-heart`} />
        </button>

        {book.is_signed && (
          <span className="bn-signed-badge"><i className="fas fa-pen-nib me-1" />Signed</span>
        )}
        {book.is_bestseller && (
          <span
            className={`badge position-absolute top-0 ${book.is_signed ? 'end-0' : 'start-0'} m-2 px-2 py-1`}
            style={{ backgroundColor: 'var(--bn-orange)', color: 'var(--bn-navy-dark)' }}
          >
            Bestseller
          </span>
        )}
      </div>

      <div className="p-3 d-flex flex-column flex-grow-1">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <span className="bn-category-pill text-truncate">
            {book.category_name || 'General'}
          </span>
          <span className="bn-rating text-nowrap">
            <i className="fas fa-star me-1" />
            {Number(book.rating || 4.5).toFixed(1)}
          </span>
        </div>

        <Link to={`/books/${book.id}`}>
          <h6
            className="mb-1 text-truncate"
            style={{ fontSize: '1.03rem' }}
            title={book.title}
          >
            {book.title}
          </h6>
        </Link>
        <p className="text-muted small mb-3 text-truncate">by {book.author}</p>

        <div className="mt-auto pt-2 border-top d-flex align-items-center justify-content-between mb-3">
          <span className="bn-price">₹{Number(book.price).toFixed(2)}</span>
          <span
            className={`small fw-semibold ${
              outOfStock ? 'text-danger' : 'text-success'
            }`}
          >
            {outOfStock ? 'Out of Stock' : `${book.stock} in stock`}
          </span>
        </div>

        <div className="d-grid gap-2 d-sm-flex">
          <Link
            to={`/books/${book.id}`}
            className="btn btn-bn-outline btn-sm flex-fill text-center"
          >
            View Details
          </Link>
          <button
            type="button"
            className="btn btn-bn-primary btn-sm flex-fill"
            disabled={outOfStock}
            onClick={() => addToCart(book.id, 1)}
          >
            <i className="fas fa-cart-plus me-1" />
            {outOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
