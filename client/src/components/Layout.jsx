import { useEffect } from 'react';
import { Link, NavLink, Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { useCart } from '../cart/CartContext.jsx';

export function Header() {
  const { itemCount } = useCart();
  const { session } = useAuth();

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand">
          <span className="brand__mark" aria-hidden="true" />
          Slow Ember{' '}
          <span lang="zh" className="brand__zh">
            慢焰
          </span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <NavLink to="/" end>
            Shop
          </NavLink>
          <NavLink to="/cart" aria-label={`Cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}>
            Cart <span className="badge">{itemCount}</span>
          </NavLink>
          <NavLink to={session ? '/admin' : '/admin/login'}>Admin</NavLink>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <p>Slow Ember is a concept brand made for a portfolio project.</p>
        <p className="muted">
          This is a demo shop: no payment is taken and nothing is shipped. Please do not enter real personal details.
          Test orders on the live demo are deleted automatically after 7 days.
        </p>
      </div>
    </footer>
  );
}

// Scroll back to the top whenever the page changes.
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Wraps admin-only pages: visitors who are not logged in are sent to the login page.
// This only hides the page; the real protection is the server checking the token.
export function RequireAdmin({ children }) {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
