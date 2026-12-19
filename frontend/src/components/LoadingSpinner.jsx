import { ClipLoader } from 'react-spinners';
import './LoadingSpinner.css';

export default function LoadingSpinner({ message = 'Loading BookNest...' }) {
  return (
    <div className="bn-loader" role="status">
      <ClipLoader color="var(--bn-navy)" size={42} aria-label="Loading" />
      {message && <p>{message}</p>}
    </div>
  );
}
