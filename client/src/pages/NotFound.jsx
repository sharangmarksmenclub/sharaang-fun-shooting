import { Link } from 'react-router-dom';
import { useTitle } from '../hooks';

export default function NotFound() {
  useTitle('404 Error');
  return (
    <section className="auth-wrap">
      <div className="auth-card card center">
        <div className="error-code">404</div>
        <h1>Page not found</h1>
        <p className="muted">That page does not exist.</p>
        <Link className="btn btn-primary" to="/">Go to leaderboard</Link>
      </div>
    </section>
  );
}
