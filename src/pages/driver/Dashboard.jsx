import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fmt, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { StatCard, EmptyState, Spinner } from '../../components/ui.jsx'

export default function DriverDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)

  const load = () => api('/driver/overview').then(setData).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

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

  if (error) return <div className="alert alert-error">{error}</div>
  if (!data) return <Spinner />

  const { profile, route, attendance, presentDays, earnings, pendingPayout, today } = data
  const markedToday = attendance.some((a) => a.date === today)

  return (
    <>
      {!markedToday ? (
        <div className="banner">
          <div>
            <h2>Ready for today's rides?</h2>
            <p>Start your day to mark attendance and open today's rider list for {route ? route.name : 'your route'}.</p>
          </div>
          <button className="btn btn-light" onClick={startDay} disabled={starting}>
            <Icon name="checkcircle" size={17} /> {starting ? 'Startingâ€¦' : 'Start today'}
          </button>
        </div>
      ) : (
        <div className="banner">
          <div>
            <h2>Good morning! Attendance logged for today.</h2>
            <p>Your riders are listed on the route page â€” update pickup and drop status as you go.</p>
          </div>
          <Link to="/driver/route" className="btn btn-light">Open route â†’</Link>
        </div>
      )}

      <div className="grid grid-4 mb">
        <StatCard label="Assigned route" value={route ? route.name.split(' - ')[0] : 'Unassigned'} icon="route" color="#1d4ed8" bg="#dbeafe" sub={route ? route.route_time : 'No route yet'} />
        <StatCard label="Present days" value={presentDays} icon="calendar" color="#16a34a" bg="#dcfce7" sub="last 14 days" />
        <StatCard label="Earnings" value={fmt(earnings)} icon="wallet" color="#d97706" bg="#fef3c7" sub={`â‚¹${profile.payout_rate || 0}/day rate`} />
        <StatCard label="Pending payout" value={fmt(pendingPayout)} icon="bank" color="#7c3aed" bg="#ede9fe" sub="waiting for admin" />
      </div>

      <div className="grid grid-2 mb">
        <Link to="/driver/tracking" className="btn btn-outline" style={{ justifyContent: 'space-between', padding: '14px 18px' }}>
          <span className="row" style={{ gap: 10 }}>
            <span className="stat-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}><Icon name="pin" size={18} /></span>
            <span>
              <b>Go live with GPS</b>
              <div className="small muted">Share your vehicle position so riders can track you</div>
            </span>
          </span>
          <span>→</span>
        </Link>
        <Link to="/driver/tracking" className="btn btn-outline" style={{ justifyContent: 'space-between', padding: '14px 18px', borderColor: '#fecaca', color: '#b91c1c' }}>
          <span className="row" style={{ gap: 10 }}>
            <span className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}><Icon name="alert" size={18} /></span>
            <span>
              <b>Driver safety SOS</b>
              <div className="small muted">Raise an alert in an emergency — we'll dispatch help</div>
            </span>
          </span>
          <span>→</span>
        </Link>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Verification status</h3>
          {profile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                ['Documents', profile.documents_status],
                ['Verification', profile.verification_status],
                ['Vehicle', profile.vehicle_no ? `${profile.vehicle_model} Â· ${profile.vehicle_no}` : 'Not added'],
                ['License', profile.license_no || 'Not added'],
              ].map(([label, value]) => (
                <div className="row between" key={label}>
                  <span className="small muted">{label}</span>
                  <span className={`badge badge-${value === 'verified' || value === 'present' ? 'success' : value === 'pending' || value === 'under_review' ? 'warning' : value === 'rejected' ? 'danger' : 'neutral'}`}>
                    {value || 'â€”'}
                  </span>
                </div>
              ))}
              <Link to="/driver/onboarding" className="btn btn-outline btn-sm">Update onboarding</Link>
            </div>
          ) : (
            <EmptyState icon="doc" title="Complete onboarding" message="Add license and vehicle details to get verified." />
          )}
        </div>

        <div className="card">
          <h3>Recent attendance</h3>
          {attendance.length === 0 ? (
            <EmptyState icon="calendar" title="No attendance yet" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Date</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {attendance.slice(0, 7).map((a) => (
                    <tr key={a.id}>
                      <td>{fmtDate(a.date)}</td>
                      <td>
                        <span className={`badge badge-${a.status === 'present' ? 'success' : a.status === 'absent' ? 'danger' : 'warning'}`}>{a.status.replace(/_/g, ' ')}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
