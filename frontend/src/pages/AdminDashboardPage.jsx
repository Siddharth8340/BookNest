import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import './AdminDashboardPage.css';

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

const EMPTY_CATEGORY_FORM = {
  name: '',
  description: '',
  icon: 'fa-book',
};

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);

  // Book Form Modal State
  const [showBookForm, setShowBookForm] = useState(false);
  const [editingBookId, setEditingBookId] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK_FORM);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState(null);
  const [catForm, setCatForm] = useState(EMPTY_CATEGORY_FORM);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, booksRes, catsRes, ordersRes, usersRes] = await Promise.all([
        api.get('/dashboard/'),
        api.get('/admin/books/'),
        api.get('/admin/categories/'),
        api.get('/admin/orders/'),
        api.get('/admin/users/'),
      ]);
      setStats(statsRes.data);
      setBooks(booksRes.data);
      setCategories(catsRes.data);
      setOrders(ordersRes.data);
      setUsers(usersRes.data);
    } catch {
      showToast('Failed to load admin dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // --- Book CRUD ---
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
        await api.put(`/admin/books/${editingBookId}/`, bookForm);
        showToast('Book updated successfully!', 'success');
      } else {
        await api.post('/admin/books/', bookForm);
        showToast('New book added successfully!', 'success');
      }
      setShowBookForm(false);
      loadDashboardData();
    } catch (err) {
      const data = err.response?.data;
      const firstErr =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : 'Could not save book.';
      showToast(String(firstErr), 'error');
    }
  };

  const handleDeleteBook = async (bookId, title) => {
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    try {
      await api.delete(`/admin/books/${bookId}/`);
      showToast('Book deleted.', 'info');
      loadDashboardData();
    } catch {
      showToast('Could not delete book.', 'error');
    }
  };

  // --- Category CRUD ---
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCatId) {
        await api.put(`/admin/categories/${editingCatId}/`, catForm);
        showToast('Category updated!', 'success');
      } else {
        await api.post('/admin/categories/', catForm);
        showToast('Category created!', 'success');
      }
      setEditingCatId(null);
      setCatForm(EMPTY_CATEGORY_FORM);
      loadDashboardData();
    } catch (err) {
      const msg =
        err.response?.data?.name?.[0] ||
        err.response?.data?.detail ||
        'Could not save category.';
      showToast(msg, 'error');
    }
  };

  const handleDeleteCategory = async (catId, name) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${catId}/`);
      showToast('Category deleted.', 'info');
      loadDashboardData();
    } catch (err) {
      showToast(
        err.response?.data?.detail || 'Could not delete category.',
        'error'
      );
    }
  };

  // --- Order Status Update ---
  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await api.put(`/admin/orders/${orderId}/`, { status: newStatus });
      showToast(`Order status updated to ${newStatus}.`, 'success');
      loadDashboardData();
    } catch {
      showToast('Could not update order status.', 'error');
    }
  };

  // --- User Management ---
  const handleToggleUserFlag = async (userObj, field) => {
    try {
      await api.patch(`/admin/users/${userObj.id}/`, {
        [field]: !userObj[field],
      });
      showToast('User permissions updated.', 'success');
      loadDashboardData();
    } catch (err) {
      showToast(
        err.response?.data?.detail || 'Could not update user.',
        'error'
      );
    }
  };

  if (loading) return <LoadingSpinner message="Loading Admin Dashboard..." />;

  return (
    <div className="container py-5 fade-in-up bn-admin-dashboard">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <span className="badge bg-warning text-dark mb-1">Admin Control Center</span>
          <h1 className="mb-0">BookNest Management Dashboard</h1>
        </div>
        <button type="button" className="btn btn-bn-accent" onClick={openAddBook}>
          <i className="fas fa-plus me-2" /> Add New Book
        </button>
      </div>

      {/* Navigation Tabs */}
      <ul className="nav nav-pills gap-2 mb-4 flex-wrap">
        {[
          { key: 'overview', label: 'Overview', icon: 'fa-chart-pie' },
          { key: 'books', label: `Books (${books.length})`, icon: 'fa-book' },
          { key: 'categories', label: `Categories (${categories.length})`, icon: 'fa-tags' },
          { key: 'orders', label: `Orders (${orders.length})`, icon: 'fa-box' },
          { key: 'users', label: `Users (${users.length})`, icon: 'fa-users' },
        ].map((tab) => (
          <li className="nav-item" key={tab.key}>
            <button
              type="button"
              className={`nav-link fw-semibold ${
                activeTab === tab.key ? 'active' : 'bg-white text-dark border'
              }`}
              style={
                activeTab === tab.key
                  ? { backgroundColor: 'var(--bn-navy)', color: '#fff' }
                  : {}
              }
              onClick={() => setActiveTab(tab.key)}
            >
              <i className={`fas ${tab.icon} me-2`} />
              {tab.label}
            </button>
          </li>
        ))}
      </ul>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && stats && (
        <div>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-lg-3">
              <div className="bn-stat-card d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small">Total Books</div>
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
                  <div className="text-muted small">Total Users</div>
                  <h3 className="mb-0">{stats.total_users}</h3>
                </div>
                <div className="bn-stat-icon bg-info-subtle text-info">
                  <i className="fas fa-users" />
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="bn-stat-card d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small">Total Orders</div>
                  <h3 className="mb-0">{stats.total_orders}</h3>
                </div>
                <div className="bn-stat-icon bg-warning-subtle text-warning">
                  <i className="fas fa-shopping-bag" />
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="bn-stat-card d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small">Total Sales</div>
                  <h3 className="mb-0">₹{Number(stats.total_sales).toFixed(2)}</h3>
                </div>
                <div className="bn-stat-icon bg-success-subtle text-success">
                  <i className="fas fa-dollar-sign" />
                </div>
              </div>
            </div>
          </div>

          <div className="bn-card p-4">
            <h5 className="mb-3">Recent Customer Orders</h5>
            {stats.recent_orders.length === 0 ? (
              <p className="text-muted mb-0">No orders placed yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recent_orders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="fw-semibold">{ord.order_number}</td>
                        <td>{ord.full_name}</td>
                        <td className="small text-muted">
                          {new Date(ord.created_at).toLocaleDateString()}
                        </td>
                        <td className="fw-semibold">₹{Number(ord.total_amount).toFixed(2)}</td>
                        <td>
                          <span className="badge bg-secondary">{ord.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOOKS TAB */}
      {activeTab === 'books' && (
        <div className="bn-card p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0">Manage Books</h5>
            <button type="button" className="btn btn-bn-primary btn-sm" onClick={openAddBook}>
              <i className="fas fa-plus me-1" /> Add Book
            </button>
          </div>
          <div className="table-responsive">
            <table className="table align-middle">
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
                          book.stock <= 5 ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'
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
        </div>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="bn-card p-4">
              <h5 className="mb-3">
                {editingCatId ? 'Edit Category' : 'Add New Category'}
              </h5>
              <form onSubmit={handleSaveCategory}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Category Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">
                    Font Awesome Icon Class
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. fa-book, fa-atom, fa-code"
                    value={catForm.icon}
                    onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Description</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    value={catForm.description}
                    onChange={(e) =>
                      setCatForm({ ...catForm, description: e.target.value })
                    }
                  />
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-bn-primary flex-grow-1">
                    {editingCatId ? 'Update Category' : 'Create Category'}
                  </button>
                  {editingCatId && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => {
                        setEditingCatId(null);
                        setCatForm(EMPTY_CATEGORY_FORM);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          <div className="col-lg-8">
            <div className="bn-card p-4">
              <h5 className="mb-3">All Categories</h5>
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Name</th>
                      <th>Slug</th>
                      <th>Books</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.id}>
                        <td className="fw-semibold">
                          <i className={`fas ${cat.icon || 'fa-book'} me-2 text-muted`} />
                          {cat.name}
                        </td>
                        <td className="small text-muted">{cat.slug}</td>
                        <td>{cat.book_count}</td>
                        <td className="text-end text-nowrap">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setCatForm({
                                name: cat.name,
                                description: cat.description || '',
                                icon: cat.icon || 'fa-book',
                              });
                            }}
                          >
                            <i className="fas fa-edit" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteCategory(cat.id, cat.name)}
                          >
                            <i className="fas fa-trash" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="bn-card p-4">
          <h5 className="mb-3">Manage Customer Orders</h5>
          {orders.length === 0 ? (
            <p className="text-muted mb-0">No customer orders yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="fw-semibold">{ord.order_number}</td>
                      <td>
                        <div>{ord.full_name}</div>
                        <small className="text-muted">@{ord.username}</small>
                      </td>
                      <td className="small">{ord.items.length} item(s)</td>
                      <td className="fw-semibold">₹{Number(ord.total_amount).toFixed(2)}</td>
                      <td className="small">{ord.payment_method}</td>
                      <td style={{ minWidth: '150px' }}>
                        <select
                          className="form-select form-select-sm"
                          value={ord.status}
                          onChange={(e) =>
                            handleOrderStatusChange(ord.id, e.target.value)
                          }
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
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

      {/* USERS TAB */}
      {activeTab === 'users' && (
        <div className="bn-card p-4">
          <h5 className="mb-3">Manage Registered Users</h5>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Username</th>
                  <th>Name &amp; Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id}>
                      <td className="fw-semibold">@{u.username}</td>
                      <td>
                        <div>
                          {`${u.first_name || ''} ${u.last_name || ''}`.trim() || '—'}
                        </div>
                        <small className="text-muted">{u.email}</small>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            u.is_staff ? 'bg-warning text-dark' : 'bg-secondary'
                          }`}
                        >
                          {u.is_staff ? 'Admin' : 'Reader'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            u.is_active ? 'bg-success' : 'bg-danger'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary me-2"
                          disabled={isSelf}
                          onClick={() => handleToggleUserFlag(u, 'is_staff')}
                        >
                          {u.is_staff ? 'Revoke Admin' : 'Make Admin'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={isSelf}
                          onClick={() => handleToggleUserFlag(u, 'is_active')}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BOOK FORM MODAL */}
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
                  {editingBookId ? 'Edit Book' : 'Add New Book'}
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
                    <div className="col-md-4">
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
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Publisher</label>
                      <input
                        type="text"
                        className="form-control"
                        value={bookForm.publisher}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, publisher: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Rating (0 - 5)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        className="form-control"
                        value={bookForm.rating}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, rating: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-12">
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
                    <div className="col-12 d-flex gap-4">
                      <div className="form-check">
                        <input
                          id="isFeaturedCheck"
                          type="checkbox"
                          className="form-check-input"
                          checked={bookForm.is_featured}
                          onChange={(e) =>
                            setBookForm({ ...bookForm, is_featured: e.target.checked })
                          }
                        />
                        <label htmlFor="isFeaturedCheck" className="form-check-label small">
                          Featured Book
                        </label>
                      </div>
                      <div className="form-check">
                        <input
                          id="isBestsellerCheck"
                          type="checkbox"
                          className="form-check-input"
                          checked={bookForm.is_bestseller}
                          onChange={(e) =>
                            setBookForm({
                              ...bookForm,
                              is_bestseller: e.target.checked,
                            })
                          }
                        />
                        <label htmlFor="isBestsellerCheck" className="form-check-label small">
                          Bestseller
                        </label>
                      </div>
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
                    {editingBookId ? 'Save Changes' : 'Create Book'}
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
