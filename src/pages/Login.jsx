import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../context/useAuth.js'

const roles = [
  { value: 'user', label: 'Rider', icon: 'user' },
  { value: 'driver', label: 'Driver', icon: 'car' },
  { value: 'admin', label: 'Admin', icon: 'shield' },
]

const demos = [
  { role: 'user', email: 'ananya@smartride.com', password: 'AnanyaPickupDrop@2026', label: 'Rider' },
  { role: 'driver', email: 'rahul@smartride.com', password: 'RahulPickupDrop@2026', label: 'Driver' },
  { role: 'admin', email: 'admin.smart@smartride.com', password: 'SmartRideAdmin@2026', label: 'Admin' },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', role: 'user' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = await login(form.email, form.password, form.role)
      navigate(`/${user.role}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const fill = (d) => {
    setForm({ email: d.email, password: d.password, role: d.role })
    setError('')
  }

  return (
    <div className="login-panel">
      <div className="login-card">
        <div className="row" style={{ justifyContent: 'center', marginBottom: 6 }}>
          <Icon name="bus" size={26} style={{ color: 'var(--primary)' }} />
          <span style={{ fontWeight: 800, fontSize: 20 }}>Smart Ride</span>
        </div>
        <p className="center small muted" style={{ marginBottom: 18 }}>
          Log in to your {form.role === 'user' ? 'rider' : form.role} account
        </p>

        <form onSubmit={submit}>
          <div className="field">
            <label>I am a</label>
            <div className="grid grid-3" style={{ gap: 8 }}>
              {roles.map((r) => (
                <button
                  type="button"
                  key={r.value}
                  onClick={() => setForm((f) => ({ ...f, role: r.value }))}
                  className="btn btn-sm"
                  style={{
                    background: form.role === r.value ? 'var(--primary)' : '#f3f4f6',
                    color: form.role === r.value ? '#fff' : '#374151',
                    borderColor: form.role === r.value ? 'var(--primary)' : 'transparent',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '10px 4px',
                  }}
                >
                  <Icon name={r.icon} size={17} />
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Email</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          {error && <div className="alert alert-error mb">{error}</div>}

          <button className="btn btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Log in'}
          </button>
        </form>

        <div className="demo-box">
          <b>Demo accounts</b> — click to fill:
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            {demos.map((d) => (
              <button key={d.role} type="button" className="btn btn-outline btn-sm" onClick={() => fill(d)}>
                {d.label}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>
            <code>{form.email || 'ananya@smartride.com'}</code> / <code>{form.password || 'AnanyaPickupDrop@2026'}</code>
          </div>
        </div>

        <p className="center small muted mt">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
