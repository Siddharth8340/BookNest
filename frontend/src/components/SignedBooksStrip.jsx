import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import BookCard from './BookCard';
import './SignedBooksStrip.css';

export default function SignedBooksStrip() {
  const { isAuthenticated } = useAuth();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/books/?is_signed=true&page_size=6')
      .then(({ data }) => {
        if (active) setBooks(data.results || []);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) setNeedsLogin(true);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isAuthenticated]);

  return (
    <section className="bn-signed-shelf mb-5" aria-labelledby="signed-shelf-title">
      <div className="d-flex justify-content-between align-items-end gap-3 mb-3">
        <div>
          <span className="bn-shelf-kicker"><i className="fas fa-sparkles me-2" />Members collection</span>
          <h2 id="signed-shelf-title" className="h3 mb-1">Signed editions</h2>
          <p className="text-muted mb-0">Special copies reserved for BookNest readers.</p>
        </div>
      </div>
      {needsLogin ? (
        <div className="bn-signed-join">
          <div className="bn-signed-join-icon"><i className="fas fa-lock" /></div>
          <div className="flex-grow-1">
            <h3 className="h5 mb-1">A little something for members</h3>
            <p className="mb-0 text-muted">Sign in to browse our signed and limited editions.</p>
          </div>
          <Link className="btn btn-bn-primary" to="/login">Sign in</Link>
        </div>
      ) : loading ? (
        <div className="bn-signed-loading" aria-label="Loading signed editions"><span /><span /><span /></div>
      ) : books.length ? (
        <div className="bn-signed-row" role="region" aria-labelledby="signed-shelf-title" tabIndex={0}>
          {books.map((book) => <BookCard key={book.id} book={book} />)}
        </div>
      ) : (
        <div className="bn-signed-join"><p className="mb-0 text-muted">No signed editions are available right now.</p></div>
      )}
    </section>
  );
}
