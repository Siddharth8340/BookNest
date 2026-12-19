import './Pagination.css';

export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="bn-pagination" aria-label="Book pages">
      <button type="button" className="btn btn-bn-outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
      <span>Page <strong>{page}</strong> of {totalPages}</span>
      <button type="button" className="btn btn-bn-outline" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</button>
    </nav>
  );
}
