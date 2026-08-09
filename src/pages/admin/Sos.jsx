import { useEffect, useState } from 'react'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import Map from '../../components/Map.jsx'
import { EmptyState, Spinner } from '../../components/ui.jsx'

const roleLabel = { user: 'Rider', driver: 'Driver', admin: 'Admin' }

export default function AdminSos() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState({})

  const load = () => api('/admin/sos').then(setData).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const resolve = async (id) => {
    await api(`/admin/sos/${id}`, { method: 'PUT', body: { status: 'resolved', note: note[id] || '' } })
    load()
  }

  if (error) return <div className="alert alert-error">{error}</div>
  if (!data) return <Spinner />

  const active = data.alerts.filter((a) => a.status === 'active')
  const mapMarkers = active
    .filter((a) => a.latitude != null)
    .map((a) => ({
      lat: a.latitude,
      lng: a.longitude,
      label: `${roleLabel[a.reporter_role] || a.reporter_role} #${a.id}`,
      color: '#dc2626',
      pulse: true,
      popup: `${a.reporter_name}: ${a.message || 'Emergency'}`,
    }))

  return (
    <>
      <div className={`banner mb`} style={{ background: active.length ? 'linear-gradient(120deg,#b91c1c,#7f1d1d)' : undefined }}>
        <div>
          <h2>Emergency SOS control room</h2>
          <p>
            {active.length
              ? `${active.length} active alert${active.length === 1 ? '' : 's'} need your attention right now.`
              : 'No active alerts. All clear.'}
          </p>
        </div>
        <span className="badge" style={{ background: active.length ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 14 }}>
          <Icon name="alert" size={16} /> {active.length} active
        </span>
      </div>

      {mapMarkers.length > 0 && (
        <div className="card mb">
          <h3>Active alert locations</h3>
          <Map center={[mapMarkers[0].lat, mapMarkers[0].lng]} markers={mapMarkers} height={300} />
        </div>
      )}

      <div className="card">
        <h3>All SOS alerts</h3>
        {data.alerts.length === 0 ? (
          <EmptyState icon="shieldcheck" title="No SOS alerts" message="Rider and driver alerts will appear here in real time." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Reporter</th><th>Role</th><th>Message</th><th>Location</th><th>Raised</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {data.alerts.map((a) => (
                  <tr key={a.id} style={{ background: a.status === 'active' ? '#fff7f7' : undefined }}>
                    <td><b>#{a.id}</b></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{a.reporter_name}</div>
                      <div className="small muted">{a.reporter_phone || a.reporter_email}</div>
                    </td>
                    <td><span className="badge badge-neutral">{roleLabel[a.reporter_role] || a.reporter_role}</span></td>
                    <td className="small" style={{ maxWidth: 260 }}>{a.message || '—'}</td>
                    <td className="small muted">
                      {a.latitude != null ? `${a.latitude.toFixed(4)}, ${a.longitude.toFixed(4)}` : 'No GPS'}
                    </td>
                    <td className="small muted">{fmtDate(a.created_at)}</td>
                    <td><span className={`badge badge-${a.status === 'active' ? 'danger' : 'success'}`}>{a.status}</span></td>
                    <td>
                      {a.status === 'active' ? (
                        <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                          <input
                            placeholder="Resolution note"
                            value={note[a.id] || ''}
                            onChange={(e) => setNote({ ...note, [a.id]: e.target.value })}
                            style={{ width: 150, padding: '6px 8px', fontSize: 12, border: '1px solid var(--border)', borderRadius: 7 }}
                          />
                          <button className="btn btn-success btn-sm" onClick={() => resolve(a.id)}>Resolve</button>
                        </div>
                      ) : (
                        <span className="small muted">{fmtDate(a.resolved_at)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
