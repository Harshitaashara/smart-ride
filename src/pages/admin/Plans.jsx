import { useEffect, useState } from 'react'
import { api, fmt } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, Modal, Spinner } from '../../components/ui.jsx'

const emptyForm = { name: '', duration_days: 30, price: 0, description: '', active: true }

export default function AdminPlans() {
  const [plans, setPlans] = useState([])
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const load = () => api('/plans').then((d) => setPlans(d.plans)).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing({ id: null }); setForm(emptyForm); setError('') }
  const openEdit = (p) => {
    setEditing({ id: p.id })
    setForm({ name: p.name, duration_days: p.duration_days, price: p.price, description: p.description || '', active: Boolean(p.active) })
  }

  const save = async (e) => {
    e.preventDefault()
    try {
      if (editing.id) await api(`/plans/${editing.id}`, { method: 'PUT', body: form })
      else await api('/plans', { method: 'POST', body: form })
      setEditing(null)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (p) => {
    if (!window.confirm(`Delete plan "${p.name}"?`)) return
    await api(`/plans/${p.id}`, { method: 'DELETE' })
    load()
  }

  if (error && !editing) return <div className="alert alert-error">{error}</div>
  if (!plans) return <Spinner />

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Subscription & pricing</h2>
          <p className="small muted">Control subscription plans shown to riders and on the landing page.</p>
        </div>
        <button className="btn" onClick={openNew}><Icon name="plus" size={16} /> New plan</button>
      </div>

      <div className="grid grid-3">
        {plans.map((p) => (
          <div className="plan-card" key={p.id}>
            <div className="spread">
              <div className="plan-name">{p.name}</div>
              <Badge status={p.active ? 'active' : 'inactive'} />
            </div>
            <div className="plan-price">
              {fmt(p.price)} <span>/ {p.duration_days} days</span>
            </div>
            <p className="plan-desc">{p.description}</p>
            <div className="row">
              <button className="btn btn-sm btn-outline" onClick={() => openEdit(p)}><Icon name="edit" size={14} /> Edit</button>
              <button className="btn btn-sm btn-outline btn-danger" onClick={() => remove(p)}><Icon name="trash" size={14} /> Delete</button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit plan' : 'New plan'}>
        <form onSubmit={save}>
          <div className="field">
            <label>Plan name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label>Duration (days)</label>
              <input type="number" required min={1} value={form.duration_days} onChange={(e) => setForm({ ...form, duration_days: Number(e.target.value) })} />
            </div>
            <div className="field">
              <label>Price (â‚¹)</label>
              <input type="number" required min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
            </div>
          </div>
          <div className="field">
            <label>Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="field">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} style={{ width: 'auto' }} />
              Plan is active (visible to riders)
            </label>
          </div>
          {error && <div className="alert alert-error mb">{error}</div>}
          <button className="btn btn-block">{editing?.id ? 'Save changes' : 'Create plan'}</button>
        </form>
      </Modal>
    </>
  )
}
