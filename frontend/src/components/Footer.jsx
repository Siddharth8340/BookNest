import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="bn-footer bn-footer-ui" id="contact">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="bn-brand-icon">
                <i className="fas fa-book-open" />
              </span>
              <h4 className="mb-0 text-white">BookNest</h4>
            </div>
            <p className="small text-light opacity-75 mb-3">
              Your smart book discovery & online bookstore. Curated reads across
              technology, fiction, self-growth, finance, and science delivered right
              to your doorstep.
            </p>
            <div className="d-flex gap-3 fs-5">
              <a href="#contact" aria-label="Twitter">
                <i className="fab fa-twitter" />
              </a>
              <a href="#contact" aria-label="Instagram">
                <i className="fab fa-instagram" />
              </a>
              <a href="#contact" aria-label="LinkedIn">
                <i className="fab fa-linkedin" />
              </a>
              <a href="#contact" aria-label="GitHub">
                <i className="fab fa-github" />
              </a>
            </div>
          </div>

          <div className="col-6 col-lg-2">
            <h6 className="mb-3">Explore</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/books">Explore Books</Link>
              </li>
              <li>
                <Link to="/categories">Categories</Link>
              </li>
              <li>
                <Link to="/books?bestseller=true">Bestsellers</Link>
              </li>
            </ul>
          </div>

          <div className="col-6 col-lg-3">
            <h6 className="mb-3">Reader Account</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li>
                <Link to="/profile">My Profile</Link>
              </li>
              <li>
                <Link to="/wishlist">My Wishlist</Link>
              </li>
              <li>
                <Link to="/cart">Shopping Cart</Link>
              </li>
              <li>
                <Link to="/orders">Order History</Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3">
            <h6 className="mb-3">Contact Us</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small opacity-75">
              <li>
                <i className="fas fa-envelope me-2 text-warning" />
                support@booknest.local
              </li>
              <li>
                <i className="fas fa-phone me-2 text-warning" />
                +1 (555) 234-8910
              </li>
              <li>
                <i className="fas fa-location-dot me-2 text-warning" />
                42 Knowledge Lane, Literary District
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-4 d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 small opacity-75">
          <span>&copy; {new Date().getFullYear()} BookNest Bookstore. All rights reserved.</span>
          <span>Built with React, Django REST Framework &amp; SQLite</span>
        </div>
      </div>
    </footer>
  );
}
