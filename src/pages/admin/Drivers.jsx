import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { Badge, EmptyState, Spinner } from '../../components/ui.jsx'

export default function AdminDrivers() {
  const [drivers, setDrivers] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  const load = () => api('/admin/drivers').then((d) => setDrivers(d.drivers)).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!drivers) return <Spinner />

  const verify = async (d, verified) => {
    setBusy(d.id)
    try {
      await api(`/admin/drivers/${d.id}/verify`, { method: 'PUT', body: { verified } })
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Driver management</h2>
          <p className="small muted">Verify driver documents, review vehicles and monitor routes.</p>
        </div>
      </div>

      <div className="card">
        {drivers.length === 0 ? (
          <EmptyState icon="car" title="No drivers" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Driver</th><th>Vehicle</th><th>Experience</th><th>Route</th><th>Present days</th><th>Documents</th><th>Verification</th><th></th></tr>
              </thead>
              <tbody>
                {drivers.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{d.name}</div>
                      <div className="small muted">{d.email} Â· {d.phone}</div>
                    </td>
                    <td className="small">{d.vehicle_model || 'â€”'}<div className="muted">{d.vehicle_no || ''}</div></td>
                    <td className="small">{d.experience_years || 0} yrs</td>
                    <td className="small">{d.route_name || <span className="badge badge-neutral">unassigned</span>}</td>
                    <td>{d.present_days}</td>
                    <td><Badge status={d.documents_status} /></td>
                    <td><Badge status={d.verification_status} /></td>
                    <td>
                      <div className="row" style={{ gap: 6 }}>
                        <button className="btn btn-sm btn-success" disabled={busy === d.id || d.verification_status === 'verified'} onClick={() => verify(d, true)}>
                          <Icon name="check" size={14} /> Approve
                        </button>
                        <button className="btn btn-sm btn-danger" disabled={busy === d.id || d.verification_status === 'rejected'} onClick={() => verify(d, false)}>
                          Reject
                        </button>
                      </div>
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
