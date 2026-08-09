import { useEffect, useState } from 'react'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import SosButton from '../../components/SosButton.jsx'
import { EmptyState, Field, Spinner } from '../../components/ui.jsx'

export default function UserEmergency() {
  const [contacts, setContacts] = useState(null)
  const [alerts, setAlerts] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', relation: '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const load = () =>
    Promise.all([api('/user/emergency-contacts'), api('/sos')])
      .then(([c, s]) => { setContacts(c.contacts); setAlerts(s.alerts) })
      .catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const addContact = async () => {
    if (!form.name || !form.phone) return setMsg('Name and phone are required.')
    setSaving(true)
    setMsg('')
    try {
      await api('/user/emergency-contacts', { method: 'POST', body: form })
      setForm({ name: '', phone: '', relation: '' })
      setMsg('Contact added.')
      load()
    } catch (e) {
      setMsg(e.message)
    } finally {
      setSaving(false)
    }
  }

  const removeContact = async (id) => {
    await api(`/user/emergency-contacts/${id}`, { method: 'DELETE' })
    load()
  }

  if (error) return <div className="alert alert-error">{error}</div>
  if (!contacts || !alerts) return <Spinner />

  const activeAlerts = alerts.filter((a) => a.status === 'active')

  return (
    <>
      <div className="sos-panel mb">
        <div>
          <h3>Emergency SOS</h3>
          <p>Tap SOS in an emergency. Your live location is shared with the control room and {contacts.length} saved contact{contacts.length === 1 ? '' : 's'}.</p>
        </div>
        <SosButton round label="SOS" />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Emergency contacts</h3>
          <p className="small muted" style={{ marginTop: 0 }}>Notified automatically when you raise an SOS.</p>
          {contacts.length === 0 ? (
            <EmptyState icon="user" title="No contacts saved" message="Add family or friends so they can be alerted in an emergency." />
          ) : (
            contacts.map((c) => (
              <div className="contact-chip" key={c.id}>
                <div>
                  <div style={{ fontWeight: 700 }}>{c.name}</div>
                  <div className="small muted">{c.phone}{c.relation ? ` · ${c.relation}` : ''}</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => removeContact(c.id)} title="Remove contact">
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))
          )}
          <div className="grid grid-2" style={{ marginTop: 12, gap: 10 }}>
            <Field label="Name">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ravi Iyer" />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile" />
            </Field>
          </div>
          <div className="row" style={{ marginTop: 10, gap: 10 }}>
            <Field label="Relation">
              <input value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="e.g. Father" />
            </Field>
            <div style={{ alignSelf: 'flex-end' }}>
              <button className="btn" onClick={addContact} disabled={saving}>
                <Icon name="plus" size={16} /> {saving ? 'Adding…' : 'Add'}
              </button>
            </div>
          </div>
          {msg && <div className="small" style={{ marginTop: 8, color: msg.includes('error') || msg.includes('required') ? 'var(--danger)' : 'var(--success)' }}>{msg}</div>}
        </div>

        <div className="card">
          <h3>SOS history</h3>
          {activeAlerts.length > 0 && (
            <div className="alert alert-error mb">
              <b>{activeAlerts.length} active alert{activeAlerts.length === 1 ? '' : 's'}.</b> The control room has been notified. Help is on the way.
            </div>
          )}
          {alerts.length === 0 ? (
            <EmptyState icon="shieldcheck" title="No SOS raised" message="If you ever need help, tap the SOS button — we'll take it from there." />
          ) : (
            alerts.map((a) => (
              <div className="notif-row" key={a.id}>
                <span className="notif-icon" style={{ background: a.status === 'active' ? 'var(--danger-light, #fee2e2)' : '#dcfce7', color: a.status === 'active' ? '#dc2626' : '#16a34a' }}>
                  <Icon name="alert" size={17} />
                </span>
                <div>
                  <div className="spread">
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>SOS #{a.id}</div>
                    <span className={`badge badge-${a.status === 'active' ? 'danger' : 'success'}`}>{a.status}</span>
                  </div>
                  <div className="small muted">{a.message || 'No message'}</div>
                  <div className="small muted" style={{ marginTop: 3, fontSize: 11.5 }}>{fmtDate(a.created_at)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}
