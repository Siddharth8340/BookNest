import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import './Navbar.css';

function Navbar() {
  const { user, isAuthenticated, isAdmin, isSeller, logout } = useAuth();
  const { cart, resetLocalCart } = useCart();
  const { wishlistItems } = useWishlist();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const closeMenus = () => {
    setDropdownOpen(false);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    closeMenus();
    await logout();
    resetLocalCart();
    showToast('You have been logged out.', 'info');
    navigate('/', { replace: true });
  };

  return (
    <nav className={`navbar navbar-expand-lg bn-navbar py-2 ${isLoginPage ? "bn-navbar-login" : ""}`}>
      <div className="container">
        <Link className="navbar-brand bn-brand" to="/" onClick={closeMenus}>
          <span className="bn-brand-icon">
            <i className="fas fa-book-open" />
          </span>
          <span>BookNest</span>
        </Link>

        {isLoginPage && (
          <Link className="bn-visitor-link ms-auto" to="/books">
            <i className="fas fa-arrow-left me-2" />Browse books as visitor
          </Link>
        )}

        <button
          className="navbar-toggler border-0"
          type="button"
          aria-controls="booknestNavbar"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div
          className={`collapse navbar-collapse ${mobileOpen ? 'show' : ''}`}
          id="booknestNavbar"
        >
          <ul className="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-1">
            {isAuthenticated && (
              <li className="nav-item">
                <NavLink className="nav-link bn-nav-link" to="/orders" onClick={closeMenus}>
                  My Orders
                </NavLink>
              </li>
            )}            <li className="nav-item">
              <NavLink className="nav-link bn-nav-link" to="/" end onClick={closeMenus}>
                Home
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link bn-nav-link" to="/books" onClick={closeMenus}>
                Explore Books
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                className="nav-link bn-nav-link"
                to="/categories"
                onClick={closeMenus}
              >
                Categories
              </NavLink>
            </li>
            <li className="nav-item">
              <a className="nav-link bn-nav-link" href="/#about" onClick={closeMenus}>
                About
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link bn-nav-link" href="/#contact" onClick={closeMenus}>
                Contact
              </a>
            </li>
            {isAuthenticated && isSeller && (
              <li className="nav-item">
                <NavLink
                  className="nav-link bn-nav-link fw-semibold"
                  to="/seller"
                  onClick={closeMenus}
                >
                  <i className="fas fa-store me-1 text-warning" />
                  Seller Hub
                </NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Link
              to="/wishlist"
              className="bn-icon-btn"
              title="Wishlist"
              aria-label="Wishlist"
              onClick={closeMenus}
            >
              <i className="far fa-heart" />
              {wishlistItems.length > 0 && (
                <span className="bn-badge-count">{wishlistItems.length}</span>
              )}
            </Link>

            <Link
              to="/cart"
              className="bn-icon-btn me-1"
              title="Shopping Cart"
              aria-label="Shopping Cart"
              onClick={closeMenus}
            >
              <i className="fas fa-shopping-bag" />
              {cart.total_items > 0 && (
                <span className="bn-badge-count">{cart.total_items}</span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="d-flex align-items-center gap-2">
                <div className="dropdown position-relative" ref={dropdownRef}>
                  <button
                    className="btn btn-bn-primary btn-sm dropdown-toggle d-flex align-items-center gap-2"
                    type="button"
                    aria-expanded={dropdownOpen}
                    onClick={() => setDropdownOpen((prev) => !prev)}
                  >
                    <i className="fas fa-user-circle" />
                    <span>{user?.first_name || user?.username}</span>
                  </button>
                  <ul
                    className={`dropdown-menu dropdown-menu-end shadow border-0 mt-2 ${
                      dropdownOpen ? 'show' : ''
                    }`}
                    style={dropdownOpen ? { right: 0, left: 'auto', display: 'block' } : undefined}
                  >
                    <li className="px-3 py-1">
                      <span
                        className={`badge ${
                          isAdmin
                            ? 'bg-warning text-dark'
                            : isSeller
                            ? 'bg-info text-dark'
                            : 'bg-secondary'
                        }`}
                      >
                        {isAdmin ? 'Admin' : isSeller ? 'Seller Account' : 'Reader Account'}
                      </span>
                    </li>
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <Link
                        className="dropdown-item py-2"
                        to="/profile"
                        onClick={closeMenus}
                      >
                        <i className="fas fa-id-card me-2 text-muted" />
                        My Profile
                      </Link>
                    </li>
                    <li>
                      <Link
                        className="dropdown-item py-2"
                        to="/orders"
                        onClick={closeMenus}
                      >
                        <i className="fas fa-box me-2 text-muted" />
                        Order History
                      </Link>
                    </li>
                    <li>
                      <Link
                        className="dropdown-item py-2"
                        to="/wishlist"
                        onClick={closeMenus}
                      >
                        <i className="fas fa-heart me-2 text-muted" />
                        Wishlist
                      </Link>
                    </li>
                    {isSeller && (
                      <li>
                        <Link
                          className="dropdown-item py-2 fw-semibold"
                          style={{ color: 'var(--bn-navy)' }}
                          to="/seller"
                          onClick={closeMenus}
                        >
                          <i className="fas fa-store me-2 text-warning" />
                          Seller Dashboard
                        </Link>
                      </li>
                    )}
                    {isAdmin && (
                      <li>
                        <Link
                          className="dropdown-item py-2 fw-semibold"
                          style={{ color: 'var(--bn-navy)' }}
                          to="/admin"
                          onClick={closeMenus}
                        >
                          <i className="fas fa-shield-halved me-2 text-warning" />
                          Admin Dashboard
                        </Link>
                      </li>
                    )}
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <button
                        type="button"
                        className="dropdown-item py-2 text-danger"
                        onClick={handleLogout}
                      >
                        <i className="fas fa-sign-out-alt me-2" />
                        Logout
                      </button>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={handleLogout}
                  title="Logout"
                >
                  <i className="fas fa-sign-out-alt me-1" />
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-bn-outline btn-sm"
                  onClick={closeMenus}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-bn-accent btn-sm"
                  onClick={closeMenus}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
