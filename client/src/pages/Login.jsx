import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTitle } from '../hooks';

export default function Login({ role }) {
  const isAdmin = role === 'admin';
  useTitle(isAdmin ? 'Admin Login' : 'Trainer Login');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoAvailable, setDemoAvailable] = useState(false);

  useEffect(() => {
    if (user && user.role === role) {
      navigate(role === 'admin' ? '/admin' : '/trainer', { replace: true });
    }
  }, [user, role, navigate]);

  useEffect(() => {
    if (!isAdmin) {
      api.get('/api/chat-info')
        .then((data) => setDemoAvailable(!!data.demoAvailable))
        .catch(() => {});
    }
  }, [isAdmin]);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(role, username, password);
      navigate(role === 'admin' ? '/admin' : '/trainer');
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-wrap">
      <div className="auth-card card">
        <img src="/logo-white.png" alt="Sharaang Marksmen Club" className="auth-logo" />
        <span className="eyebrow">{isAdmin ? 'Academy management' : 'Range access'}</span>
        <h1>{isAdmin ? 'Admin login' : 'Trainer login'}</h1>
        <p className="muted">{isAdmin ? 'Manage locations and trainer accounts.' : 'Register shooters and record their scores.'}</p>

        {error && (
          <div className="flash flash-error" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="form-stack">
          <label>
            <span>Username</span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              required
              autoFocus
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        {!isAdmin && demoAvailable && (
          <div className="demo-hint">
            <strong>Try it out</strong>
            <span>Username: <code>demo</code> · Password: <code>demo123</code></span>
          </div>
        )}

        <p className="auth-foot muted small">
          {isAdmin ? 'Use your administrator credentials.' : 'Need access? Ask the academy admin for a trainer account.'}
          <br />
          <Link to="/">← Back to leaderboard</Link>
        </p>
      </div>
    </section>
  );
}
