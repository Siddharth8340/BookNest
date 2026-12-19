import { Link } from 'react-router-dom';
import './NotFoundPage.css';

export default function NotFoundPage() {
  return (
    <main className="container bn-not-found fade-in-up">
      <div className="bn-not-found-mark" aria-hidden="true"><i className="fas fa-book-open" /></div>
      <p className="bn-not-found-kicker">Lost between the pages?</p>
      <h1>We couldn’t find that shelf.</h1>
      <p className="text-muted">The page may have moved, or the address may be mistyped.</p>
      <Link to="/books" className="btn btn-bn-primary mt-2">Browse the bookstore</Link>
    </main>
  );
}
