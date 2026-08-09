import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, CartesianGrid,
} from 'recharts'
import { api, fmt } from '../../api.js'
import { StatCard, EmptyState } from '../../components/ui.jsx'

const COLORS = ['#1d4ed8', '#7c3aed', '#f59e0b', '#16a34a', '#dc2626']

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api('/admin/stats'), api('/admin/analytics')])
      .then(([s, a]) => { setStats(s); setAnalytics(a) })
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!stats || !analytics) return <EmptyState title="Loading analytics…" icon="refresh" />

  return (
    <>
      <div className="grid grid-4 mb">
        <StatCard label="Active subscribers" value={stats.activeSubs} icon="users" color="#1d4ed8" bg="#dbeafe" />
        <StatCard label="Total revenue" value={fmt(stats.revenue)} icon="wallet" color="#16a34a" bg="#dcfce7" sub="lifetime" />
        <StatCard label="Active routes" value={stats.routes} icon="route" color="#7c3aed" bg="#ede9fe" />
        <StatCard label="Open complaints" value={stats.openComplaints} icon="bell" color="#dc2626" bg="#fee2e2" />
      </div>

      <div className="grid grid-4 mb">
        <StatCard label="Riders" value={stats.totalUsers} icon="user" color="#0ea5e9" bg="#e0f2fe" />
        <StatCard label="Drivers" value={stats.totalDrivers} icon="car" color="#d97706" bg="#fef3c7" sub={`${stats.unverifiedDrivers} unverified`} />
        <StatCard label="Pending payouts" value={fmt(stats.pendingPayouts)} icon="clock" color="#dc2626" bg="#fee2e2" />
        <StatCard label="Active SOS" value={stats.activeSos} icon="alert" color="#b91c1c" bg="#fee2e2" sub={stats.activeSos ? 'respond now' : 'all clear'} />
      </div>

      <div className="grid grid-2 mb">
        <div className="card">
          <h3>Monthly revenue (6 months)</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f4" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => '₹' + (v / 1000) + 'k'} />
                <Tooltip formatter={(v) => fmt(v)} cursor={{ fill: '#f1f5ff' }} />
                <Bar dataKey="revenue" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3>Active subscriptions by plan</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.planDistribution} dataKey="c" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {analytics.planDistribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${v} subscribers`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
            {analytics.planDistribution.map((p, i) => (
              <span key={p.name} className="small muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 12 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: COLORS[i % COLORS.length] }} />
                {p.name.replace(' Pass', '')} · {p.c}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Top routes by riders</h3>
          {analytics.topRoutes.length === 0 ? (
            <EmptyState icon="route" title="No routes" />
          ) : (
            analytics.topRoutes.map((r) => (
              <div key={r.name} className="mb">
                <div className="spread small">
                  <span style={{ fontWeight: 600 }}>{r.name}</span>
                  <span className="muted">{r.c} riders</span>
                </div>
                <div style={{ height: 8, background: '#eef0f4', borderRadius: 6, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${(r.c / Math.max(...analytics.topRoutes.map((x) => x.c))) * 100}%`,
                      background: 'linear-gradient(90deg,#1d4ed8,#7c3aed)',
                      borderRadius: 6,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3>Quick actions</h3>
          <div className="grid grid-2" style={{ gap: 10 }}>
            {[
              ['SOS Alerts', '/admin/sos'],
              ['Users', '/admin/users'],
              ['Drivers', '/admin/drivers'],
              ['Routes', '/admin/routes'],
              ['Plans', '/admin/plans'],
              ['Complaints', '/admin/complaints'],
              ['Payouts', '/admin/payouts'],
            ].map(([label, to]) => (
              <Link key={to} to={to} className="btn btn-outline btn-sm" style={{ justifyContent: 'flex-start', padding: '12px' }}>
                {label}
              </Link>
            ))}
          </div>
          <div className="alert alert-info small mt">
            <b>Ride activity (last 7 days):</b> {analytics.ridesToday.reduce((a, r) => a + r.c, 0)} ride records tracked.
          </div>
        </div>
      </div>
    </>
  )
}
