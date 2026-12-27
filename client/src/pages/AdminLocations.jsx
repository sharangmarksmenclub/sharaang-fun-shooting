import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useTitle } from '../hooks';

export default function AdminLocations() {
  useTitle('Locations');
  const [locations, setLocations] = useState(null);
  const [form, setForm] = useState({ name: '', area: '', address: '', maps_url: '' });
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const data = await api.get('/api/admin/locations');
    setLocations(data.locations);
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

  const onAdd = (event) => {
    event.preventDefault();
    act(async () => {
      const result = await api.post('/api/admin/locations', form);
      setForm({ name: '', area: '', address: '', maps_url: '' });
      return result;
    });
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Admin console</span>
          <h1>Range locations</h1>
          <p className="lead">Each location can have one trainer. Participants are grouped by location on the leaderboard.</p>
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
            <div className="card-head compact"><h3>Add a location</h3></div>
            <form onSubmit={onAdd} className="form-stack">
              <label><span>Location name *</span><input type="text" placeholder="e.g. Indiranagar Range" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label><span>Area</span><input type="text" placeholder="e.g. Indiranagar" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></label>
              <label><span>Address</span><input type="text" placeholder="Street, landmark" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
              <label><span>Google Maps directions link</span><input type="url" placeholder="https://www.google.com/maps/dir/?api=1&destination=..." value={form.maps_url} onChange={(e) => setForm({ ...form, maps_url: e.target.value })} /></label>
              <button className="btn btn-primary" type="submit" disabled={busy}>Add location</button>
            </form>
          </article>
          <article className="card">
            <div className="card-head compact"><h3>Locations ({locations ? locations.length : '…'})</h3></div>
            {locations && locations.length ? (
              <div className="table-wrap table-wrap-fit">
                <table className="table compact-table table-stack">
                  <thead><tr><th>Name</th><th>Trainer</th><th>Shooters</th><th></th></tr></thead>
                  <tbody>
                    {locations.map((loc) => (
                      <LocationRow key={loc.id} loc={loc} busy={busy} act={act} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small pad">No locations yet. Add one to get started.</p>
            )}
          </article>
        </div>
      </section>
    </>
  );
}

function LocationRow({ loc, busy, act }) {
  const [edit, setEdit] = useState({ name: loc.name || '', area: loc.area || '', address: loc.address || '', maps_url: loc.maps_url || '' });

  const onEdit = (event) => {
    event.preventDefault();
    act(() => api.post(`/api/admin/locations/${loc.id}/edit`, edit));
  };

  const onDelete = () => {
    if (!window.confirm(`Delete ${loc.name} and all its participants and scores?`)) return;
    act(() => api.post(`/api/admin/locations/${loc.id}/delete`, {}));
  };

  return (
    <tr>
      <td>
        <strong>{loc.name}</strong>
        {loc.area && <><br /><small className="muted">{loc.area}</small></>}
        {loc.maps_url && (
          <>
            <br />
            <a className="mini-link" href={loc.maps_url} target="_blank" rel="noopener noreferrer">Directions on Google Maps ↗</a>
          </>
        )}
      </td>
      <td className="muted" data-label="Trainer">{loc.trainer || '—'}</td>
      <td data-label="Shooters">{loc.participant_count}</td>
      <td className="row-actions">
        <details>
          <summary>Edit</summary>
          <form onSubmit={onEdit} className="form-stack form-popover">
            <label><span>Name *</span><input type="text" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label><span>Area</span><input type="text" value={edit.area} onChange={(e) => setEdit({ ...edit, area: e.target.value })} /></label>
            <label><span>Address</span><input type="text" value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></label>
            <label><span>Google Maps directions link</span><input type="url" placeholder="https://www.google.com/maps/dir/?api=1&destination=..." value={edit.maps_url} onChange={(e) => setEdit({ ...edit, maps_url: e.target.value })} /></label>
            <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>Save</button>
          </form>
        </details>
        <button className="btn btn-sm btn-danger-ghost" type="button" disabled={busy} onClick={onDelete}>Delete</button>
      </td>
    </tr>
  );
}
