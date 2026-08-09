import { Router } from 'express'
import { db } from '../db.js'
import { requireAuth, requireRole } from '../middleware.js'

const router = Router()
router.use(requireAuth)

const FRESH_MS = 2 * 60 * 1000

const utcMs = (str) => (str ? new Date(str.replace(' ', 'T') + 'Z').getTime() : 0)

function simulateDriver(route) {
  const nowMs = Date.now()
  const base = new Date()
  const [h, m] = (route.route_time || '08:00').split(':').map(Number)
  const pickupMs = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0).getTime()
  const durationMs = 40 * 60 * 1000
  let t = (nowMs - pickupMs) / durationMs
  t = Math.max(0, Math.min(1, t))
  const wobble = Math.sin(nowMs / 2500) * 0.0002
  return {
    lat: Number(route.pickup_lat) + (Number(route.drop_lat) - Number(route.pickup_lat)) * t + wobble,
    lng: Number(route.pickup_lng) + (Number(route.drop_lng) - Number(route.pickup_lng)) * t + wobble,
    progress: Math.round(t * 100),
    etaMin: Math.max(0, Math.round((1 - t) * durationMs) / 60000),
    simulated: true,
  }
}

router.post('/tracking/location', (req, res) => {
  const { latitude, longitude } = req.body || {}
  if (typeof latitude !== 'number' || typeof longitude !== 'number' || Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required' })
  }
  db.prepare(
    `INSERT INTO locations (user_id, role, latitude, longitude, updated_at)
     VALUES (?,?,?,?,datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET role=excluded.role, latitude=excluded.latitude, longitude=excluded.longitude, updated_at=excluded.updated_at`
  ).run(req.user.id, req.user.role, latitude, longitude)
  res.json({ ok: true })
})

router.get('/tracking/current', (req, res) => {
  if (req.user.role !== 'user') return res.status(403).json({ error: 'Rider access only' })
  const sub = db
    .prepare("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active' ORDER BY start_date DESC LIMIT 1")
    .get(req.user.id)
  const assignment = db
    .prepare('SELECT * FROM route_subscribers WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(req.user.id)
  if (!sub || !assignment) return res.json({ tracking: null })

  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(assignment.route_id)
  if (!route) return res.json({ tracking: null })

  let driver = null
  if (route.driver_id) {
    const d = db.prepare('SELECT * FROM users WHERE id = ?').get(route.driver_id)
    const dp = db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(route.driver_id)
    driver = { id: d.id, name: d.name, phone: d.phone, vehicle_no: dp?.vehicle_no, vehicle_model: dp?.vehicle_model }
  }

  const live = db.prepare('SELECT * FROM locations WHERE user_id = ?').get(route.driver_id)
  const liveFresh = live && Date.now() - utcMs(live.updated_at) < FRESH_MS
  const sim = simulateDriver(route)

  const position = liveFresh
    ? { lat: live.latitude, lng: live.longitude, progress: sim.progress, etaMin: sim.etaMin, simulated: false }
    : sim

  const myLoc = db.prepare('SELECT * FROM locations WHERE user_id = ?').get(req.user.id)
  const myPosition =
    myLoc && Date.now() - utcMs(myLoc.updated_at) < FRESH_MS
      ? { lat: myLoc.latitude, lng: myLoc.longitude, updated_at: myLoc.updated_at }
      : null

  res.json({
    tracking: {
      route: {
        id: route.id,
        name: route.name,
        pickup_location: route.pickup_location,
        drop_location: route.drop_location,
        route_time: route.route_time,
        pickup: { lat: route.pickup_lat, lng: route.pickup_lng },
        drop: { lat: route.drop_lat, lng: route.drop_lng },
      },
      driver,
      position,
      myPosition,
    },
  })
})

router.get('/tracking/live', (req, res) => {
  if (req.user.role !== 'driver') return res.status(403).json({ error: 'Driver access only' })
  const route = db.prepare('SELECT * FROM routes WHERE driver_id = ? AND active = 1').get(req.user.id)
  if (!route) return res.json({ tracking: null })
  const riders = db
    .prepare(
      `SELECT u.id, u.name, u.phone, p.pickup_location, p.drop_location, p.pickup_time,
              l.latitude, l.longitude, l.updated_at
       FROM route_subscribers rs
       JOIN users u ON u.id = rs.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       LEFT JOIN locations l ON l.user_id = u.id
       WHERE rs.route_id = ?`
    )
    .all(route.id)
    .map((r) => ({ ...r, live: Boolean(r.updated_at) && Date.now() - utcMs(r.updated_at) < FRESH_MS }))
  res.json({
    tracking: {
      route: {
        id: route.id,
        name: route.name,
        pickup_location: route.pickup_location,
        drop_location: route.drop_location,
        route_time: route.route_time,
        pickup: { lat: route.pickup_lat, lng: route.pickup_lng },
        drop: { lat: route.drop_lat, lng: route.drop_lng },
      },
      riders,
    },
  })
})

router.post('/sos', (req, res) => {
  const { latitude, longitude, message } = req.body || {}
  const id = db
    .prepare('INSERT INTO sos_alerts (reporter_id, reporter_role, latitude, longitude, message) VALUES (?,?,?,?,?)')
    .run(
      req.user.id,
      req.user.role,
      typeof latitude === 'number' && !Number.isNaN(latitude) ? latitude : null,
      typeof longitude === 'number' && !Number.isNaN(longitude) ? longitude : null,
      typeof message === 'string' ? message.slice(0, 300) : ''
    ).lastInsertRowid
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all()
  for (const a of admins) {
    db.prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'SOS Alert', ?, 'alert')").run(
      a.id,
      `${req.user.name} (${req.user.role}) triggered an SOS${latitude != null ? ' with live location' : ''}. Review immediately.`
    )
  }
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'SOS triggered', 'Your SOS alert has been raised. Our control room and your emergency contacts have been notified.', 'info')"
  ).run(req.user.id)
  res.status(201).json({ alert: db.prepare('SELECT * FROM sos_alerts WHERE id = ?').get(id) })
})

router.get('/sos', (req, res) => {
  const alerts = db
    .prepare('SELECT * FROM sos_alerts WHERE reporter_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(req.user.id)
  res.json({ alerts })
})

router.get('/user/emergency-contacts', (req, res) => {
  const contacts = db
    .prepare('SELECT * FROM emergency_contacts WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id)
  res.json({ contacts })
})

router.post('/user/emergency-contacts', (req, res) => {
  const { name, phone, relation } = req.body || {}
  if (!name || !phone) return res.status(400).json({ error: 'Name and phone are required' })
  const id = db
    .prepare('INSERT INTO emergency_contacts (user_id, name, phone, relation) VALUES (?,?,?,?)')
    .run(req.user.id, name, phone, relation || '').lastInsertRowid
  res.status(201).json({ contact: db.prepare('SELECT * FROM emergency_contacts WHERE id = ?').get(id) })
})

router.delete('/user/emergency-contacts/:id', (req, res) => {
  db.prepare('DELETE FROM emergency_contacts WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id)
  res.json({ ok: true })
})

router.get('/admin/sos', requireRole('admin'), (req, res) => {
  const alerts = db
    .prepare(
      `SELECT s.*, u.name AS reporter_name, u.phone AS reporter_phone, u.email AS reporter_email
       FROM sos_alerts s JOIN users u ON u.id = s.reporter_id
       ORDER BY CASE WHEN s.status = 'active' THEN 0 ELSE 1 END, s.created_at DESC`
    )
    .all()
  const activeCount = alerts.filter((a) => a.status === 'active').length
  res.json({ alerts, activeCount })
})

router.put('/admin/sos/:id', requireRole('admin'), (req, res) => {
  const alert = db.prepare('SELECT * FROM sos_alerts WHERE id = ?').get(req.params.id)
  if (!alert) return res.status(404).json({ error: 'Alert not found' })
  const { status, note } = req.body || {}
  const resolved = status === 'resolved'
  db.prepare(
    `UPDATE sos_alerts SET status=?, message=CASE WHEN ? THEN ? ELSE message END,
       resolved_at=CASE WHEN ? THEN datetime('now') ELSE resolved_at END WHERE id=?`
  ).run(resolved ? 'resolved' : status || alert.status, note ? 1 : 0, note ?? alert.message, resolved ? 1 : 0, alert.id)
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'SOS response', ?, 'info')"
  ).run(
    alert.reporter_id,
    resolved ? 'Your SOS alert has been resolved by our control room. Stay safe.' : 'An update was added to your SOS alert.'
  )
  res.json({ alert: db.prepare('SELECT * FROM sos_alerts WHERE id = ?').get(alert.id) })
})

export default router
