import './StatusBadge.css';

export default function StatusBadge({ status }) {
  const normalized = String(status || 'unknown').toLowerCase();
  return <span className={`bn-status-badge bn-status-${normalized}`}>{String(status || 'Unknown').replace(/^./, (letter) => letter.toUpperCase())}</span>;
}
