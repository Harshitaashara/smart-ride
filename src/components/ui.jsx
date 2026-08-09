import Icon from './Icon.jsx'
import { initials } from '../api.js'

export function Badge({ status }) {
  const map = {
    active: 'success',
    success: 'success',
    paid: 'success',
    verified: 'success',
    present: 'success',
    dropped: 'success',
    picked_up: 'success',
    resolved: 'success',
    pending: 'warning',
    open: 'warning',
    in_progress: 'info',
    scheduled: 'info',
    under_review: 'warning',
    cancelled: 'danger',
    failed: 'danger',
    absent: 'danger',
    no_show: 'danger',
    expired: 'neutral',
    suspended: 'danger',
    rejected: 'danger',
    inactive: 'neutral',
  }
  return <span className={`badge badge-${map[status] || 'neutral'}`}>{status.replace(/_/g, ' ')}</span>
}

export function StatCard({ label, value, icon, color = '#1d4ed8', bg = '#dbeafe', sub }) {
  return (
    <div className="stat-card">
      <div className="row between">
        <span className="stat-label">{label}</span>
        <span className="stat-icon" style={{ background: bg, color }}>
          <Icon name={icon} size={19} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      {sub && <div className="small muted">{sub}</div>}
    </div>
  )
}

export function Avatar({ name, size = 38 }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initials(name)}
    </span>
  )
}

export function Spinner() {
  return (
    <div className="empty">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 12a9 9 0 1 1-9-9" strokeLinecap="round" />
      </svg>
      <div className="muted">Loading…</div>
    </div>
  )
}

export function EmptyState({ icon = 'inbox', title = 'Nothing here yet', message = '', children }) {
  return (
    <div className="empty">
      <Icon name={icon} size={38} />
      <div style={{ fontWeight: 700 }}>{title}</div>
      {message && <div className="small muted" style={{ marginTop: 4 }}>{message}</div>}
      {children}
    </div>
  )
}

export function Modal({ open, onClose, title, children, width = 460 }) {
  if (!open) return null
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15,23,42,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 100,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: width, padding: 24, boxShadow: 'var(--shadow-lg)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="spread" style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, ...props }) {
  return (
    <div className="field">
      <label>{label}</label>
      {props.children || <input {...props} />}
    </div>
  )
}
