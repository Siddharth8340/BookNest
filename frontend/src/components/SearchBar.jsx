import { useState } from 'react';
import './SearchBar.css';

export default function SearchBar({
  initialValue = '',
  placeholder = 'Search by book title or author...',
  onSearch,
  buttonText = 'Search',
}) {
  const [query, setQuery] = useState(initialValue);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(query.trim());
    }
  };

  const handleClear = () => {
    setQuery('');
    if (onSearch) {
      onSearch('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bn-search-wrapper bn-search-form">
      <i className="fas fa-search text-muted ms-3 me-2" />
      <input
        type="text"
        className="bn-search-input"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search books"
      />
      {query && (
        <button
          type="button"
          className="btn btn-sm btn-link text-muted text-decoration-none me-1"
          onClick={handleClear}
          title="Clear search"
        >
          <i className="fas fa-times" />
        </button>
      )}
      <button type="submit" className="btn btn-bn-accent px-4 py-2">
        {buttonText}
      </button>
    </form>
  );
}
