import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Spinner } from '../../components/ui.jsx'

export default function DriverOnboarding() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api('/driver/onboarding').then((d) => {
      setProfile(d.profile)
      setForm({
        license_no: d.profile.license_no || '',
        vehicle_no: d.profile.vehicle_no || '',
        vehicle_model: d.profile.vehicle_model || '',
        experience_years: d.profile.experience_years || '',
      })
    }).catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!profile) return <Spinner />

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg('')
    try {
      const d = await api('/driver/onboarding', { method: 'POST', body: form })
      setProfile(d.profile)
      setMsg('Documents submitted for verification. Admin will review shortly.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const statusColor = (s) => (s === 'verified' ? 'success' : s === 'under_review' ? 'warning' : s === 'rejected' ? 'danger' : 'neutral')

  return (
    <div className="grid grid-2">
      <div className="card">
        <h3>Driver onboarding</h3>
        <p className="small muted mb">
          Submit your driving license and vehicle details. Verification typically completes within 24 hours.
        </p>
        <form onSubmit={submit}>
          <div className="field">
            <label>Driving license number</label>
            <input required placeholder="e.g. DL-2023-4821" value={form.license_no} onChange={set('license_no')} />
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label>Vehicle number</label>
              <input required placeholder="e.g. MH-01-AB-4821" value={form.vehicle_no} onChange={set('vehicle_no')} />
            </div>
            <div className="field">
              <label>Vehicle model</label>
              <input required placeholder="e.g. Toyota Innova" value={form.vehicle_model} onChange={set('vehicle_model')} />
            </div>
          </div>
          <div className="field">
            <label>Years of driving experience</label>
            <input type="number" min={0} max={50} value={form.experience_years} onChange={set('experience_years')} />
          </div>
          {msg && <div className="alert alert-success mb">{msg}</div>}
          {error && <div className="alert alert-error mb">{error}</div>}
          <button className="btn" disabled={saving}>
            <Icon name="check" size={16} /> {saving ? 'Submitting…' : 'Submit for verification'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>Verification status</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            ['Documents status', profile.documents_status],
            ['Verification', profile.verification_status],
          ].map(([label, value]) => (
            <div key={label} className="row between" style={{ borderBottom: '1px solid #f1f1f4', paddingBottom: 10 }}>
              <span className="small muted">{label}</span>
              <span className={`badge badge-${statusColor(value)}`}>
                {value === 'under_review' ? 'Under review' : value}
              </span>
            </div>
          ))}
          <div className="alert alert-info small mt">
            <Icon name="shield" size={14} /> A verified driver is eligible for route assignment and payouts. Ride status is
            tracked daily via attendance.
          </div>
          <div className="row">
            <span className="badge badge-info"><Icon name="doc" size={13} /> License: {profile.license_no || '—'}</span>
            <span className="badge badge-info"><Icon name="car" size={13} /> {profile.vehicle_model || '—'} {profile.vehicle_no || ''}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
