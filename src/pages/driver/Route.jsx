import { useEffect, useState } from 'react'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Spinner } from '../../components/ui.jsx'

export default function DriverRoute() {
  const [data, setData] = useState(null)
  const [rides, setRides] = useState({})
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const load = () =>
    Promise.all([api('/driver/route'), api('/driver/attendance')]).then(([r, a]) => {
      const today = new Date().toISOString().slice(0, 10)
      const rideMap = {}
      for (const u of r.users || []) {
        rideMap[u.id] = { pickup: u.today_pickup || '', drop: u.today_drop || '' }
      }
      setRides({ today, started: a.attendance.some((x) => x.date === today), map: rideMap })
      setData({ ...r, attendance: a.attendance })
    }).catch((e) => setError(e.message))

  useEffect(() => { load() }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!data) return <Spinner />

  const { route, users, attendance } = data
  const today = new Date().toISOString().slice(0, 10)
  const started = attendance.some((x) => x.date === today)

  const startDay = async () => {
    setStarting(true)
    try {
      await api('/driver/start-day', { method: 'POST' })
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setStarting(false)
    }
  }

  const updateRide = async (userId, field, value) => {
    setBusyId(userId)
    try {
      await api(`/driver/rides/${userId}`, { method: 'POST', body: { [field]: value } })
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  if (!route) {
    return (
      <div className="card">
        <EmptyState icon="route" title="No route assigned" message="Once admin assigns a route to you, your rider list and schedule will appear here." />
      </div>
    )
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2>{route.name}</h2>
          <p className="small muted">
            {route.pickup_location} â†’ {route.drop_location} Â· {route.route_time} daily Â· Vehicle {route.vehicle_no || 'â€”'}
          </p>
        </div>
        {!started ? (
          <button className="btn" onClick={startDay} disabled={starting}>
            <Icon name="checkcircle" size={16} /> {starting ? 'Startingâ€¦' : 'Start day (mark attendance)'}
          </button>
        ) : (
          <span className="badge badge-success"><Icon name="check" size={13} /> Day started for {fmtDate(today)}</span>
        )}
      </div>

      <div className="card">
        <div className="spread">
          <h3>Assigned riders ({users.length})</h3>
          <span className="badge badge-info">Active subscriptions only</span>
        </div>
        {users.length === 0 ? (
          <EmptyState icon="users" title="No riders assigned yet" message="Riders with active subscriptions on this route will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rider</th><th>Pickup</th><th>Drop</th><th>Pickup status</th><th>Drop status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{u.name}</div>
                      <div className="small muted">{u.phone}</div>
                    </td>
                    <td className="small">{u.pickup_location}<div className="muted">{u.pickup_time}</div></td>
                    <td className="small">{u.drop_location}<div className="muted">{u.drop_time}</div></td>
                    <td>
                      {!started ? <span className="small muted">â€”</span> : (
                        <select
                          value={rides.map?.[u.id]?.pickup || ''}
                          onChange={(e) => updateRide(u.id, 'pickup_status', e.target.value)}
                          disabled={busyId === u.id}
                          style={{ width: 'auto', padding: '5px 8px' }}
                        >
                          <option value="">Selectâ€¦</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="picked_up">Picked up</option>
                          <option value="no_show">No show</option>
                        </select>
                      )}
                    </td>
                    <td>
                      {!started ? <span className="small muted">â€”</span> : (
                        <select
                          value={rides.map?.[u.id]?.drop || ''}
                          onChange={(e) => updateRide(u.id, 'drop_status', e.target.value)}
                          disabled={busyId === u.id}
                          style={{ width: 'auto', padding: '5px 8px' }}
                        >
                          <option value="">Selectâ€¦</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="dropped">Dropped</option>
                          <option value="no_show">No show</option>
                        </select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card mt">
        <h3>Today's status</h3>
        <div className="row">
          <Badge status="scheduled" /> scheduled Â· <Badge status="picked_up" /> picked up Â· <Badge status="dropped" /> dropped Â· <Badge status="no_show" /> no show
        </div>
      </div>
    </>
  )
}
