import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import BookCard from '../components/BookCard';
import SearchBar from '../components/SearchBar';
import LoadingSpinner from '../components/LoadingSpinner';
import SignedBooksStrip from '../components/SignedBooksStrip';
import Pagination from '../components/Pagination';
import '../components/FilterPanel.css';
import './ExploreBooksPage.css';

export default function ExploreBooksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageInfo, setPageInfo] = useState({ page: 1, totalPages: 1, count: 0 });

  const searchQuery = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || '';
  const featuredOnly = searchParams.get('featured') === 'true';
  const bestsellerOnly = searchParams.get('bestseller') === 'true';
  const ordering = searchParams.get('ordering') || '-created_at';
  const author = searchParams.get('author') || '';
  const rating = searchParams.get('rating') || '';
  const page = searchParams.get('page') || '1';

  useEffect(() => {
    api
      .get('/categories/')
      .then((res) => setCategories(res.data))
      .catch((err) => console.error('Category fetch error:', err));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (selectedCategory) params.set('category', selectedCategory);
    if (featuredOnly) params.set('featured', 'true');
    if (bestsellerOnly) params.set('bestseller', 'true');
    if (ordering) params.set('ordering', ordering);
    if (author) params.set('author', author);
    if (rating) params.set('rating', rating);
    params.set('page', page);
    params.set('page_size', '12');

    api
      .get(`/books/?${params.toString()}`)
      .then((res) => {
        if (active) {
          setBooks(res.data.results || res.data);
          setPageInfo({ page: res.data.current_page || Number(page), totalPages: res.data.total_pages || 1, count: res.data.count ?? res.data.length ?? 0 });
        }
      })
      .catch((err) => console.error('Books fetch error:', err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategory, featuredOnly, bestsellerOnly, ordering, author, rating, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (key !== 'page') next.delete('page');
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="container py-5 fade-in-up bn-explore">
      <div className="mb-4 bn-explore-heading">
        <h1 className="mb-1">Explore Our Book Collection</h1>
        <p className="text-muted mb-0">
          Search across genres, authors, and curated editions
        </p>
      </div>

      <SignedBooksStrip />

      {/* Search and Filter Controls */}
      <div className="bn-card bn-filter-panel p-3 p-md-4 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-lg-4">
            <SearchBar
              key={searchQuery}
              initialValue={searchQuery}
              onSearch={(val) => updateFilter('search', val)}
            />
          </div>
          <div className="col-sm-6 col-lg-2">
            <select
              className="form-select py-2"
              value={selectedCategory}
              onChange={(e) => updateFilter('category', e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name} ({cat.book_count})
                </option>
              ))}
            </select>
          </div>
          {/* <div className="col-sm-6 col-lg-2">
            <input
              className="form-control py-2"
              value={author}
              onChange={(e) => updateFilter('author', e.target.value)}
              placeholder="Filter by author"
              aria-label="Filter by author"
            />
          </div> */}
          <div className="col-sm-6 col-lg-2">
            <select className="form-select py-2" value={rating} onChange={(e) => updateFilter('rating', e.target.value)} aria-label="Minimum rating">
              <option value="">Any rating</option>
              <option value="4">4 stars &amp; up</option>
              <option value="4.5">4.5 stars &amp; up</option>
              <option value="5">5 stars</option>
            </select>
          </div>
          <div className="col-sm-6 col-lg-2">
            <select
              className="form-select py-2"
              value={ordering}
              onChange={(e) => updateFilter('ordering', e.target.value)}
              aria-label="Sort books"
            >
              <option value="-created_at">Newest Arrivals</option>
              <option value="price">Price: Low to High</option>
              <option value="-price">Price: High to Low</option>
              <option value="-rating">Highest Rated</option>
              <option value="title">Title: A to Z</option>
            </select>
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mt-3 pt-3 border-top">
          <button
            type="button"
            className={`btn btn-sm ${
              featuredOnly ? 'btn-bn-primary' : 'btn-outline-secondary'
            }`}
            onClick={() => updateFilter('featured', featuredOnly ? '' : 'true')}
          >
            <i className="fas fa-sparkles me-1" /> Featured
          </button>
          <button
            type="button"
            className={`btn btn-sm ${
              bestsellerOnly ? 'btn-bn-accent' : 'btn-outline-secondary'
            }`}
            onClick={() => updateFilter('bestseller', bestsellerOnly ? '' : 'true')}
          >
            <i className="fas fa-fire me-1" /> Bestsellers
          </button>

          {(searchQuery || selectedCategory || featuredOnly || bestsellerOnly || author || rating) && (
            <button
              type="button"
              className="btn btn-sm btn-link text-danger text-decoration-none ms-auto"
              onClick={resetFilters}
            >
              <i className="fas fa-rotate-left me-1" /> Clear All Filters
            </button>
          )}
        </div>
      </div>

      {/* Book Grid */}
      {loading ? (
        <LoadingSpinner message="Searching our shelves..." />
      ) : books.length === 0 ? (
        <div className="bn-card p-5 text-center">
          <i className="fas fa-book-open fa-3x text-muted mb-3" />
          <h4>No books matched your filters</h4>
          <p className="text-muted mb-4">
            Try clearing your search term or selecting a different category.
          </p>
          <button type="button" className="btn btn-bn-primary" onClick={resetFilters}>
            Show All Books
          </button>
        </div>
      ) : (
        <>
          <p className="bn-result-count mb-3">
            Showing <strong>{books.length}</strong> of {pageInfo.count}{' '}
            {books.length === 1 ? 'book' : 'books'}
          </p>
          <div className="row g-4 bn-book-grid">
            {books.map((book) => (
              <div className="col-sm-6 col-md-4 col-lg-3" key={book.id}>
                <BookCard book={book} />
              </div>
            ))}
          </div>
          <Pagination page={pageInfo.page} totalPages={pageInfo.totalPages} onPageChange={(nextPage) => updateFilter('page', String(nextPage))} />
        </>
      )}
    </div>
  );
}
