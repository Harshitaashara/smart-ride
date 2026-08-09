import { useEffect, useState } from 'react'
import { api, fmt, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Modal, EmptyState, Spinner } from '../../components/ui.jsx'

const methods = [
  { id: 'upi', label: 'UPI', icon: 'phone' },
  { id: 'card', label: 'Credit / Debit Card', icon: 'card' },
  { id: 'netbanking', label: 'Net Banking', icon: 'wallet' },
]

export default function UserPlans() {
  const [plans, setPlans] = useState([])
  const [subs, setSubs] = useState(null)
  const [active, setActive] = useState(null)
  const [checkout, setCheckout] = useState(null)
  const [method, setMethod] = useState('upi')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const load = () => {
    Promise.all([api('/plans'), api('/user/subscriptions')])
      .then(([p, s]) => {
        setPlans(p.plans)
        setSubs(s.subscriptions)
        setActive(s.active)
      })
      .catch((e) => setError(e.message))
  }

  useEffect(() => { load() }, [])

  const pay = async () => {
    setBusy(true)
    setError('')
    try {
      const d = await api('/user/subscribe', { method: 'POST', body: { plan_id: checkout.id, method } })
      setResult(d)
      setCheckout(null)
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (error) return <div className="alert alert-error">{error}</div>
  if (!plans.length || !subs) return <Spinner />

  return (
    <>
      {active ? (
        <div className="alert alert-success mb">
          <b>Active: {active.plan_name}</b> Â· valid till {fmtDate(active.end_date)}. You'll be able to renew after it ends.
        </div>
      ) : (
        <div className="alert alert-info mb">
          You don't have an active subscription. Choose a plan below and complete the secure (simulated) checkout.
        </div>
      )}

      <div className="grid grid-3">
        {plans.map((p, i) => (
          <div className={`plan-card${i === 1 && !active ? ' popular' : ''}`} key={p.id}>
            {i === 1 && !active && <span className="pop-tag">Most popular</span>}
            <div className="plan-name">{p.name}</div>
            <div className="plan-price">
              {fmt(p.price)} <span>/ {p.duration_days} days</span>
            </div>
            <p className="plan-desc">{p.description}</p>
            <ul className="plan-features">
              <li><Icon name="check" size={16} /> Fixed daily pickup & drop</li>
              <li><Icon name="check" size={16} /> Same verified driver & vehicle</li>
              <li><Icon name="check" size={16} /> Live schedule & ride tracking</li>
              {i === 2 && <li><Icon name="check" size={16} /> 4 weeks of plan freeze</li>}
              {i === 1 && <li><Icon name="check" size={16} /> Priority scheduling support</li>}
            </ul>
            <button className="btn btn-block" disabled={Boolean(active)} onClick={() => { setCheckout(p); setMethod('upi'); setError('') }}>
              {active ? 'Already subscribed' : `Subscribe Â· ${fmt(p.price)}`}
            </button>
          </div>
        ))}
      </div>

      <div className="card mt">
        <h3>Subscription history</h3>
        {subs.length === 0 ? (
          <EmptyState icon="card" title="No subscriptions yet" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Plan</th><th>Start</th><th>End</th><th>Status</th></tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.plan_name}</td>
                    <td>{fmtDate(s.start_date)}</td>
                    <td>{fmtDate(s.end_date)}</td>
                    <td>
                      <span className={`badge badge-${s.status === 'active' ? 'success' : s.status === 'expired' ? 'neutral' : 'danger'}`}>{s.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(checkout)} onClose={() => setCheckout(null)} title={`Subscribe to ${checkout?.name || ''}`}>
        {checkout && (
          <>
            <div className="row between" style={{ background: '#f8fafc', padding: 12, borderRadius: 9 }}>
              <div>
                <div className="small muted">{checkout.duration_days} days</div>
                <div style={{ fontWeight: 700 }}>{checkout.name}</div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{fmt(checkout.price)}</div>
            </div>

            <div style={{ margin: '16px 0 8px' }}>
              <label>Payment method</label>
              {methods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className="btn btn-block"
                  style={{
                    marginBottom: 8,
                    background: method === m.id ? 'var(--primary)' : '#f3f4f6',
                    color: method === m.id ? '#fff' : '#374151',
                    justifyContent: 'flex-start',
                  }}
                >
                  <Icon name={m.icon} size={17} /> {m.label}
                </button>
              ))}
            </div>

            <div className="alert alert-info small">
              <Icon name="shield" size={14} /> This is a simulated payment for demo â€” no real money moves.
            </div>

            <button className="btn btn-block mt" onClick={pay} disabled={busy}>
              {busy ? 'Processing paymentâ€¦' : `Pay ${fmt(checkout.price)}`}
            </button>
          </>
        )}
      </Modal>

      <Modal open={Boolean(result)} onClose={() => setResult(null)} title="Payment successful">
        {result && (
          <div className="center">
            <Icon name="checkcircle" size={44} style={{ color: 'var(--success)' }} />
            <h3 style={{ marginTop: 8 }}>Subscription activated</h3>
            <p className="small muted">
              Invoice <b>{result.payment.invoice_no}</b> Â· {fmt(result.payment.amount)} via {result.payment.method.toUpperCase()}
              <br />Valid till {fmtDate(result.subscription.end_date)}
            </p>
            <button className="btn" onClick={() => setResult(null)}>Done</button>
          </div>
        )}
      </Modal>
    </>
  )
}
