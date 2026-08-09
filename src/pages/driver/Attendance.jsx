import { useEffect, useState } from 'react'
import { api, fmtDate } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import { EmptyState, Spinner, StatCard } from '../../components/ui.jsx'

export default function DriverAttendance() {
  const [attendance, setAttendance] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api('/driver/attendance').then((d) => setAttendance(d.attendance)).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const today = new Date().toISOString().slice(0, 10)
  const markedToday = attendance.some((a) => a.date === today)
  const present = attendance.filter((a) => a.status === 'present').length

  const mark = async (status) => {
    setBusy(true)
    try {
      await api('/driver/start-day', { method: 'POST', body: { status } })
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (error) return <div className="alert alert-error">{error}</div>
  if (!attendance) return <Spinner />

  return (
    <>
      <div className="grid grid-2 mb">
        <StatCard label="Today" value={markedToday ? 'Present' : 'Not marked'} icon="calendar" color={markedToday ? '#16a34a' : '#d97706'} bg={markedToday ? '#dcfce7' : '#fef3c7'} sub={fmtDate(today)} />
        <StatCard label="Present days" value={present} icon="checkcircle" color="#1d4ed8" bg="#dbeafe" sub="total logged" />
      </div>

      <div className="card mb">
        <h3>Mark today</h3>
        <div className="row">
          <button className="btn btn-success" onClick={() => mark('present')} disabled={markedToday || busy}>
            <Icon name="checkcircle" size={16} /> {markedToday ? 'Marked present' : 'Mark present'}
          </button>
          <button className="btn btn-outline" onClick={() => mark('absent')} disabled={busy}>
            Mark absent
          </button>
          <span className="small muted">Attendance feeds directly into your earnings calculation.</span>
        </div>
      </div>

      <div className="card">
        <h3>Attendance log</h3>
        {attendance.length === 0 ? (
          <EmptyState icon="calendar" title="No attendance recorded" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Status</th></tr>
              </thead>
              <tbody>
                {attendance.map((a) => (
                  <tr key={a.id}>
                    <td>{fmtDate(a.date)}</td>
                    <td>
                      <span className={`badge badge-${a.status === 'present' ? 'success' : a.status === 'absent' ? 'danger' : 'warning'}`}>
                        {a.status.replace(/_/g, ' ')}
                      </span>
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
