import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useTitle } from '../hooks';

export default function AdminTrainers() {
  useTitle('Trainers');
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ username: '', password: '', location_id: '' });
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setData(await api.get('/api/admin/trainers'));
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

  const onCreate = (event) => {
    event.preventDefault();
    act(async () => {
      const result = await api.post('/api/admin/trainers', form);
      setForm({ username: '', password: '', location_id: '' });
      return result;
    });
  };

  const trainers = data?.trainers || [];
  const availableLocations = data?.availableLocations || [];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Admin console</span>
          <h1>Trainer accounts</h1>
          <p className="lead">One trainer per location. Trainers can register participants and record scores for their own range.</p>
        </div>
      </section>

      <section className="container section">
        {flash && (
          <div className="flash-wrap" style={{ paddingTop: 0, marginBottom: 20 }}>
            <div className={`flash flash-${flash.type === 'success' ? 'success' : 'error'}`}><span>{flash.message}</span></div>
          </div>
        )}
        <div className="card-grid two">
          <article className="card">
            <div className="card-head compact"><h3>Create trainer</h3></div>
            {availableLocations.length ? (
              <form onSubmit={onCreate} className="form-stack">
                <label><span>Username *</span><input type="text" placeholder="e.g. indiranagar_trainer" required autoComplete="off" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></label>
                <label><span>Password * <small>(min 6 characters)</small></span><input type="password" minLength="6" required autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
                <label><span>Location *</span>
                  <select required value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })}>
                    <option value="">Select a location</option>
                    {availableLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.name}{loc.area ? ` · ${loc.area}` : ''}</option>
                    ))}
                  </select>
                </label>
                <button className="btn btn-primary" type="submit" disabled={busy}>Create trainer</button>
              </form>
            ) : (
              <p className="muted small pad">All locations already have a trainer. Add another location, or reset an existing trainer's password.</p>
            )}
          </article>
          <article className="card">
            <div className="card-head compact"><h3>Trainers ({trainers.length})</h3></div>
            {trainers.length ? (
              <div className="table-wrap table-wrap-fit">
                <table className="table compact-table table-stack">
                  <thead><tr><th>Username</th><th>Location</th><th></th></tr></thead>
                  <tbody>
                    {trainers.map((trainer) => (
                      <TrainerRow key={trainer.id} trainer={trainer} busy={busy} act={act} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small pad">No trainers yet. Create one for a location.</p>
            )}
          </article>
        </div>
      </section>
    </>
  );
}

function TrainerRow({ trainer, busy, act }) {
  const [password, setPassword] = useState('');

  const onReset = (event) => {
    event.preventDefault();
    act(async () => {
      const result = await api.post(`/api/admin/trainers/${trainer.id}/reset-password`, { password });
      setPassword('');
      return result;
    });
  };

  const onDelete = () => {
    if (!window.confirm(`Remove trainer ${trainer.username}? Their participants and scores will be kept.`)) return;
    act(() => api.post(`/api/admin/trainers/${trainer.id}/delete`, {}));
  };

  return (
    <tr>
      <td><strong>{trainer.username}</strong></td>
      <td className="muted" data-label="Location"><span>{trainer.location || 'Unassigned'}{trainer.area && <><br /><small>{trainer.area}</small></>}</span></td>
      <td className="row-actions">
        <details>
          <summary>Reset password</summary>
          <form onSubmit={onReset} className="form-stack form-popover">
            <label><span>New password (min 6)</span><input type="password" minLength="6" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>Set password</button>
          </form>
        </details>
        <button className="btn btn-sm btn-danger-ghost" type="button" disabled={busy} onClick={onDelete}>Remove</button>
      </td>
    </tr>
  );
}
