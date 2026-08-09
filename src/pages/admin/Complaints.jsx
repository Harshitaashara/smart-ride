import { useEffect, useState } from 'react'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Modal, Spinner } from '../../components/ui.jsx'

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([])
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)
  const [form, setForm] = useState({ status: 'in_progress', admin_response: '' })

  const load = () => api('/admin/complaints').then((d) => setComplaints(d.complaints)).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!complaints) return <Spinner />

  const openTicket = (c) => {
    setOpen(c)
    setForm({ status: c.status === 'resolved' ? 'resolved' : 'in_progress', admin_response: c.admin_response || '' })
  }

  const save = async (e) => {
    e.preventDefault()
    await api(`/admin/complaints/${open.id}`, { method: 'PUT', body: form })
    setOpen(null)
    load()
  }

  const openCount = complaints.filter((c) => c.status !== 'resolved').length

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Complaint management</h2>
          <p className="small muted">{openCount} open Â· respond on the same ticket to keep riders informed.</p>
        </div>
      </div>

      <div className="card">
        {complaints.length === 0 ? (
          <EmptyState icon="alert" title="No complaints" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {complaints.map((c) => (
              <div key={c.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
                <div className="spread">
                  <div>
                    <div style={{ fontWeight: 700 }}>{c.subject}</div>
                    <div className="small muted">{c.user_name} Â· {c.user_email} Â· {fmtDate(c.created_at)}</div>
                  </div>
                  <div className="row">
                    <Badge status={c.status} />
                    <button className="btn btn-sm btn-outline" onClick={() => openTicket(c)}><Icon name="edit" size={14} /> Respond</button>
                  </div>
                </div>
                <div className="small mt" style={{ marginTop: 10 }}>{c.message}</div>
                {c.admin_response && (
                  <div className="small mt" style={{ marginTop: 8, background: 'var(--primary-light)', padding: '8px 10px', borderRadius: 8, color: 'var(--primary-dark)' }}>
                    <b>Admin:</b> {c.admin_response}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title="Respond to complaint">
        {open && (
          <form onSubmit={save}>
            <div style={{ background: '#f8fafc', borderRadius: 9, padding: 12, marginBottom: 14 }}>
              <div style={{ fontWeight: 700 }}>{open.subject}</div>
              <div className="small muted mt">{open.message}</div>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <div className="field">
              <label>Response to rider</label>
              <textarea rows={4} required placeholder="Your response is sent to the rider's notificationsâ€¦" value={form.admin_response} onChange={(e) => setForm({ ...form, admin_response: e.target.value })} />
            </div>
            <button className="btn btn-block">Send response</button>
          </form>
        )}
      </Modal>
    </>
  )
}
