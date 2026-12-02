import { Link } from 'react-router-dom';

/** Reusable error box with an optional retry button and navigation links. */
export default function ErrorMessage({
  title = 'Something went wrong',
  message = 'Please try again.',
  onRetry,
  backTo,
  backLabel = 'Go back',
}) {
  return (
    <div className="error-box" role="alert">
      <div className="error-icon" aria-hidden="true">⚠️</div>
      <h3 className="error-title">{title}</h3>
      <p className="error-description">{message}</p>
      <div className="error-actions">
        {onRetry && (
          <button type="button" className="btn btn-primary" onClick={() => onRetry(true)}>
            Try again
          </button>
        )}
        {backTo && <Link to={backTo} className="btn btn-outline">{backLabel}</Link>}
      </div>
    </div>
  );
}
