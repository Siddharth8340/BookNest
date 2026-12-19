import { Link } from 'react-router-dom';
import './CategoryCard.css';

export default function CategoryCard({ category }) {
  return (
    <Link to={`/books?category=${encodeURIComponent(category.name)}`} className="d-block h-100">
      <div className="bn-category-card bn-category-card-ui">
        <div>
          <div className="d-flex align-items-center justify-content-between">
            <div className="bn-category-icon">
              <i className={`fas ${category.icon || 'fa-book'}`} />
            </div>
            <span className="bn-category-pill">
              {category.book_count ?? 0} {category.book_count === 1 ? 'Book' : 'Books'}
            </span>
          </div>
          <h5 className="mb-2">{category.name}</h5>
          <p className="text-muted small mb-3">
            {category.description || 'Explore curated titles in this genre.'}
          </p>
        </div>
        <div className="fw-semibold small" style={{ color: 'var(--bn-navy)' }}>
          Browse Collection <i className="fas fa-arrow-right ms-1" />
        </div>
      </div>
    </Link>
  );
}
