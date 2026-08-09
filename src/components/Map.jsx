import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const pinIcon = (color, label, pulse) => {
  const blob = pulse
    ? `<div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
         <div style="background:${color};color:#fff;font-weight:700;font-size:12px;padding:3px 9px;border-radius:999px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.4);margin-bottom:2px;border:2px solid #fff">${label}</div>
         <div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:13px solid ${color}"></div>
         <div style="position:absolute;top:28px;left:50%;transform:translateX(-50%);width:26px;height:26px;border-radius:50%;background:${color};opacity:.35;animation:pinpulse 1.6s ease-out infinite"></div>
       </div>`
    : `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
         <div style="background:${color};color:#fff;font-weight:700;font-size:12px;padding:3px 9px;border-radius:999px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.4);margin-bottom:2px;border:2px solid #fff">${label}</div>
         <div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:13px solid ${color}"></div>
       </div>`
  return L.divIcon({ className: '', html: blob, iconSize: [0, 0], iconAnchor: [0, 0] })
}

export default function Map({ center, markers = [], path = [], height = 340 }) {
  const ref = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const prevCount = useRef(0)
  const centerKey = `${Number(center?.[0]).toFixed(4)}_${Number(center?.[1]).toFixed(4)}`

  useEffect(() => {
    const map = L.map(ref.current, { zoomControl: true }).setView(center || [12.97, 77.59], 13)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)
    mapRef.current = map
    layerRef.current = L.layerGroup().addTo(map)
    const onResize = () => map.invalidateSize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return
    layer.clearLayers()
    if (path.length >= 2) {
      L.polyline(path, { color: '#1d4ed8', weight: 4, opacity: 0.65, dashArray: '6 10' }).addTo(layer)
    }
    markers.forEach((m) => {
      L.marker([m.lat, m.lng], { icon: pinIcon(m.color || '#1d4ed8', m.label || '', m.pulse) })
        .addTo(layer)
        .bindPopup(m.popup || m.label || '')
    })
    const pts = [...markers.map((m) => [m.lat, m.lng]), ...path]
    if (pts.length && pts.length !== prevCount.current) {
      map.fitBounds(L.latLngBounds(pts).pad(0.35))
    } else if (pts.length && center) {
      map.setView(center, Math.max(map.getZoom(), 13))
    } else if (center) {
      map.setView(center, 13)
    }
    prevCount.current = pts.length
  }, [markers, path, centerKey]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={ref} style={{ height, borderRadius: 12, overflow: 'hidden', position: 'relative', zIndex: 0 }} />
}
