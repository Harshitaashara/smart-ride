import { useEffect, useState } from 'react'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Spinner } from '../../components/ui.jsx'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  const load = (query = '') =>
    api(`/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`)
      .then((d) => setUsers(d.users))
      .catch((e) => setError(e.message))

  useEffect(() => {
    const t = setTimeout(() => load(q), 250)
    return () => clearTimeout(t)
  }, [q])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!users) return <Spinner />

  const toggle = async (u) => {
    setBusy(u.id)
    try {
      await api(`/admin/users/${u.id}/status`, { method: 'PUT', body: { status: u.status === 'active' ? 'suspended' : 'active' } })
      load(q)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Rider management</h2>
          <p className="small muted">View, search and manage all commuter accounts.</p>
        </div>
        <div style={{ position: 'relative', minWidth: 260 }}>
          <span style={{ position: 'absolute', left: 10, top: 9, color: 'var(--muted)' }}>
            <Icon name="search" size={16} />
          </span>
          <input placeholder="Search name, email or phone…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 34 }} />
        </div>
      </div>

      <div className="card">
        {users.length === 0 ? (
          <EmptyState icon="users" title="No riders found" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Rider</th><th>Pickup → Drop</th><th>Schedule</th><th>Subscription</th><th>Status</th><th>Joined</th><th></th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{u.name}</div>
                      <div className="small muted">{u.email} · {u.phone}</div>
                    </td>
                    <td className="small">{u.pickup_location || '—'}<div className="muted">→ {u.drop_location || '—'}</div></td>
                    <td className="small">{u.pickup_time || '—'}<div className="muted">{u.drop_time || '—'}</div></td>
                    <td>{u.sub_status ? <Badge status={u.sub_status} /> : <span className="badge badge-neutral">none</span>}</td>
                    <td><Badge status={u.status} /></td>
                    <td className="small muted">{fmtDate(u.created_at)}</td>
                    <td>
                      <button
                        className={`btn btn-sm ${u.status === 'active' ? 'btn-outline btn-danger' : 'btn-outline'}`}
                        disabled={busy === u.id}
                        onClick={() => toggle(u)}
                      >
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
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
