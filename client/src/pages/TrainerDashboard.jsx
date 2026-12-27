import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { formatDate, formatRange } from '../week';
import { useTitle } from '../hooks';

export default function TrainerDashboard() {
  useTitle('Trainer Dashboard');
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [newParticipant, setNewParticipant] = useState({ name: '', phone: '' });
  const [scoreForm, setScoreForm] = useState({ participant_id: '', score: '' });

  const load = useCallback(async () => {
    setData(await api.get('/api/trainer/dashboard'));
  }, []);

  useEffect(() => {
    load().catch((err) => setFlash({ type: 'error', message: err.message }));
  }, [load]);

  const act = async (fn) => {
    setBusy(true);
    setFlash(null);
    try {
      const result = await fn();
      if (result?.message) setFlash({ type: 'success', message: result.message });
      await load();
    } catch (err) {
      setFlash({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <section className="container section">
        <div className="empty-card">{flash ? flash.message : 'Loading…'}</div>
      </section>
    );
  }

  const { location, participants, stats, weekStart } = data;

  const onRegister = (event) => {
    event.preventDefault();
    act(async () => {
      const result = await api.post('/api/trainer/participants', newParticipant);
      setNewParticipant({ name: '', phone: '' });
      return result;
    });
  };

  const onScore = (event) => {
    event.preventDefault();
    act(async () => {
      const result = await api.post('/api/trainer/scores', { ...scoreForm, week_start: weekStart });
      setScoreForm({ participant_id: '', score: '' });
      return result;
    });
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">{location ? `◎ ${location.name}${location.area ? ` · ${location.area}` : ''}` : 'No location assigned'}</span>
          <h1>Trainer dashboard</h1>
          <p className="lead">{location ? `Register shooters and record their scores for ${formatRange(weekStart)}.` : 'Your account is not linked to a range yet. Ask the admin to assign one.'}</p>
        </div>
      </section>

      {location ? (
        <section className="container section">
          {flash && (
            <div className="flash-wrap" style={{ paddingTop: 0, marginBottom: 20 }}>
              <div className={`flash flash-${flash.type === 'success' ? 'success' : 'error'}`}><span>{flash.message}</span></div>
            </div>
          )}
          <div className="stat-grid three">
            <div className="card stat-card"><span className="stat-label">Participants</span><strong>{stats.total}</strong><span className="muted small">registered by you</span></div>
            <div className="card stat-card"><span className="stat-label">Scored this week</span><strong>{stats.scored}</strong><span className="muted small">of {stats.total}</span></div>
            <div className="card stat-card"><span className="stat-label">Top / Average</span><strong>{stats.top === null ? '—' : `${stats.top} / ${stats.average}`}</strong><span className="muted small">out of 20</span></div>
          </div>

          <div className="card-grid two">
            <article className="card">
              <div className="card-head compact"><h3>Register a shooter</h3></div>
              <form onSubmit={onRegister} className="form-stack">
                <label><span>Full name *</span><input type="text" placeholder="Participant name" required maxLength="100" value={newParticipant.name} onChange={(e) => setNewParticipant({ ...newParticipant, name: e.target.value })} /></label>
                <label><span>Phone <small>(optional)</small></span><input type="tel" placeholder="e.g. 98765 43210" value={newParticipant.phone} onChange={(e) => setNewParticipant({ ...newParticipant, phone: e.target.value })} /></label>
                <button className="btn btn-primary" type="submit" disabled={busy}>Register participant</button>
              </form>
            </article>
            <article className="card">
              <div className="card-head compact">
                <div><h3>Record a score</h3><p className="muted small">Hits out of 20 · {formatRange(weekStart)}</p></div>
              </div>
              {participants.length ? (
                <form onSubmit={onScore} className="form-stack">
                  <label><span>Participant *</span>
                    <select required value={scoreForm.participant_id} onChange={(e) => setScoreForm({ ...scoreForm, participant_id: e.target.value })}>
                      <option value="">Choose a participant</option>
                      {participants.map((participant) => (
                        <option key={participant.id} value={participant.id}>
                          {participant.name}{participant.score !== null && participant.score !== undefined ? ` — ${participant.score}/20 recorded` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label><span>Score (0–20) *</span><input type="number" min="0" max="20" step="1" placeholder="e.g. 17" required value={scoreForm.score} onChange={(e) => setScoreForm({ ...scoreForm, score: e.target.value })} /></label>
                  <button className="btn btn-primary" type="submit" disabled={busy}>Save score</button>
                </form>
              ) : (
                <p className="muted small pad">Register a participant first, then record their score here.</p>
              )}
            </article>
          </div>

          <article className="card">
            <div className="card-head compact">
              <div><h3>Participants</h3><p className="muted small">Scores shown for {formatRange(weekStart)}</p></div>
              <span className="pill">{participants.length} total</span>
            </div>
            {participants.length ? (
              <div className="table-wrap table-wrap-fit">
                <table className="table table-stack">
                  <thead><tr><th>Name</th><th>Phone</th><th>Registered</th><th>This week</th><th></th></tr></thead>
                  <tbody>
                    {participants.map((participant) => (
                      <ParticipantRow key={participant.id} participant={participant} weekStart={weekStart} busy={busy} act={act} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small pad">No participants registered yet this week.</p>
            )}
          </article>
        </section>
      ) : (
        <section className="container section">
          <div className="empty-card">You cannot register shooters until a location is assigned to your account.</div>
        </section>
      )}
    </>
  );
}

function ParticipantRow({ participant, weekStart, busy, act }) {
  const hasScore = participant.score !== null && participant.score !== undefined;
  const [score, setScore] = useState(hasScore ? participant.score : '');

  useEffect(() => {
    setScore(hasScore ? participant.score : '');
  }, [participant.score, hasScore]);

  const onSave = (event) => {
    event.preventDefault();
    act(() => api.post('/api/trainer/scores', {
      participant_id: participant.id,
      score,
      week_start: weekStart,
    }));
  };

  return (
    <tr>
      <td><strong>{participant.name}</strong></td>
      <td className="muted" data-label="Phone">{participant.phone || '—'}</td>
      <td className="muted small" data-label="Registered">{formatDate(participant.created_at)}</td>
      <td data-label="This week">
        {hasScore ? (
          <span className="score-chip">{participant.score}/20</span>
        ) : (
          <span className="pill pill-pending">Pending</span>
        )}
      </td>
      <td className="row-actions">
        <details>
          <summary>{hasScore ? 'Update' : 'Enter score'}</summary>
          <form onSubmit={onSave} className="form-stack form-popover">
            <label><span>Score (0–20)</span><input type="number" min="0" max="20" step="1" placeholder="0–20" required value={score} onChange={(e) => setScore(e.target.value)} /></label>
            <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>Save</button>
          </form>
        </details>
      </td>
    </tr>
  );
}
