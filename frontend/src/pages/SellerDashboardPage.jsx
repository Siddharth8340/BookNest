import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import './SellerDashboardPage.css';

const EMPTY_BOOK_FORM = {
  title: '',
  author: '',
  category: '',
  description: '',
  price: '',
  availability: 'In Stock',
  image_url: '',
  is_signed: false,
};

export default function SellerDashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(location.pathname.includes('/orders') ? 'orders' : 'books');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [bookSearch, setBookSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [bookPage, setBookPage] = useState(1);
  const [bookPageInfo, setBookPageInfo] = useState({ count: 0, total_pages: 1 });

  const [showBookForm, setShowBookForm] = useState(false);
  const [editingBookId, setEditingBookId] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK_FORM);

  const loadSellerData = useCallback(async (page = 1, search = '') => {
    setLoading(true);
    try {
      const [statsRes, booksRes, catsRes, ordersRes] = await Promise.all([
        api.get('/seller/dashboard/'),
        api.get(`/seller/books/?page=${page}&search=${encodeURIComponent(search)}`),
        api.get('/categories/'),
        api.get('/seller/orders/'),
      ]);
      setStats(statsRes.data);
      setBooks(booksRes.data.results || booksRes.data);
      setBookPageInfo({ count: booksRes.data.count ?? booksRes.data.length ?? 0, total_pages: booksRes.data.total_pages ?? 1 });
      setAppliedSearch(search);
      setBookPage(page);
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

  useEffect(() => {
    setActiveTab(location.pathname.includes('/orders') ? 'orders' : 'books');
  }, [location.pathname]);

  useEffect(() => {
    if (location.pathname === '/seller/books/new') {
      setEditingBookId(null);
      setBookForm({ ...EMPTY_BOOK_FORM, category: categories[0]?.name || '' });
      setShowBookForm(true);
      return;
    }
    const editMatch = location.pathname.match(/^\/seller\/books\/(\d+)\/edit$/);
    if (editMatch) {
      const bookId = editMatch[1];
      setEditingBookId(bookId);
      setShowBookForm(true);
      api.get(`/seller/books/${bookId}/`).then(({ data: book }) => {
        setBookForm({
          title: book.title,
          author: book.author,
          category: book.category,
          description: book.description,
          price: book.price,
          availability: book.availability || 'In Stock',
          image_url: book.image_url || '',
          is_signed: Boolean(book.is_signed),
        });
      }).catch(() => showToast('Could not load this book listing.', 'error'));
      return;
    }
    if (location.pathname === '/seller/books') setShowBookForm(false);
  }, [location.pathname]);

  const openAddBook = () => {
    setEditingBookId(null);
    setBookForm({
      ...EMPTY_BOOK_FORM,
      category: categories[0]?.name || '',
    });
    setShowBookForm(true);
    navigate('/seller/books/new');
  };

  const openEditBook = (book) => {
    setEditingBookId(book.id);
    setBookForm({
      title: book.title,
      author: book.author,
      category: book.category,
      description: book.description,
      price: book.price,
      availability: book.availability || 'In Stock',
      image_url: book.image_url || '',
      is_signed: Boolean(book.is_signed),
    });
    setShowBookForm(true);
    navigate(`/seller/books/${book.id}/edit`);
  };

  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!bookForm.cover_file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(bookForm.cover_file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [bookForm.cover_file]);

  const handleSaveBook = async (e) => {
    e.preventDefault();
    try {
      let payload = bookForm;
      let options;
      if (bookForm.cover_file) {
        payload = new FormData();
        Object.entries(bookForm).forEach(([key, value]) => payload.append(key, value));
        options = { headers: { 'Content-Type': 'multipart/form-data' } };
      }
      if (editingBookId) {
        await api.patch(`/seller/books/${editingBookId}/`, payload, options);
        showToast('Book listing updated!', 'success');
      } else {
        await api.post('/seller/books/', payload, options);
        showToast('Book listed in BookNest!', 'success');
      }
      setShowBookForm(false);
      navigate('/seller/books');
      loadSellerData(bookPage, appliedSearch);
    } catch (err) {
      const data = err.response?.data;
      const firstErr =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : 'Could not save book listing.';
      showToast(String(firstErr), 'error');
    }
  };

  const clearBookSearch = () => {
    setBookSearch('');
    if (appliedSearch) loadSellerData(1, '');
  };

  const handleDeleteBook = async (bookId, title) => {
    if (!window.confirm(`Remove "${title}" from your listings?`)) return;
    try {
      await api.delete(`/seller/books/${bookId}/`);
      showToast('Book listing deleted.', 'info');
      loadSellerData(bookPage, appliedSearch);
    } catch {
      showToast('Could not delete book listing.', 'error');
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await api.patch(`/seller/orders/${orderId}/`, { status: newStatus });
      await loadSellerData(bookPage, appliedSearch);
      showToast('Order status updated.', 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not update order status.', 'error');
    }
  };

  if (loading) return <LoadingSpinner message="Loading Seller Hub..." />;

  return (
    <div className="container py-5 fade-in-up bn-seller-dashboard">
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
                <div className="text-muted small">Still to Ship</div>
                <h3 className="mb-0">{stats.pending_orders}</h3>
              </div>
              <div className="bn-stat-icon bg-info-subtle text-info">
                <i className="fas fa-truck-fast" />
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
                <i className="fas fa-indian-rupee-sign" />
              </div>
            </div>
          </div>
        </div>
      )}

      {stats && (
        <div className="row g-4 mb-4">
          <div className="col-lg-7">
            <section className="bn-card p-4 h-100" aria-labelledby="sales-chart-title">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div><span className="bn-seller-kicker">Last 7 days</span><h2 className="h5 mb-0" id="sales-chart-title">Sales overview</h2></div>
                <span className="small text-muted">Daily revenue</span>
              </div>
              <div className="bn-sales-chart" role="img" aria-label="Seven day sales chart">
                {(stats.daily_sales || []).map((day) => {
                  const max = Math.max(1, ...(stats.daily_sales || []).map((entry) => Number(entry.total)));
                  return <div className="bn-sales-day" key={day.date} title={`₹${Number(day.total).toFixed(2)}`}><span className="bn-sales-bar" style={{ height: `${Math.max(4, Number(day.total) / max * 100)}%` }} /><small>{new Date(day.date).toLocaleDateString(undefined, { weekday: 'short' })}</small></div>;
                })}
              </div>
            </section>
          </div>
          <div className="col-lg-5">
            <section className="bn-card p-4 h-100" aria-labelledby="top-books-title">
              <span className="bn-seller-kicker">Reader favorites</span><h2 className="h5 mb-3" id="top-books-title">Top books</h2>
              {(stats.top_books || []).length ? (stats.top_books || []).map((book) => <div className="bn-top-book" key={book.book_title}><span>{book.book_title}</span><strong>{book.units} sold</strong></div>) : <p className="text-muted mb-0">Sales will appear here when orders come in.</p>}
            </section>
          </div>
          <div className="col-lg-5">
            <section className="bn-card p-4 h-100" aria-labelledby="status-breakdown-title">
              <span className="bn-seller-kicker">Fulfillment</span><h2 className="h5 mb-3" id="status-breakdown-title">Items by status</h2>
              {(stats.items_by_status || []).length ? (stats.items_by_status || []).map((row) => <div className="bn-top-book" key={row.status}><span className={`bn-status-dot bn-status-dot-${row.status}`} /> <span className="text-capitalize flex-grow-1">{row.status}</span><strong>{row.items}</strong></div>) : <p className="text-muted mb-0">No items are in fulfillment yet.</p>}
            </section>
          </div>
          <div className="col-12">
            <section className="bn-card p-4" aria-labelledby="ship-list-title"><span className="bn-seller-kicker">Action needed</span><h2 className="h5 mb-3" id="ship-list-title">Still to ship</h2>
              {(stats.still_to_ship || []).length ? (stats.still_to_ship || []).map((order) => <div className="bn-top-book" key={order.id}><span>Order {order.order_number} Â· {order.full_name}</span><strong>{order.items?.filter((item) => item.seller === user?.id && item.status !== 'delivered').length || 0} item(s)</strong></div>) : <p className="text-muted mb-0">You&apos;re all caught up.</p>}
            </section>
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
          <form className="d-flex gap-2 mb-3" role="search" onSubmit={(event) => {
            event.preventDefault();
            loadSellerData(1, bookSearch.trim());
          }}>
            <div className="position-relative flex-grow-1" style={{ minWidth: 0 }}>
              <input className="form-control pe-5 h-100" value={bookSearch}
                onChange={(event) => setBookSearch(event.target.value)}
                placeholder="Search by title, author or category" aria-label="Search by title, author or category" />
              {(bookSearch || appliedSearch) && (
                <button type="button" aria-label="Clear search" title="Clear search"
                  className="btn position-absolute end-0 top-50 translate-middle-y text-secondary"
                  onClick={clearBookSearch}>
                  <i className="fas fa-xmark" aria-hidden="true" />
                </button>
              )}
            </div>
            <button className="btn btn-bn-outline" type="submit">Search</button>
          </form>
          {books.length === 0 && appliedSearch ? (
            <div className="text-center py-5" role="status">
              <i className="fas fa-magnifying-glass fa-2x text-muted mb-3" aria-hidden="true" />
              <h4 className="text-break">No books found for “{appliedSearch}”</h4>
              <button type="button" className="btn btn-bn-outline mt-2" onClick={clearBookSearch}>
                Show all books
              </button>
            </div>
          ) : books.length === 0 ? (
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
                    <th>Availability</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {books.map((book) => (
                    <tr key={book.id}>
                      <td className="fw-semibold"><img className="me-2 rounded" width="36" height="52" src={book.image_url || '/covers/default-cover.svg'} alt="" />{book.title}</td>
                      <td>{book.author}</td>
                      <td>
                      <span className="bn-category-pill">{book.category}</span>
                      </td>
                      <td>₹{Number(book.price).toFixed(2)}</td>
                      <td>
                        <span
                          className={`badge ${
                            book.availability !== 'In Stock'
                              ? 'bg-danger-subtle text-danger'
                              : 'bg-success-subtle text-success'
                          }`}
                        >
                          {book.availability}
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
          {bookPageInfo.count > 0 && (
            <div className="d-flex justify-content-between align-items-center mt-3">
              <small className="text-muted">{bookPageInfo.count} {bookPageInfo.count === 1 ? 'listing' : 'listings'} &middot; Page {bookPage} of {bookPageInfo.total_pages}</small>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-sm btn-bn-outline" disabled={bookPage <= 1} onClick={() => loadSellerData(bookPage - 1, appliedSearch)}>Previous</button>
                <button type="button" className="btn btn-sm btn-bn-outline" disabled={bookPage >= bookPageInfo.total_pages} onClick={() => loadSellerData(bookPage + 1, appliedSearch)}>Next</button>
              </div>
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
                    <th>Book</th>
                    <th>Qty</th>
                    <th>Amount</th>
                    <th>Order Total</th>
                    <th>Buyer / Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.flatMap((ord) => (ord.items || []).filter((item) => item.seller === user?.id).map((item) => (
                    <tr key={item.id}>
                      <td className="fw-semibold">{ord.order_number}</td>
                      <td>{item.book_title}</td>
                      <td>{item.quantity}</td>
                      <td className="small text-muted">
                        ₹{(Number(item.price) * item.quantity).toFixed(2)}
                      </td>
                      <td className="fw-semibold">₹{Number(ord.total_amount).toFixed(2)}</td>
                      <td>
                        {ord.full_name}<div className="small text-muted">{new Date(ord.created_at).toLocaleDateString()}</div>
                      </td>
                      <td>
                        <div className="mb-1"><StatusBadge status={item.status} /></div>
                        {item.status === 'placed' && <button type="button" className="btn btn-sm btn-bn-outline" onClick={() => handleOrderStatusChange(item.id, 'shipped')}>Mark shipped</button>}
                        {item.status === 'shipped' && <button type="button" className="btn btn-sm btn-bn-outline" onClick={() => handleOrderStatusChange(item.id, 'delivered')}>Mark delivered</button>}
                      </td>
                    </tr>
                  )))}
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
                  onClick={() => { setShowBookForm(false); navigate('/seller/books'); }}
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
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Price *</label>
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
                      <label className="form-label small fw-semibold">Availability *</label>
                      <select className="form-select" value={bookForm.availability} onChange={(e) => setBookForm({ ...bookForm, availability: e.target.value })} required>
                        <option value="In Stock">In Stock</option>
                        <option value="Out of Stock">Out of Stock</option>
                      </select>
                    </div>
                    <div className="col-12">
                      <div className="d-flex flex-column flex-sm-row align-items-center gap-3 p-3 rounded-4 bg-success-subtle">
                        <img key={preview || bookForm.image_url}
                          src={preview || bookForm.image_url || '/covers/default-cover.svg'}
                          alt="Book cover preview" width="105" height="155"
                          className="object-fit-contain shadow rounded bg-white"
                          referrerPolicy="no-referrer"
                          onError={(event) => { event.currentTarget.src = '/covers/default-cover.svg'; }}
                        />
                        <div className="w-100" style={{ minWidth: 0 }}>
                          <label htmlFor="cover-file" className="form-label fw-semibold">Book cover</label>
                          <input id="cover-file" className="form-control" type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event) => {
                              const file = event.target.files[0];
                              event.target.value = '';
                              if (!file) return;
                              if (file.size > 5 * 1024 * 1024) {
                                showToast('Choose a cover under 5 MB.', 'error');
                                return;
                              }
                              setBookForm({ ...bookForm, cover_file: file });
                            }}
                          />
                          <div className="form-text">JPEG, PNG or WebP up to 5 MB</div>
                          {bookForm.cover_file ? (
                            <button type="button" className="btn btn-link p-0 text-danger text-break"
                              onClick={() => {
                                const next = { ...bookForm };
                                delete next.cover_file;
                                setBookForm(next);
                              }}>
                              Remove {bookForm.cover_file.name}
                            </button>
                          ) : (
                            <>
                              <label htmlFor="cover-url" className="form-label small mt-2">Or paste an image address</label>
                              <input id="cover-url" className="form-control" placeholder="https://"
                                value={bookForm.image_url}
                                onChange={(event) => setBookForm({ ...bookForm, image_url: event.target.value })}
                              />
                            </>
                          )}
                        </div>
                      </div>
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
                    <div className="col-12">
                      <label className="form-check d-flex align-items-center gap-2 p-3 rounded-3 border">
                        <input
                          type="checkbox"
                          className="form-check-input mt-0"
                          checked={Boolean(bookForm.is_signed)}
                          onChange={(e) => setBookForm({ ...bookForm, is_signed: e.target.checked })}
                        />
                        <span><strong>Signed edition</strong><small className="d-block text-muted">Only visible to signed-in readers.</small></span>
                      </label>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => { setShowBookForm(false); navigate('/seller/books'); }}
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
