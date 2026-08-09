import { useEffect, useState } from 'react'
import { api, fmt, fmtDate } from '../../api.js'
import { Badge, EmptyState, Spinner, StatCard } from '../../components/ui.jsx'

export default function UserPayments() {
  const [payments, setPayments] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api('/user/payments').then((d) => setPayments(d.payments)).catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!payments) return <Spinner />

  const total = payments.filter((p) => p.status === 'success').reduce((a, p) => a + p.amount, 0)
  const count = payments.length

  return (
    <>
      <div className="grid grid-2 mb">
        <StatCard label="Total paid" value={fmt(total)} icon="wallet" color="#16a34a" bg="#dcfce7" sub="All successful payments" />
        <StatCard label="Invoices" value={count} icon="doc" color="#1d4ed8" bg="#dbeafe" sub="Payment history & receipts" />
      </div>

      <div className="card">
        <h3>Invoice history</h3>
        {payments.length === 0 ? (
          <EmptyState icon="doc" title="No invoices yet" message="Invoices appear after you subscribe." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Invoice</th><th>Plan</th><th>Date</th><th>Method</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 700 }}>{p.invoice_no}</td>
                    <td>{p.plan_name || '—'}</td>
                    <td>{fmtDate(p.paid_at)}</td>
                    <td className="small">{p.method.toUpperCase()}</td>
                    <td style={{ fontWeight: 700 }}>{fmt(p.amount)}</td>
                    <td><Badge status={p.status} /></td>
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
