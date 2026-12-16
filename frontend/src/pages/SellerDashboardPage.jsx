import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const EMPTY_BOOK_FORM = {
  title: '',
  author: '',
  category: '',
  description: '',
  price: '',
  stock: 10,
  isbn: '',
  publisher: 'BookNest Press',
  published_year: 2024,
  pages: 250,
  language: 'English',
  cover_image: '/covers/default-cover.svg',
  rating: '4.5',
  is_featured: false,
  is_bestseller: false,
};

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('books');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);

  const [showBookForm, setShowBookForm] = useState(false);
  const [editingBookId, setEditingBookId] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK_FORM);

  const loadSellerData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, booksRes, catsRes, ordersRes] = await Promise.all([
        api.get('/seller/dashboard/'),
        api.get('/seller/books/'),
        api.get('/categories/'),
        api.get('/seller/orders/'),
      ]);
      setStats(statsRes.data);
      setBooks(booksRes.data);
      setCategories(catsRes.data);
      setOrders(ordersRes.data);
    } catch {
      showToast('Failed to load seller dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSellerData();
  }, [loadSellerData]);

  const openAddBook = () => {
    setEditingBookId(null);
    setBookForm({
      ...EMPTY_BOOK_FORM,
      category: categories[0]?.id || '',
    });
    setShowBookForm(true);
  };

  const openEditBook = (book) => {
    setEditingBookId(book.id);
    setBookForm({
      title: book.title,
      author: book.author,
      category: book.category,
      description: book.description,
      price: book.price,
      stock: book.stock,
      isbn: book.isbn,
      publisher: book.publisher || '',
      published_year: book.published_year || 2024,
      pages: book.pages || 250,
      language: book.language || 'English',
      cover_image: book.cover_image || '/covers/default-cover.svg',
      rating: book.rating || '4.5',
      is_featured: Boolean(book.is_featured),
      is_bestseller: Boolean(book.is_bestseller),
    });
    setShowBookForm(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    try {
      if (editingBookId) {
        await api.put(`/seller/books/${editingBookId}/`, bookForm);
        showToast('Book listing updated!', 'success');
      } else {
        await api.post('/seller/books/', bookForm);
        showToast('Book listed in BookNest!', 'success');
      }
      setShowBookForm(false);
      loadSellerData();
    } catch (err) {
      const data = err.response?.data;
      const firstErr =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : 'Could not save book listing.';
      showToast(String(firstErr), 'error');
    }
  };

  const handleDeleteBook = async (bookId, title) => {
    if (!window.confirm(`Remove "${title}" from your listings?`)) return;
    try {
      await api.delete(`/seller/books/${bookId}/`);
      showToast('Book listing deleted.', 'info');
      loadSellerData();
    } catch {
      showToast('Could not delete book listing.', 'error');
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      const response = await api.patch(`/seller/orders/${orderId}/`, { status: newStatus });
      setOrders((currentOrders) =>
        currentOrders.map((order) => order.id === orderId ? response.data : order)
      );
      showToast('Order status updated.', 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not update order status.', 'error');
    }
  };

  if (loading) return <LoadingSpinner message="Loading Seller Hub..." />;

  return (
    <div className="container py-5 fade-in-up">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <span
            className="badge mb-1 px-3 py-1"
            style={{ backgroundColor: 'var(--bn-orange)', color: 'var(--bn-navy-dark)' }}
          >
            <i className="fas fa-store me-1" /> Seller Portal
          </span>
          <h1 className="mb-0">
            {user?.store_name || `${user?.first_name || user?.username}'s Bookstore`}
          </h1>
        </div>
        <button type="button" className="btn btn-bn-accent" onClick={openAddBook}>
          <i className="fas fa-plus me-2" /> List New Book
        </button>
      </div>

      {/* Seller Stats */}
      {stats && (
        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-lg-3">
            <div className="bn-stat-card d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Listed Books</div>
                <h3 className="mb-0">{stats.total_books}</h3>
              </div>
              <div className="bn-stat-icon bg-primary-subtle text-primary">
                <i className="fas fa-book" />
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="bn-stat-card d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Inventory Units</div>
                <h3 className="mb-0">{stats.total_stock}</h3>
              </div>
              <div className="bn-stat-icon bg-info-subtle text-info">
                <i className="fas fa-boxes-stacked" />
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="bn-stat-card d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Copies Sold</div>
                <h3 className="mb-0">{stats.units_sold}</h3>
              </div>
              <div className="bn-stat-icon bg-warning-subtle text-warning">
                <i className="fas fa-truck-fast" />
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="bn-stat-card d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Total Revenue</div>
                <h3 className="mb-0">₹{Number(stats.total_revenue).toFixed(2)}</h3>
              </div>
              <div className="bn-stat-icon bg-success-subtle text-success">
                <i className="fas fa-dollar-sign" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <ul className="nav nav-pills gap-2 mb-4">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link fw-semibold ${
              activeTab === 'books' ? 'active' : 'bg-white text-dark border'
            }`}
            style={
              activeTab === 'books'
                ? { backgroundColor: 'var(--bn-navy)', color: '#fff' }
                : {}
            }
            onClick={() => setActiveTab('books')}
          >
            <i className="fas fa-book me-2" />
            My Listed Books ({books.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link fw-semibold ${
              activeTab === 'orders' ? 'active' : 'bg-white text-dark border'
            }`}
            style={
              activeTab === 'orders'
                ? { backgroundColor: 'var(--bn-navy)', color: '#fff' }
                : {}
            }
            onClick={() => setActiveTab('orders')}
          >
            <i className="fas fa-receipt me-2" />
            Orders for My Books ({orders.length})
          </button>
        </li>
      </ul>

      {/* Books Table */}
      {activeTab === 'books' && (
        <div className="bn-card p-4">
          {books.length === 0 ? (
            <div className="text-center py-5">
              <i className="fas fa-book-medical fa-3x text-muted mb-3" />
              <h4>No books listed yet</h4>
              <p className="text-muted mb-4">
                Start selling on BookNest by adding your first book listing.
              </p>
              <button type="button" className="btn btn-bn-primary" onClick={openAddBook}>
                List Your First Book
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {books.map((book) => (
                    <tr key={book.id}>
                      <td className="fw-semibold">{book.title}</td>
                      <td>{book.author}</td>
                      <td>
                        <span className="bn-category-pill">{book.category_name}</span>
                      </td>
                      <td>₹{Number(book.price).toFixed(2)}</td>
                      <td>
                        <span
                          className={`badge ${
                            book.stock <= 5
                              ? 'bg-danger-subtle text-danger'
                              : 'bg-success-subtle text-success'
                          }`}
                        >
                          {book.stock}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => openEditBook(book)}
                        >
                          <i className="fas fa-edit" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDeleteBook(book.id, book.title)}
                        >
                          <i className="fas fa-trash" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Seller Orders Table */}
      {activeTab === 'orders' && (
        <div className="bn-card p-4">
          {orders.length === 0 ? (
            <p className="text-muted mb-0">No buyers have ordered your books yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Order #</th>
                    <th>Buyer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="fw-semibold">{ord.order_number}</td>
                      <td>{ord.full_name}</td>
                      <td className="small text-muted">
                        {new Date(ord.created_at).toLocaleDateString()}
                      </td>
                      <td className="fw-semibold">₹{Number(ord.total_amount).toFixed(2)}</td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          value={ord.status}
                          onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                          aria-label={`Status for order ${ord.order_number}`}
                        >
                          {['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((statusOption) => (
                            <option key={statusOption} value={statusOption}>{statusOption}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Book Modal */}
      {showBookForm && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 30, 56, 0.55)' }}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingBookId ? 'Edit Book Listing' : 'List a New Book'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowBookForm(false)}
                />
              </div>
              <form onSubmit={handleSaveBook}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Title *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={bookForm.title}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, title: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Author *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={bookForm.author}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, author: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Category *</label>
                      <select
                        className="form-select"
                        value={bookForm.category}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, category: e.target.value })
                        }
                        required
                      >
                        <option value="">Select Category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Price ($) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="form-control"
                        value={bookForm.price}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, price: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Stock *</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={bookForm.stock}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, stock: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">ISBN *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={bookForm.isbn}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, isbn: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Cover Image URL</label>
                      <input
                        type="text"
                        className="form-control"
                        value={bookForm.cover_image}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, cover_image: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Description *</label>
                      <textarea
                        rows="3"
                        className="form-control"
                        value={bookForm.description}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, description: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowBookForm(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-bn-primary">
                    {editingBookId ? 'Save Changes' : 'Publish Listing'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
