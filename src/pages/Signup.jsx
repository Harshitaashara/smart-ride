import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../context/useAuth.js'

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'user',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setBusy(true)
    try {
      const user = await signup(form)
      navigate(`/${user.role}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-panel">
      <div className="login-card">
        <div className="row" style={{ justifyContent: 'center', marginBottom: 6 }}>
          <Icon name="bus" size={26} style={{ color: 'var(--primary)' }} />
          <span style={{ fontWeight: 800, fontSize: 20 }}>Smart Ride</span>
        </div>
        <p className="center small muted" style={{ marginBottom: 18 }}>
          Create your account
        </p>

        <form onSubmit={submit}>
          <div className="field">
            <label>I am joining as</label>
            <div className="grid grid-2" style={{ gap: 8 }}>
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'user' })}
                className="btn btn-sm"
                style={{
                  background: form.role === 'user' ? 'var(--primary)' : '#f3f4f6',
                  color: form.role === 'user' ? '#fff' : '#374151',
                  borderColor: form.role === 'user' ? 'var(--primary)' : 'transparent',
                }}
              >
                <Icon name="user" size={16} /> Rider (commuter)
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'driver' })}
                className="btn btn-sm"
                style={{
                  background: form.role === 'driver' ? 'var(--primary)' : '#f3f4f6',
                  color: form.role === 'driver' ? '#fff' : '#374151',
                  borderColor: form.role === 'driver' ? 'var(--primary)' : 'transparent',
                }}
              >
                <Icon name="car" size={16} /> Driver partner
              </button>
            </div>
          </div>

          <div className="field">
            <label>Full name</label>
            <input
              required
              placeholder="Your name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-2" style={{ gap: 10 }}>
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
              <label>Mobile</label>
              <input
                type="tel"
                placeholder="10-digit number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label>Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          {error && <div className="alert alert-error mb">{error}</div>}

          <button className="btn btn-block" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="center small muted mt">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  )
}
