import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatDate, formatRange } from '../week';
import { useTitle } from '../hooks';

export default function AdminDashboard() {
  useTitle('Admin');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/admin/overview').then(setData).catch((err) => setError(err.message));
  }, []);

  if (!data) {
    return (
      <section className="container section">
        <div className="empty-card">{error || 'Loading…'}</div>
      </section>
    );
  }

  const { counts, recent, currentWeek } = data;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Admin console</span>
          <h1>Overview</h1>
          <p className="lead">Manage ranges and trainers. Scores and leaderboards update automatically.</p>
        </div>
      </section>

      <section className="container section">
        <div className="stat-grid four">
          <div className="card stat-card"><span className="stat-label">Locations</span><strong>{counts.locations}</strong><Link to="/admin/locations">Manage →</Link></div>
          <div className="card stat-card"><span className="stat-label">Trainers</span><strong>{counts.trainers}</strong><Link to="/admin/trainers">Manage →</Link></div>
          <div className="card stat-card"><span className="stat-label">Participants</span><strong>{counts.participants}</strong><span className="muted small">all time</span></div>
          <div className="card stat-card"><span className="stat-label">Scores this week</span><strong>{counts.thisWeekScores}</strong><span className="muted small">{formatRange(currentWeek)}</span></div>
        </div>

        <div className="card-grid two">
          <article className="card">
            <div className="card-head compact"><h3>Quick actions</h3></div>
            <div className="action-list">
              <Link className="action-item" to="/admin/locations"><span>◎</span><div><strong>Add a range location</strong><small className="muted">Set up where shooting happens</small></div><span>→</span></Link>
              <Link className="action-item" to="/admin/trainers"><span>◉</span><div><strong>Create a trainer account</strong><small className="muted">One login per range</small></div><span>→</span></Link>
              <Link className="action-item" to="/leaderboard"><span>▤</span><div><strong>View the leaderboard</strong><small className="muted">See what participants see</small></div><span>→</span></Link>
            </div>
          </article>
          <article className="card">
            <div className="card-head compact"><h3>Recent registrations</h3></div>
            {recent.length ? (
              <div className="table-wrap table-wrap-fit">
                <table className="table compact-table table-stack">
                  <thead><tr><th>Name</th><th>Range</th><th>When</th></tr></thead>
                  <tbody>
                    {recent.map((participant, index) => (
                      <tr key={index}><td>{participant.name}</td><td className="muted" data-label="Range">{participant.location}</td><td className="muted small" data-label="When">{formatDate(participant.created_at)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small pad">No participants registered yet.</p>
            )}
          </article>
        </div>
      </section>
    </>
  );
}
