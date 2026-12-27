import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { formatDate, formatRange } from '../week';
import { extraArea, locationLabel } from '../locations';
import { useTitle } from '../hooks';

function medal(rank) {
  return rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
}

function initials(name) {
  return String(name).trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

function percent(score, shots) {
  return Math.max(0, Math.min(100, Math.round((score / shots) * 100)));
}

export default function Leaderboard() {
  useTitle('Leaderboard');
  const [searchParams, setSearchParams] = useSearchParams();
  const weekParam = searchParams.get('week') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const qs = weekParam ? `?week=${encodeURIComponent(weekParam)}` : '';
    api.get(`/api/leaderboard${qs}`)
      .then((result) => {
        setData(result);
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [weekParam]);

  const board = data?.board;
  const archives = useMemo(() => data?.archives || [], [data]);

  if (!data) {
    return (
      <>
        <section className="page-head">
          <div className="container">
            <span className="eyebrow">Weekly standings</span>
            <h1>Leaderboard</h1>
          </div>
        </section>
        <section className="container section">
          <div className="empty-card">{error || 'Loading leaderboard…'}</div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Weekly standings</span>
          <h1>Leaderboard</h1>
          <p className="lead">Top 10 overall from every range, plus a top 10 for each location. Scores are ranked by hits out of 20.</p>
        </div>
      </section>

      <section className="container section">
        <div className="board-toolbar">
          <div className="board-week">
            <span className="label">Week</span>
            <strong>{formatRange(data.weekStart)}</strong>
            {data.isCurrent ? (
              <span className="pill pill-live">Live · updates as scores arrive</span>
            ) : (
              <span className="pill pill-published">Published {data.publishedAt ? formatDate(data.publishedAt) : ''}</span>
            )}
          </div>
          <form className="week-picker" onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="week-select">View week</label>
            <select
              id="week-select"
              value={data.isCurrent ? '' : data.weekStart}
              onChange={(event) => {
                const value = event.target.value;
                setSearchParams(value ? { week: value } : {});
              }}
            >
              <option value="">Current week ({formatRange(data.weekStart)})</option>
              {archives.map((archive) => (
                <option key={archive.week_start} value={archive.week_start}>
                  {formatRange(archive.week_start)}
                </option>
              ))}
            </select>
          </form>
        </div>

        {board.total === 0 ? (
          <div className="empty-card">
            <h3>No scores for this week yet</h3>
            <p className="muted">Once trainers record scores, the leaderboard will appear here. The board is published every Sunday.</p>
          </div>
        ) : (
          <>
            <div className="card board-card">
              <div className="card-head">
                <div>
                  <h2>Overall · Top 10</h2>
                  <p className="muted small">Across all {board.byLocation.length} range locations</p>
                </div>
                <div className="score-key"><strong>{board.total}</strong> shooters this week</div>
              </div>
              <div className="table-wrap">
                <table className="table leaderboard-table">
                  <thead>
                    <tr><th className="col-rank">Rank</th><th>Participant</th><th>Range</th><th className="col-accuracy">Accuracy</th><th className="col-score">Score</th></tr>
                  </thead>
                  <tbody>
                    {board.overall.map((row, index) => (
                      <tr key={`${row.participant_id || row.name}-${index}`}>
                        <td className="col-rank"><span className={`rank-badge ${medal(row.rank)}`}>{row.rank}</span></td>
                        <td>
                          <div className="person">
                            <span className="avatar">{initials(row.name)}</span>
                            <strong>{row.name}</strong>
                          </div>
                        </td>
                        <td className="muted">{locationLabel(row.location, row.area)}</td>
                        <td className="col-accuracy"><span className="accuracy-value">{percent(row.score, row.shots)}%</span></td>
                        <td className="col-score">
                          <div className="score-cell">
                            <span className="score-value">{row.score}<small>/{row.shots}</small></span>
                            <div className="score-bar"><span style={{ width: `${percent(row.score, row.shots)}%` }}></span></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="section-head sub-head">
              <div>
                <span className="eyebrow">By location</span>
                <h2>Range leaderboards</h2>
              </div>
            </div>
            <div className="location-grid">
              {board.byLocation.map((loc) => (
                <article className="card location-board" key={loc.id}>
                  <div className="card-head compact">
                    <div>
                      <h3>◎ {loc.name}</h3>
                      {extraArea(loc.name, loc.area) && <p className="muted small">{extraArea(loc.name, loc.area)}</p>}
                    </div>
                    <span className="pill">{loc.total} shooters</span>
                  </div>
                  {loc.rows.length ? (
                    <div className="table-wrap">
                      <table className="table compact-table">
                        <thead><tr><th className="col-rank">#</th><th>Name</th><th className="col-score">Score</th></tr></thead>
                        <tbody>
                          {loc.rows.map((row, index) => (
                            <tr key={`${row.participant_id || row.name}-${index}`}>
                              <td className="col-rank"><span className={`rank-badge ${medal(row.rank)}`}>{row.rank}</span></td>
                              <td>{row.name}</td>
                              <td className="col-score"><strong>{row.score}/{row.shots}</strong></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="muted small pad">No scores recorded at this range this week.</p>
                  )}
                  {loc.maps_url && (
                    <a
                      className="location-directions location-directions-sm"
                      href={loc.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Get directions to ${loc.name} on Google Maps (opens in a new tab)`}
                    >
                      Directions on Google Maps <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </article>
              ))}
            </div>
          </>
        )}

        {archives.length > 0 && (
          <div className="card archive-card">
            <div className="card-head compact"><h3>Published archives</h3></div>
            <div className="archive-list">
              {archives.map((archive) => (
                <Link
                  key={archive.week_start}
                  className={`archive-item${archive.week_start === data.weekStart ? ' current' : ''}`}
                  to={`/leaderboard?week=${archive.week_start}`}
                >
                  <span>{formatRange(archive.week_start)}</span>
                  <span className="muted small">{archive.total_participants} shooters · {formatDate(archive.published_at)}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
