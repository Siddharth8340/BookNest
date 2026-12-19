import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import BookCard from '../components/BookCard';
import LoadingSpinner from '../components/LoadingSpinner';
import './BookDetailsPage.css';

export default function BookDetailsPage() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [book, setBook] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQuantity(1);
    api
      .get(`/books/${id}/`)
      .then((res) => {
        if (active) setBook(res.data);
      })
      .catch((err) => {
        if (active) setError(err.response?.status === 401 ? 'Sign in to view this members-only edition.' : 'Book not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner message="Loading book details..." />;

  if (error || !book) {
    return (
      <div className="container py-5 text-center">
        <h3>{error || 'Book not found'}</h3>
        {error?.includes('Sign in') ? (
          <Link to="/login" state={{ from: { pathname: `/books/${id}` } }} className="btn btn-bn-primary mt-3">Sign in to continue</Link>
        ) : (
          <Link to="/books" className="btn btn-bn-primary mt-3">Back to Explore Books</Link>
        )}
      </div>
    );
  }

  const wishlisted = isInWishlist(book.id);
  const outOfStock = book.stock <= 0;

  return (
    <div className="container py-5 fade-in-up bn-book-details">
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item">
            <Link to="/">Home</Link>
          </li>
          <li className="breadcrumb-item">
            <Link to="/books">Explore Books</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {book.title}
          </li>
        </ol>
      </nav>

      <div className="bn-card p-4 p-lg-5 mb-5">
        <div className="row g-5 align-items-center">
          <div className="col-md-5 text-center">
            <div className="bn-detail-cover p-4 rounded-4">
              <img
                src={book.cover_image || '/covers/default-cover.svg'}
                alt={book.title}
                className="img-fluid rounded-3 shadow"
                style={{ maxHeight: '420px' }}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/covers/default-cover.svg';
                }}
              />
            </div>
          </div>

          <div className="col-md-7">
            <div className="d-flex flex-wrap gap-2 align-items-center mb-2">
              <Link
                to={`/books?category=${encodeURIComponent(book.category)}`}
                className="bn-category-pill"
              >
                {book.category_name}
              </Link>
              {book.is_bestseller && (
                <span
                  className="badge"
                  style={{ backgroundColor: 'var(--bn-orange)', color: 'var(--bn-navy-dark)' }}
                >
                  Bestseller
                </span>
              )}
              {book.is_signed && <span className="badge bg-warning-subtle text-warning-emphasis"><i className="fas fa-pen-nib me-1" />Signed edition</span>}
              <span className="bn-rating ms-auto">
                <i className="fas fa-star me-1" />
                {Number(book.rating).toFixed(1)} / 5.0
              </span>
            </div>

            <h1 className="mb-1">{book.title}</h1>
            <p className="text-muted fs-5 mb-3">by {book.author}</p>

            <div className="d-flex align-items-center gap-3 mb-4">
              <span className="display-6 fw-bold" style={{ color: 'var(--bn-navy)' }}>
                ₹{Number(book.price).toFixed(2)}
              </span>
              <span
                className={`badge px-3 py-2 ${
                  outOfStock ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'
                }`}
              >
                {outOfStock ? 'Out of Stock' : `In Stock (${book.stock} available)`}
              </span>
            </div>

            <p className="text-secondary mb-4" style={{ lineHeight: 1.75 }}>
              {book.description}
            </p>

            <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
              <div className="input-group" style={{ width: '135px' }}>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={outOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  -
                </button>
                <input
                  type="text"
                  className="form-control text-center fw-semibold"
                  value={quantity}
                  readOnly
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={outOfStock || quantity >= book.stock}
                  onClick={() => setQuantity((q) => Math.min(book.stock, q + 1))}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn btn-bn-primary px-4 py-2"
                disabled={outOfStock}
                onClick={() => addToCart(book.id, quantity)}
              >
                <i className="fas fa-cart-plus me-2" />
                {outOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>

              <button
                type="button"
                className={`btn py-2 px-3 ${
                  wishlisted ? 'btn-danger' : 'btn-bn-outline'
                }`}
                onClick={() => toggleWishlist(book)}
              >
                <i className={`${wishlisted ? 'fas' : 'far'} fa-heart me-2`} />
                {wishlisted ? 'In Wishlist' : 'Save to Wishlist'}
              </button>
            </div>

            <div className="row g-3 pt-3 border-top small">
              <div className="col-6 col-sm-3">
                <div className="text-muted">Publisher</div>
                <div className="fw-semibold">{book.publisher}</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="text-muted">Pages</div>
                <div className="fw-semibold">{book.pages} pages</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="text-muted">Language</div>
                <div className="fw-semibold">{book.language} ({book.published_year})</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Books */}
      {book.related_books && book.related_books.length > 0 && (
        <section>
          <h3 className="mb-4">More in {book.category_name}</h3>
          <div className="row g-4">
            {book.related_books.map((rel) => (
              <div className="col-sm-6 col-lg-3" key={rel.id}>
                <BookCard book={rel} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
