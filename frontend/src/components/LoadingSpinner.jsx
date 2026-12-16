export default function LoadingSpinner({ message = 'Loading BookNest...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 my-4">
      <div
        className="spinner-border"
        role="status"
        style={{ width: '2.6rem', height: '2.6rem', color: 'var(--bn-navy)' }}
      >
        <span className="visually-hidden">Loading...</span>
      </div>
      {message && <p className="mt-3 text-muted fw-medium mb-0">{message}</p>}
    </div>
  );
}
