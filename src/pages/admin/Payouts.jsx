import { useEffect, useState } from 'react'
import { api, fmt, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Spinner } from '../../components/ui.jsx'

export default function AdminPayouts() {
  const [payouts, setPayouts] = useState([])
  const [drivers, setDrivers] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  const load = () =>
    Promise.all([api('/admin/payouts'), api('/admin/drivers')])
      .then(([p, d]) => { setPayouts(p.payouts); setDrivers(d.drivers) })
      .catch((e) => setError(e.message))

  useEffect(() => { load() }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!payouts) return <Spinner />

  const generate = async (driverId) => {
    setBusy(`gen-${driverId}`)
    try {
      await api('/admin/payouts', { method: 'POST', body: { driver_id: driverId } })
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  const pay = async (id) => {
    setBusy(`pay-${id}`)
    try {
      await api(`/admin/payouts/${id}/pay`, { method: 'POST' })
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  const pendingTotal = payouts.filter((p) => p.status === 'pending').reduce((a, p) => a + p.amount, 0)

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Driver payouts</h2>
          <p className="small muted">Generate monthly payouts from attendance (present days Ã— daily rate) and settle them.</p>
        </div>
        <div className="alert alert-success" style={{ margin: 0 }}>
          Pending total: <b>{fmt(pendingTotal)}</b>
        </div>
      </div>

      <div className="card mb">
        <h3>Generate payout</h3>
        <div className="row">
          <select
            style={{ width: 'auto', minWidth: 240 }}
            defaultValue=""
            onChange={(e) => e.target.value && generate(e.target.value)}
          >
            <option value="">Select a driverâ€¦</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} Â· {d.present_days} days Ã— {fmt(d.payout_rate || 0)} = {fmt(d.present_days * (d.payout_rate || 0))}
              </option>
            ))}
          </select>
          <span className="small muted">Only drivers without a pending payout can be generated.</span>
        </div>
        {error && <div className="alert alert-error mt">{error}</div>}
      </div>

      <div className="card">
        <h3>Payout history</h3>
        {payouts.length === 0 ? (
          <EmptyState icon="wallet" title="No payouts yet" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Driver</th><th>Period</th><th>Amount</th><th>Status</th><th>Paid on</th><th></th></tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.driver_name}</td>
                    <td>{p.period}</td>
                    <td style={{ fontWeight: 700 }}>{fmt(p.amount)}</td>
                    <td><Badge status={p.status} /></td>
                    <td>{p.paid_at ? fmtDate(p.paid_at) : 'â€”'}</td>
                    <td>
                      {p.status === 'pending' && (
                        <button className="btn btn-sm btn-success" disabled={busy === `pay-${p.id}`} onClick={() => pay(p.id)}>
                          <Icon name="check" size={14} /> Mark paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
