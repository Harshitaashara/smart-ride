import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Modal, Spinner } from '../../components/ui.jsx'

const emptyForm = { name: '', pickup_location: '', drop_location: '', route_time: '', vehicle_no: '', driver_id: '' }

export default function AdminRoutes() {
  const [routes, setRoutes] = useState([])
  const [drivers, setDrivers] = useState([])
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [manage, setManage] = useState(null)
  const [subs, setSubs] = useState(null)

  const load = () =>
    Promise.all([api('/admin/routes'), api('/admin/drivers')])
      .then(([r, d]) => { setRoutes(r.routes); setDrivers(d.drivers) })
      .catch((e) => setError(e.message))

  useEffect(() => { load() }, [])

  const openNew = () => { setEditing({ id: null }); setForm(emptyForm); setError('') }
  const openEdit = (route) => {
    setEditing({ id: route.id })
    setForm({
      name: route.name,
      pickup_location: route.pickup_location,
      drop_location: route.drop_location,
      route_time: route.route_time || '',
      vehicle_no: route.vehicle_no || '',
      driver_id: route.driver_id || '',
    })
    setError('')
  }

  const save = async (e) => {
    e.preventDefault()
    try {
      if (editing.id) {
        await api(`/admin/routes/${editing.id}`, { method: 'PUT', body: form })
      } else {
        await api('/admin/routes', { method: 'POST', body: form })
      }
      setEditing(null)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (route) => {
    if (!window.confirm(`Delete route "${route.name}"?`)) return
    await api(`/admin/routes/${route.id}`, { method: 'DELETE' })
    load()
  }

  const openManage = async (route) => {
    setManage(route)
    const d = await api(`/admin/routes/${route.id}/users`)
    setSubs(d)
  }

  const addUser = async (userId) => {
    await api(`/admin/routes/${manage.id}/users`, { method: 'POST', body: { user_id: userId } })
    openManage(manage)
  }

  const removeUser = async (userId) => {
    await api(`/admin/routes/${manage.id}/users/${userId}`, { method: 'DELETE' })
    openManage(manage)
  }

  if (error && !editing && !manage) return <div className="alert alert-error">{error}</div>
  if (!routes.length && !routes) return <Spinner />

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Route management</h2>
          <p className="small muted">Create routes, assign drivers and manage which riders ride where.</p>
        </div>
        <button className="btn" onClick={openNew}><Icon name="plus" size={16} /> New route</button>
      </div>

      <div className="card">
        {routes.length === 0 ? (
          <EmptyState icon="route" title="No routes yet" message="Create your first route to assign riders and drivers." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Route</th><th>Pickup â†’ Drop</th><th>Time</th><th>Driver</th><th>Vehicle</th><th>Riders</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {routes.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700 }}>{r.name}</td>
                    <td className="small">{r.pickup_location} â†’ {r.drop_location}</td>
                    <td>{r.route_time || 'â€”'}</td>
                    <td className="small">
                      {r.driver_name ? (
                        <div>
                          <div style={{ fontWeight: 600 }}>{r.driver_name}</div>
                          <div className="muted">{r.driver_phone}</div>
                        </div>
                      ) : <span className="badge badge-warning">unassigned</span>}
                    </td>
                    <td className="small">{r.vehicle_no || 'â€”'}</td>
                    <td><span className="badge badge-info">{r.user_count} riders</span></td>
                    <td><Badge status={r.active ? 'active' : 'inactive'} /></td>
                    <td>
                      <div className="row" style={{ gap: 6 }}>
                        <button className="btn btn-sm btn-outline" onClick={() => openManage(r)}><Icon name="users" size={14} /> Riders</button>
                        <button className="btn btn-sm btn-outline" onClick={() => openEdit(r)}><Icon name="edit" size={14} /></button>
                        <button className="btn btn-sm btn-outline btn-danger" onClick={() => remove(r)}><Icon name="trash" size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit route' : 'New route'}>
        <form onSubmit={save}>
          <div className="field">
            <label>Route name</label>
            <input required placeholder="e.g. Green Valley - Tech Park" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label>Pickup location</label>
              <input required value={form.pickup_location} onChange={(e) => setForm({ ...form, pickup_location: e.target.value })} />
            </div>
            <div className="field">
              <label>Drop location</label>
              <input required value={form.drop_location} onChange={(e) => setForm({ ...form, drop_location: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label>Route time</label>
              <input type="time" value={form.route_time} onChange={(e) => setForm({ ...form, route_time: e.target.value })} />
            </div>
            <div className="field">
              <label>Vehicle number</label>
              <input placeholder="MH-01-AB-4821" value={form.vehicle_no} onChange={(e) => setForm({ ...form, vehicle_no: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Assign driver</label>
            <select value={form.driver_id} onChange={(e) => setForm({ ...form, driver_id: e.target.value })}>
              <option value="">Unassigned</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} {d.verification_status !== 'verified' ? '(unverified)' : ''}
                </option>
              ))}
            </select>
          </div>
          {error && <div className="alert alert-error mb">{error}</div>}
          <button className="btn btn-block">{editing?.id ? 'Save changes' : 'Create route'}</button>
        </form>
      </Modal>

      <Modal open={Boolean(manage)} onClose={() => setManage(null)} title={`Manage riders Â· ${manage?.name || ''}`} width={560}>
        {subs && (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Rider</th><th>Pickup â†’ Drop</th><th></th></tr>
                </thead>
                <tbody>
                  {subs.subscribers.length === 0 && (
                    <tr><td colSpan={3} className="center muted">No riders on this route yet</td></tr>
                  )}
                  {subs.subscribers.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.name}<div className="small muted">{u.email}</div></td>
                      <td className="small">{u.pickup_location || 'â€”'} â†’ {u.drop_location || 'â€”'}</td>
                      <td>
                        <button className="btn btn-sm btn-outline btn-danger" onClick={() => removeUser(u.id)}><Icon name="trash" size={14} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt">
              <label>Add rider</label>
              <select
                value=""
                onChange={(e) => e.target.value && addUser(e.target.value)}
                style={{ marginBottom: 0 }}
              >
                <option value="">Select a rider to addâ€¦</option>
                {subs.available.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
            </div>
          </>
        )}
      </Modal>
    </>
  )
}
