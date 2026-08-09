import { useEffect, useState } from 'react'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Modal, Spinner } from '../../components/ui.jsx'

export default function UserComplaints() {
  const [complaints, setComplaints] = useState([])
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ subject: '', message: '' })
  const [busy, setBusy] = useState(false)

  const load = () => api('/user/complaints').then((d) => setComplaints(d.complaints)).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api('/user/complaints', { method: 'POST', body: form })
      setForm({ subject: '', message: '' })
      setOpen(false)
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (error) return <div className="alert alert-error">{error}</div>
  if (!complaints) return <Spinner />

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Complaints & feedback</h2>
          <p className="small muted">Report issues with rides, drivers, billing or service. Our support team responds on the same ticket.</p>
        </div>
        <button className="btn" onClick={() => setOpen(true)}><Icon name="plus" size={16} /> New complaint</button>
      </div>

      <div className="card">
        {complaints.length === 0 ? (
          <EmptyState icon="alert" title="No complaints raised" message="If something goes wrong, raise a ticket and track it here." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {complaints.map((c) => (
              <div key={c.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
                <div className="spread">
                  <div style={{ fontWeight: 700 }}>{c.subject}</div>
                  <Badge status={c.status} />
                </div>
                <div className="small muted mt">{c.message}</div>
                <div className="row mt">
                  <span className="small muted">{fmtDate(c.created_at)}</span>
                  {c.admin_response && (
                    <span className="badge badge-info">Support: {c.admin_response}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Raise a complaint">
        <form onSubmit={submit}>
          <div className="field">
            <label>Subject</label>
            <input required placeholder="e.g. Late pickup, billing issue, vehicle condition" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="field">
            <label>Describe the issue</label>
            <textarea required rows={4} placeholder="Tell us what happenedâ€¦" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <button className="btn btn-block" disabled={busy}>{busy ? 'Submittingâ€¦' : 'Submit complaint'}</button>
        </form>
      </Modal>
    </>
  )
}
