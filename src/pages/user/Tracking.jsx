import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api.js'
import Icon from '../../components/Icon.jsx'
import Map from '../../components/Map.jsx'
import SosButton from '../../components/SosButton.jsx'
import { EmptyState, Spinner } from '../../components/ui.jsx'

export default function UserTracking() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [shareLive, setShareLive] = useState(false)
  const watchRef = useRef(null)

  const load = () => api('/tracking/current').then(setData).catch((e) => setError(e.message))
  useEffect(() => {
    load()
    const t = setInterval(load, 4000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!shareLive || !navigator.geolocation) {
      if (watchRef.current) {
        navigator.geolocation.clearWatch(watchRef.current)
        watchRef.current = null
      }
      return
    }
    const post = (lat, lng) => {
      api('/tracking/location', { method: 'POST', body: { latitude: lat, longitude: lng } }).catch(() => {})
    }
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => post(pos.coords.latitude, pos.coords.longitude),
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    )
    return () => {
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current)
    }
  }, [shareLive])

  if (error) return <div className="alert alert-error">{error}</div>
  if (!data) return <Spinner />
  if (!data.tracking) {
    return (
      <EmptyState
        icon="pin"
        title="No live tracking available"
        message="You need an active subscription on an assigned route to track your ride live."
      >
        <Link to="/user/plans" className="btn btn-sm mt">View plans</Link>
      </EmptyState>
    )
  }

  const { route, driver, position, myPosition } = data.tracking
  const markers = [
    { lat: route.pickup.lat, lng: route.pickup.lng, label: 'Pickup', color: '#16a34a', popup: `Pickup: ${route.pickup_location}` },
    { lat: route.drop.lat, lng: route.drop.lng, label: 'Drop', color: '#7c3aed', popup: `Drop: ${route.drop_location}` },
    { lat: position.lat, lng: position.lng, label: driver?.name?.split(' ')[0] || 'Vehicle', color: '#dc2626', pulse: true, popup: `${driver?.name || 'Vehicle'} · ${driver?.vehicle_no || ''}` },
  ]
  if (myPosition) markers.push({ lat: myPosition.lat, lng: myPosition.lng, label: 'You', color: '#0891b2', popup: 'Your live location' })
  const path = [[route.pickup.lat, route.pickup.lng], [position.lat, position.lng], [route.drop.lat, route.drop.lng]]

  return (
    <>
      <div className="sos-panel mb">
        <div>
          <h3>Need help on the road?</h3>
          <p>One tap alerts our control room and shares your live location with emergency contacts.</p>
        </div>
        <SosButton round label="SOS" />
      </div>

      <div className="card">
        <div className="spread mb">
          <h3>Live GPS tracking — {route.name}</h3>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={shareLive} onChange={(e) => setShareLive(e.target.checked)} />
            <span className="small">Share my live location</span>
          </label>
        </div>
        <Map
          center={[position.lat, position.lng]}
          markers={markers}
          path={path}
          height={360}
        />
        <div className="grid grid-2" style={{ marginTop: 16 }}>
          <div>
            <div className="small muted">Driver</div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>
              {driver ? `${driver.name} · ${driver.vehicle_no}` : 'Driver not assigned'}
            </div>
            <div className="small muted">{driver ? `${driver.vehicle_model} · ${driver.phone}` : ''}</div>
          </div>
          <div className="grid grid-2">
            <div>
              <div className="small muted">ETA to drop</div>
              <div style={{ fontWeight: 800, fontSize: 22 }}>{Math.round(position.etaMin)} min</div>
            </div>
            <div>
              <div className="small muted">Route progress</div>
              <div style={{ fontWeight: 800, fontSize: 22 }}>{position.progress}%</div>
              <div style={{ height: 6, background: '#eef0f4', borderRadius: 5, overflow: 'hidden', marginTop: 6 }}>
                <div style={{ height: '100%', width: `${position.progress}%`, background: 'linear-gradient(90deg,#16a34a,#1d4ed8)', borderRadius: 5 }} />
              </div>
            </div>
          </div>
        </div>
        <div className="row between mt small muted" style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 12 }}>
          <span><Icon name="pin" size={14} /> {route.pickup_location}</span>
          <span>→</span>
          <span>{route.drop_location}</span>
        </div>
      </div>

      {!myPosition && !shareLive && (
        <div className="alert alert-info mt">
          <Icon name="pin" size={16} /> Enable <b>“Share my live location”</b> so your driver and the control room can see exactly where you are.
        </div>
      )}
    </>
  )
}
