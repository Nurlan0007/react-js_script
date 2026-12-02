import { Link, useLocation } from 'react-router-dom';

/** Custom 404 page for unknown routes. */
export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <span className="not-found-code">404</span>
        <h1>Page not found</h1>
        <p>There is nothing at <code>{pathname}</code>.</p>
        <div className="not-found-actions">
          <Link to="/" className="btn btn-primary">Home</Link>
          <Link to="/products" className="btn btn-outline">Browse products</Link>
        </div>
      </div>
    </div>
  );
}
