import { useEffect, useRef, useState } from 'react'
import { api } from '../../api.js'
import Map from '../../components/Map.jsx'
import SosButton from '../../components/SosButton.jsx'
import { EmptyState, Spinner } from '../../components/ui.jsx'

export default function DriverTracking() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [live, setLive] = useState(false)
  const [postedAt, setPostedAt] = useState(null)
  const watchRef = useRef(null)

  const load = () => api('/tracking/live').then(setData).catch((e) => setError(e.message))
  useEffect(() => {
    load()
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!live) {
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current)
      watchRef.current = null
      return
    }
    const post = (lat, lng) => {
      setPostedAt(new Date())
      api('/tracking/location', { method: 'POST', body: { latitude: lat, longitude: lng } }).catch(() => {})
    }
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => post(pos.coords.latitude, pos.coords.longitude),
      () => setError('Location permission denied. Enable GPS to share your live position.'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    )
    return () => {
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current)
    }
  }, [live])

  const toggleLive = (e) => {
    const next = e.target.checked
    if (next && !navigator.geolocation) {
      setError('GPS not available in this browser. Live sharing disabled.')
      return
    }
    setError('')
    setLive(next)
  }

  if (error && !data) return <div className="alert alert-error">{error}</div>
  if (!data) return <Spinner />
  if (!data.tracking) {
    return <EmptyState icon="pin" title="No route assigned" message="You'll get live tracking once a route is assigned to you." />
  }

  const { route, riders } = data.tracking
  const markers = [
    { lat: route.pickup.lat, lng: route.pickup.lng, label: 'Pickup', color: '#16a34a' },
    { lat: route.drop.lat, lng: route.drop.lng, label: 'Drop', color: '#7c3aed' },
    ...riders
      .filter((r) => r.live && r.latitude != null)
      .map((r) => ({
        lat: r.latitude,
        lng: r.longitude,
        label: r.name.split(' ')[0],
        color: '#0891b2',
        popup: `${r.name} · live now · ${r.pickup_location || 'on route'}`,
      })),
  ]
  const path = [[route.pickup.lat, route.pickup.lng], [route.drop.lat, route.drop.lng]]

  return (
    <>
      <div className="sos-panel mb">
        <div>
          <h3>Driver safety SOS</h3>
          <p>Raise an alert if you face any danger — the control room will track you and dispatch help.</p>
        </div>
        <SosButton round label="SOS" />
      </div>

      <div className="card">
        <div className="spread mb">
          <h3>Live tracking — {route.name}</h3>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={live} onChange={toggleLive} />
            <span className="small">Go live with GPS</span>
          </label>
        </div>
        <Map center={[route.pickup.lat, route.pickup.lng]} markers={markers} path={path} height={360} />
        <div className="row between mt small muted">
          <span className="row" style={{ gap: 6 }}>
            <span className="badge badge-info">{live ? 'Live now' : 'Offline'}</span>
            {live && postedAt && <span>Last position sent {postedAt.toLocaleTimeString()}</span>}
          </span>
          <span>{markers.length - 2} rider{markers.length - 2 === 1 ? '' : 's'} sharing live location</span>
        </div>
      </div>

      <div className="card mt">
        <h3>Riders on your route</h3>
        {riders.length === 0 ? (
          <EmptyState icon="users" title="No riders assigned" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Rider</th><th>Pickup</th><th>Live position</th></tr>
              </thead>
              <tbody>
                {riders.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.name}</div>
                      <div className="small muted">{r.phone}</div>
                    </td>
                    <td className="small">{r.pickup_location || '—'}</td>
                    <td>
                      {r.live ? <span className="badge badge-success">Live · {r.latitude?.toFixed(4)}, {r.longitude?.toFixed(4)}</span> : <span className="badge badge-neutral">Not sharing</span>}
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
