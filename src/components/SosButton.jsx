import { useState } from 'react'
import { api } from '../api.js'
import Icon from './Icon.jsx'
import { Modal } from './ui.jsx'

function getPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 8000, maximumAge: 30000 }
    )
  })
}

export default function SosButton({ round = false, label = 'SOS', message = '', onTriggered, disabled = false }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState(message)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)

  const trigger = async () => {
    setSending(true)
    setResult(null)
    const pos = await getPosition()
    try {
      const data = await api('/sos', {
        method: 'POST',
        body: { latitude: pos?.latitude, longitude: pos?.longitude, message: note },
      })
      setResult(data.alert)
      onTriggered?.(data.alert)
    } catch (e) {
      setResult({ error: e.message })
    } finally {
      setSending(false)
    }
  }

  const close = () => {
    setOpen(false)
    setResult(null)
    setNote('')
  }

  return (
    <>
      {round ? (
        <button className="sos-btn" onClick={() => setOpen(true)} disabled={disabled} title="Trigger SOS">
          <Icon name="alert" size={24} />
          {label}
        </button>
      ) : (
        <button className="btn" style={{ background: '#dc2626', borderColor: '#dc2626' }} onClick={() => setOpen(true)} disabled={disabled}>
          <Icon name="alert" size={17} /> {label}
        </button>
      )}

      <Modal open={open} onClose={close} title="Emergency SOS">
        {result ? (
          result.error ? (
            <div>
              <div className="alert alert-error">{result.error}</div>
              <button className="btn btn-block mt" onClick={() => setResult(null)}>Try again</button>
            </div>
          ) : (
            <div>
              <div className="alert alert-success">
                <b>SOS raised (alert #{result.id}).</b> Our control room and your emergency contacts have been notified with your live location.
              </div>
              <div className="row between mt small muted">
                <span>Alert ID</span><b>#{result.id}</b>
              </div>
              <div className="row between small muted">
                <span>Status</span><span className="badge badge-danger">Active</span>
              </div>
              <button className="btn btn-block mt" onClick={close}>Done</button>
            </div>
          )
        ) : (
          <div>
            <p className="small muted" style={{ marginTop: 0 }}>
              This will immediately alert our control room, share your live location and notify your emergency contacts.
            </p>
            <div className="field">
              <label>Message (optional)</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. I feel unsafe / missed pickup, need help"
                style={{ width: '100%', resize: 'vertical' }}
              />
            </div>
            <button className="btn btn-block mt" style={{ background: '#dc2626', borderColor: '#dc2626' }} onClick={trigger} disabled={sending}>
              <Icon name="alert" size={17} /> {sending ? 'Raising alert…' : 'Trigger SOS now'}
            </button>
            <button className="btn btn-ghost btn-block mt" onClick={close}>Cancel</button>
          </div>
        )}
      </Modal>
    </>
  )
}
