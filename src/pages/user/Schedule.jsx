import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Spinner } from '../../components/ui.jsx'

export default function UserSchedule() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/user/schedule').then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!data) return <Spinner />

  const { sub, profile, route, driver, todayRide, recentRides } = data

  return (
    <>
      {!sub && (
        <div className="alert alert-warning mb" style={{ background: 'var(--warning-light)', color: 'var(--warning)', border: '1px solid #fde68a' }}>
          No active subscription. <Link to="/user/plans">Subscribe now</Link> to see your fixed schedule.
        </div>
      )}

      <div className="grid grid-2">
        <div className="card">
          <h3>Fixed schedule</h3>
          {profile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="row">
                <span className="notif-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><Icon name="pin" size={17} /></span>
                <div>
                  <div className="small muted">Pickup · {profile.pickup_time || '—'}</div>
                  <div style={{ fontWeight: 700 }}>{profile.pickup_location || 'Set pickup in profile'}</div>
                </div>
              </div>
              <div style={{ width: 2, height: 16, marginLeft: 17, background: 'var(--border)' }} />
              <div className="row">
                <span className="notif-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary-dark)' }}><Icon name="pin" size={17} /></span>
                <div>
                  <div className="small muted">Drop · {profile.drop_time || '—'}</div>
                  <div style={{ fontWeight: 700 }}>{profile.drop_location || 'Set drop in profile'}</div>
                </div>
              </div>
              {route && (
                <div className="route-pill" style={{ alignSelf: 'flex-start' }}>
                  <Icon name="route" size={15} /> {route.name}
                </div>
              )}
              <Link to="/user/profile" className="btn btn-outline btn-sm">Edit pickup & drop</Link>
            </div>
          ) : (
            <EmptyState icon="pin" title="No route details" message="Complete your profile to get a fixed schedule." />
          )}
        </div>

        <div className="card">
          <h3>Your driver this cycle</h3>
          {driver ? (
            <>
              <div className="row">
                <span className="avatar" style={{ width: 52, height: 52, fontSize: 20 }}>
                  {driver.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 17 }}>{driver.name}</div>
                  <div className="small muted">{driver.vehicle_model} · {driver.vehicle_no}</div>
                  <div className="small muted"><Icon name="phone" size={13} /> {driver.phone}</div>
                </div>
              </div>
              <div className="row mt">
                <span className="badge badge-success"><Icon name="shieldcheck" size={13} /> Verified driver & vehicle</span>
                <span className="badge badge-info">Same vehicle every day</span>
              </div>
            </>
          ) : (
            <EmptyState icon="car" title="Driver not assigned" message="Your route is awaiting a driver. You'll be notified here as soon as one is assigned." />
          )}
        </div>
      </div>

      <div className="card mt">
        <div className="spread">
          <h3>Today's ride</h3>
          <span className="badge badge-info">{fmtDate(data.today)}</span>
        </div>
        {todayRide ? (
          <div className="row">
            <div className="row" style={{ flex: 1 }}>
              <span className="notif-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary-dark)' }}><Icon name="bus" size={18} /></span>
              <div>
                <div className="small muted">Pickup status</div>
                <Badge status={todayRide.pickup_status} />
              </div>
            </div>
            <div className="row" style={{ flex: 1 }}>
              <span className="notif-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><Icon name="checkcircle" size={18} /></span>
              <div>
                <div className="small muted">Drop status</div>
                <Badge status={todayRide.drop_status} />
              </div>
            </div>
          </div>
        ) : (
          <EmptyState icon="calendar" title="No ride logged for today" message="If you're on an active route, your driver logs attendance and today's ride appears here." />
        )}
      </div>

      <div className="card mt">
        <h3>Recent ride history</h3>
        {recentRides.length === 0 ? (
          <EmptyState icon="calendar" title="No ride history" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Pickup</th><th>Drop</th></tr>
              </thead>
              <tbody>
                {recentRides.map((r) => (
                  <tr key={r.id}>
                    <td>{fmtDate(r.date)}</td>
                    <td><Badge status={r.pickup_status} /></td>
                    <td><Badge status={r.drop_status} /></td>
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
