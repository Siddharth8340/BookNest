import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import BookCard from '../components/BookCard';
import CategoryCard from '../components/CategoryCard';
import SearchBar from '../components/SearchBar';
import LoadingSpinner from '../components/LoadingSpinner';
import SignedBooksStrip from '../components/SignedBooksStrip';
import './HomePage.css';

const TESTIMONIALS = [
  {
    name: 'Ananya Verma',
    role: 'Computer Science Student',
    quote:
      'BookNest made finding Clean Code and Django for APIs effortless. Fast delivery and a wonderfully clean reading store!',
    rating: 5,
  },
  {
    name: 'Rohan Mehta',
    role: 'Product Designer',
    quote:
      'The curated categories and wishlist feature help me keep track of every design and psychology book I want to read next.',
    rating: 5,
  },
  {
    name: 'Priya Nair',
    role: 'Avid Fiction Reader',
    quote:
      'From The Alchemist to The Midnight Library, BookNest feels like a warm neighborhood bookstore online.',
    rating: 5,
  },
];

function getResults(response) {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

export default function HomePage() {
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogUnavailable, setCatalogUnavailable] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      try {
        const [featuredResult, bestsellerResult, catalogResult, categoriesResult] = await Promise.allSettled([
          api.get('/books/?featured=true'),
          api.get('/books/?bestseller=true'),
          api.get('/books/?page_size=8&ordering=-rating'),
          api.get('/categories/'),
        ]);
        const featured = featuredResult.status === 'fulfilled' ? getResults(featuredResult.value) : [];
        const bestsellersList = bestsellerResult.status === 'fulfilled' ? getResults(bestsellerResult.value) : [];
        const catalog = catalogResult.status === 'fulfilled' ? getResults(catalogResult.value) : [];
        const categoryList = categoriesResult.status === 'fulfilled' ? getResults(categoriesResult.value) : [];
        if (active) {
          setCatalogUnavailable(catalogResult.status === 'rejected');
          setFeaturedBooks((featured.length ? featured : catalog).slice(0, 4));
          setBestsellers((bestsellersList.length ? bestsellersList : catalog).slice(0, 4));
          setCategories(categoryList.slice(0, 6));
        }
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (query) => {
    if (query) {
      navigate(`/books?search=${encodeURIComponent(query)}`);
    } else {
      navigate('/books');
    }
  };

  return (
    <div className="bn-home fade-in-up">
      {/* Hero Section */}
      <section className="container mt-4 mb-5">
        <div className="bn-hero">
          <div className="row align-items-center g-4 position-relative" style={{ zIndex: 1 }}>
            <div className="col-lg-7">
              <span className="bn-hero-pill mb-3">
                <i className="fas fa-sparkles" />
                Smart Book Discovery &amp; Curated Bookstore
              </span>
              <h1 className="mb-3">A little more wonder, one page at a time.</h1>
              <p className="lead text-light opacity-75 mb-4" style={{ maxWidth: '580px' }}>
                Explore handpicked bestsellers, technical handbooks, timeless fiction,
                and personal growth classics—crafted for curious minds and lifelong readers.
              </p>

              <div className="mb-4" style={{ maxWidth: '600px' }}>
                <SearchBar
                  onSearch={handleHeroSearch}
                  placeholder="Search titles, authors, or genres..."
                  buttonText="Find Books"
                />
              </div>

              <div className="d-flex flex-wrap gap-3 align-items-center">
                <Link to="/books" className="btn btn-bn-accent px-4 py-2">
                  Explore All Books <i className="fas fa-arrow-right ms-2" />
                </Link>
                <Link
                  to="/categories"
                  className="btn btn-outline-light px-4 py-2 fw-semibold"
                >
                  Browse Categories
                </Link>
              </div>
            </div>

            <div className="col-lg-5 d-none d-lg-block">
              <div className="bn-hero-book-stack">
                <img
                  src="/covers/atomic-habits.svg"
                  alt="Atomic Habits"
                  className="img-fluid bn-hero-mini-cover"
                />
                <img
                  src="/covers/the-alchemist.svg"
                  alt="The Alchemist"
                  className="img-fluid bn-hero-mini-cover"
                  style={{ transform: 'translateY(-14px)' }}
                />
                <img
                  src="/covers/clean-code.svg"
                  alt="Clean Code"
                  className="img-fluid bn-hero-mini-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingSpinner message="Loading featured collections..." />
      ) : (
        <>
          {catalogUnavailable && (
            <div className="container" role="alert">
              <div className="bn-home-api-error">
                <i className="fas fa-circle-exclamation" aria-hidden="true" />
                <span>The book catalog could not be loaded. Check that the Django server is running and its database matches the current project.</span>
                <Link to="/books" className="btn btn-bn-outline btn-sm">Open catalog</Link>
              </div>
            </div>
          )}
          {/* Featured Books */}
          <section className="container my-5">
            <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-2">
              <div className="bn-section-heading">
                <span className="bn-section-kicker">
                  Editor&apos;s Picks
                </span>
                <h2 className="mb-0">Featured Books</h2>
              </div>
              <Link to="/books?featured=true" className="fw-semibold" style={{ color: 'var(--bn-navy)' }}>
                View all featured <i className="fas fa-arrow-right ms-1" />
              </Link>
            </div>
            <div className="row g-4">
              {featuredBooks.map((book) => (
                <div className="col-sm-6 col-lg-3" key={book.id}>
                  <BookCard book={book} />
                </div>
              ))}
              {!featuredBooks.length && <div className="col-12"><p className="bn-home-empty">No books are available yet. Browse the full catalog to see what&apos;s on the shelves.</p><Link to="/books" className="btn btn-bn-outline">Browse all books</Link></div>}
            </div>
          </section>

          {/* Popular Categories */}
          <section className="container my-5 py-2">
            <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-2">
              <div className="bn-section-heading">
                <span className="bn-section-kicker">
                  Curated Shelves
                </span>
                <h2 className="mb-0">Popular Categories</h2>
              </div>
              <Link to="/categories" className="fw-semibold" style={{ color: 'var(--bn-navy)' }}>
                All categories <i className="fas fa-arrow-right ms-1" />
              </Link>
            </div>
            <div className="row g-4">
              {categories.map((category) => (
                <div className="col-md-6 col-lg-4" key={category.id}>
                  <CategoryCard category={category} />
                </div>
              ))}
            </div>
          </section>

          <div className="container my-5">
            <SignedBooksStrip />
          </div>

          {/* Promotional Banner */}
          <section className="container my-5" id="about">
            <div className="bn-promo-banner">
              <div className="row align-items-center g-4">
                <div className="col-lg-8">
                  <span className="badge bg-dark text-white mb-2 px-3 py-2">
                    <i className="fas fa-tag me-1" /> Reader Special Offer
                  </span>
                  <h2 className="mb-2">Build Your Personal Library with Free Standard Delivery</h2>
                  <p className="mb-0 fw-medium opacity-75">
                    Save your favourite books to your Wishlist, enjoy instant stock checks,
                    and order seamlessly with Cash on Delivery or simulated instant checkout.
                  </p>
                </div>
                <div className="col-lg-4 text-lg-end">
                  <Link to="/books" className="btn btn-bn-primary btn-lg px-4">
                    Shop Bestsellers <i className="fas fa-bag-shopping ms-2" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Bestselling Books */}
          <section className="container my-5">
            <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-2">
              <div className="bn-section-heading">
                <span className="bn-section-kicker">
                  Reader Favorites
                </span>
                <h2 className="mb-0">Bestselling Books</h2>
              </div>
              <Link to="/books?bestseller=true" className="fw-semibold" style={{ color: 'var(--bn-navy)' }}>
                Explore bestsellers <i className="fas fa-arrow-right ms-1" />
              </Link>
            </div>
            <div className="row g-4">
              {bestsellers.map((book) => (
                <div className="col-sm-6 col-lg-3" key={book.id}>
                  <BookCard book={book} />
                </div>
              ))}
              {!bestsellers.length && <div className="col-12"><p className="bn-home-empty">No books are available yet. Please check back soon.</p></div>}
            </div>
          </section>

          {/* Customer Testimonials */}
          {/* <section className="container my-5">
            <div className="text-center mb-4">
              <span className="bn-section-kicker">
                Loved by Readers
              </span>
              <h2>What Our Customers Say</h2>
            </div>
            <div className="row g-4">
              {TESTIMONIALS.map((t) => (
                <div className="col-md-4" key={t.name}>
                  <div className="bn-testimonial-card d-flex flex-column">
                    <div className="text-warning mb-3">
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <i key={idx} className="fas fa-star me-1" />
                      ))}
                    </div>
                    <p className="fst-italic text-muted flex-grow-1">&ldquo;{t.quote}&rdquo;</p>
                    <div className="pt-3 border-top">
                      <h6 className="mb-0">{t.name}</h6>
                      <small className="text-muted">{t.role}</small>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section> */}
        </>
      )}
    </div>
  );
}
