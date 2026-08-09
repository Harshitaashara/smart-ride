import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fmt, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { StatCard, Badge, EmptyState } from '../../components/ui.jsx'
import { useAuth } from '../../context/useAuth.js'

export default function UserDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api('/user/schedule'),
      api('/user/subscriptions'),
      api('/user/notifications'),
      api('/user/payments'),
    ])
      .then(([schedule, subs, notif, pays]) => setData({ schedule, subs, notif, pays }))
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!data) return <EmptyState title="Loading your dashboard…" icon="refresh" />

  const { schedule, subs, notif, pays } = data
  const active = subs.active
  const daysLeft = active
    ? Math.max(0, Math.ceil((new Date(active.end_date) - new Date()) / 86400000))
    : 0
  const unread = notif.notifications.filter((n) => !n.read).length

  return (
    <>
      <div className="banner">
        <div>
          <h2>Hi {user?.name?.split(' ')[0]}, welcome back!</h2>
          <p>
            {active
              ? `Your ${active.plan_name} is active until ${fmtDate(active.end_date)} (${daysLeft} days left). Your next pickup is at ${schedule.profile?.pickup_time || '—'} from ${schedule.profile?.pickup_location || 'your pickup point'}.`
              : 'You don\'t have an active subscription. Pick a plan to lock in your daily commute.'}
          </p>
        </div>
        {active ? (
          <Link to="/user/schedule" className="btn btn-light">View schedule</Link>
        ) : (
          <Link to="/user/plans" className="btn btn-light">Subscribe now</Link>
        )}
      </div>

      <div className="grid grid-4 mb">
        <StatCard label="Active pass" value={active ? active.plan_name.replace(' Pass', '') : 'None'} icon="card" color="#16a34a" bg="#dcfce7" sub={active ? `Till ${fmtDate(active.end_date)}` : 'No active plan'} />
        <StatCard label="Days remaining" value={active ? daysLeft : '—'} icon="clock" color="#d97706" bg="#fef3c7" sub={active ? 'of subscription' : 'Subscribe to start'} />
        <StatCard label="Next pickup" value={schedule.profile?.pickup_time || '—'} icon="bus" color="#1d4ed8" bg="#dbeafe" sub={schedule.profile?.pickup_location || 'Set your route in profile'} />
        <StatCard label="Invoices" value={pays.payments.length} icon="wallet" color="#7c3aed" bg="#ede9fe" sub={`${fmt(pays.payments.reduce((a, p) => a + (p.status === 'success' ? p.amount : 0), 0))} paid`} />
      </div>

      <div className="grid grid-2 mb">
        <Link to="/user/tracking" className="btn btn-outline" style={{ justifyContent: 'space-between', padding: '14px 18px' }}>
          <span className="row" style={{ gap: 10 }}>
            <span className="stat-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}><Icon name="pin" size={18} /></span>
            <span>
              <b>Live GPS tracking</b>
              <div className="small muted">Follow your vehicle in real time on the map</div>
            </span>
          </span>
          <span>→</span>
        </Link>
        <Link to="/user/emergency" className="btn btn-outline" style={{ justifyContent: 'space-between', padding: '14px 18px', borderColor: '#fecaca', color: '#b91c1c' }}>
          <span className="row" style={{ gap: 10 }}>
            <span className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}><Icon name="alert" size={18} /></span>
            <span>
              <b>Emergency SOS</b>
              <div className="small muted">One tap alert + saved emergency contacts</div>
            </span>
          </span>
          <span>→</span>
        </Link>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="spread">
            <h3>Your driver & route</h3>
            <Link to="/user/schedule" className="btn btn-ghost btn-sm">Schedule →</Link>
          </div>
          {schedule.driver ? (
            <div className="row">
              <span className="avatar" style={{ width: 46, height: 46, fontSize: 18 }}>
                {schedule.driver.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
              </span>
              <div>
                <div style={{ fontWeight: 700 }}>{schedule.driver.name}</div>
                <div className="small muted">{schedule.driver.vehicle_model} · {schedule.driver.vehicle_no}</div>
                <div className="small muted">{schedule.driver.phone}</div>
              </div>
            </div>
          ) : (
            <EmptyState icon="car" title="No driver assigned yet" message="Route assignment happens after you subscribe and admin allocates your route." />
          )}
          {schedule.route && (
            <div className="route-pill mt" style={{ marginTop: 14 }}>
              <Icon name="route" size={15} /> {schedule.route.name}
            </div>
          )}
        </div>

        <div className="card">
          <div className="spread">
            <h3>Notifications {unread > 0 && <span className="badge badge-info">{unread} new</span>}</h3>
            <button
              className="btn btn-ghost btn-sm"
              onClick={async () => {
                await api('/user/notifications/read-all', { method: 'POST' })
                setData({ ...data, notif: { ...notif, notifications: notif.notifications.map((n) => ({ ...n, read: 1 })) } })
              }}
            >
              Mark all read
            </button>
          </div>
          {notif.notifications.length === 0 ? (
            <EmptyState icon="bell" title="No notifications" />
          ) : (
            notif.notifications.slice(0, 4).map((n) => (
              <div className={`notif-row${!n.read ? ' notif-unread' : ''}`} key={n.id}>
                <span className="notif-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary-dark)' }}>
                  <Icon name={n.type === 'payment' ? 'wallet' : n.type === 'reminder' ? 'clock' : 'bell'} size={17} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{n.title}</div>
                  <div className="small muted">{n.message}</div>
                  <div className="small muted" style={{ marginTop: 3, fontSize: 11.5 }}>{fmtDate(n.created_at)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card mt">
        <div className="spread">
          <h3>Recent rides</h3>
          <Link to="/user/schedule" className="btn btn-ghost btn-sm">Full schedule →</Link>
        </div>
        {schedule.recentRides.length === 0 ? (
          <EmptyState icon="calendar" title="No rides yet" message="Your daily ride records will appear here once you're on a route." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Pickup</th><th>Drop</th></tr>
              </thead>
              <tbody>
                {schedule.recentRides.slice(0, 8).map((r) => (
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
