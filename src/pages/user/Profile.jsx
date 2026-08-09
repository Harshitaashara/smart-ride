import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Spinner } from '../../components/ui.jsx'

const prefOptions = ['AC Sedan', 'AC SUV', 'EV Car', 'Mini', 'No preference']

export default function UserProfile() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api('/user/profile')
      .then((d) => {
        setProfile(d.profile)
        setForm({
          pickup_location: d.profile.pickup_location || '',
          drop_location: d.profile.drop_location || '',
          pickup_time: d.profile.pickup_time || '',
          drop_time: d.profile.drop_time || '',
          vehicle_preference: d.profile.vehicle_preference || '',
        })
      })
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!profile) return <Spinner />

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg('')
    try {
      const d = await api('/user/profile', { method: 'PUT', body: form })
      setProfile(d.profile)
      setMsg('Profile updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <div className="grid grid-2">
      <div className="card">
        <h3>Pickup & drop details</h3>
        <p className="small muted mb">
          These are the fixed stops used for your subscription schedule and route assignment.
        </p>
        <form onSubmit={save}>
          <div className="field">
            <label>Pickup location</label>
            <input value={form.pickup_location} onChange={set('pickup_location')} placeholder="e.g. Green Valley Phase 2" />
          </div>
          <div className="field">
            <label>Drop location</label>
            <input value={form.drop_location} onChange={set('drop_location')} placeholder="e.g. Tech Park Tower B" />
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label>Pickup time</label>
              <input type="time" value={form.pickup_time} onChange={set('pickup_time')} />
            </div>
            <div className="field">
              <label>Drop time</label>
              <input type="time" value={form.drop_time} onChange={set('drop_time')} />
            </div>
          </div>
          <div className="field">
            <label>Vehicle preference</label>
            <select value={form.vehicle_preference} onChange={set('vehicle_preference')}>
              <option value="">No preference</option>
              {prefOptions.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          {msg && <div className="alert alert-success mb">{msg}</div>}
          <button className="btn" disabled={saving}>
            <Icon name="check" size={16} /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </div>

      <div>
        <div className="card mb">
          <h3>How matching works</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { icon: 'pin', t: 'Fixed stops', d: 'Your pickup and drop points define which route you belong to.' },
              { icon: 'clock', t: 'Fixed timings', d: 'Pickup and drop times stay constant every working day.' },
              { icon: 'car', t: 'Vehicle preference', d: 'We try to match a vehicle that fits your preference.' },
              { icon: 'route', t: 'Route assignment', d: 'After subscribing, admin assigns you to the best matching route.' },
            ].map((f) => (
              <div className="row" key={f.t} style={{ alignItems: 'flex-start' }}>
                <span className="notif-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary-dark)' }}>
                  <Icon name={f.icon} size={17} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{f.t}</div>
                  <div className="small muted">{f.d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>Current profile</h3>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><td className="small muted">Pickup</td><td style={{ fontWeight: 600 }}>{profile.pickup_location || '—'}</td></tr>
                <tr><td className="small muted">Drop</td><td style={{ fontWeight: 600 }}>{profile.drop_location || '—'}</td></tr>
                <tr><td className="small muted">Pickup time</td><td style={{ fontWeight: 600 }}>{profile.pickup_time || '—'}</td></tr>
                <tr><td className="small muted">Drop time</td><td style={{ fontWeight: 600 }}>{profile.drop_time || '—'}</td></tr>
                <tr><td className="small muted">Vehicle preference</td><td style={{ fontWeight: 600 }}>{profile.vehicle_preference || '—'}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
