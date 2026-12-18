import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';

export function AdminLoginPage() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Only go back to an admin page after logging in, never to an address from outside.
  const from = location.state?.from;
  const nextPage = typeof from === 'string' && from.startsWith('/admin') ? from : '/admin';

  if (session) {
    return <Navigate to={nextPage} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    if (!email.trim() || !password) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await login(email, password);
      navigate(nextPage, { replace: true });
    } catch (error) {
      setErrorMessage(error.message);
      setPassword('');
      setIsSubmitting(false);
    }
  }

  return (
    <div className="container section narrow narrow--small">
      <h1>Admin login</h1>
      <p className="muted">For shop staff only.</p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        {errorMessage && <StatusMessage type="error" title={errorMessage} />}

        <button type="submit" className="button button--primary button--block" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </div>
  );
}
