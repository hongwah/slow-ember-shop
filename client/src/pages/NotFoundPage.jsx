import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="container section narrow">
      <h1>Page not found</h1>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link to="/" className="button button--primary">
        Back to the shop
      </Link>
    </div>
  );
}
