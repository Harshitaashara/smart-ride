import { Router } from 'express'
import { db } from '../db.js'
import { requireAuth, requireRole } from '../middleware.js'

const router = Router()
router.use(requireAuth, requireRole('driver'))

router.get('/overview', (req, res) => {
  const today = new Date().toISOString().slice(0, 10)
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(req.user.id) || {}
  const route = db.prepare('SELECT * FROM routes WHERE driver_id = ? AND active = 1').get(req.user.id) || null
  const attendance = db
    .prepare('SELECT * FROM driver_attendance WHERE driver_id = ? ORDER BY date DESC LIMIT 14')
    .all(req.user.id)
  const presentDays = attendance.filter((a) => a.status === 'present').length
  const earnings = presentDays * (profile.payout_rate || 0)
  const payout = db
    .prepare("SELECT SUM(amount) s FROM payouts WHERE driver_id = ? AND status = 'pending'")
    .get(req.user.id)
  res.json({ today, profile, route, attendance, presentDays, earnings, pendingPayout: payout.s || 0 })
})

router.get('/onboarding', (req, res) => {
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(req.user.id) || {}
  res.json({ profile })
})

router.post('/onboarding', (req, res) => {
  const { license_no, vehicle_no, vehicle_model, experience_years } = req.body || {}
  const current = db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(req.user.id) || {}
  db.prepare(
    `UPDATE driver_profiles SET
       license_no=?, vehicle_no=?, vehicle_model=?, experience_years=?,
       documents_status='under_review', verification_status='pending', updated_at=datetime('now')
     WHERE driver_id=?`
  ).run(
    license_no ?? current.license_no,
    vehicle_no ?? current.vehicle_no,
    vehicle_model ?? current.vehicle_model,
    experience_years ?? current.experience_years,
    req.user.id
  )
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Documents submitted', 'Your onboarding documents are under review. Admin will verify them shortly.', 'service')"
  ).run(req.user.id)
  res.json({ profile: db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(req.user.id) })
})

router.get('/route', (req, res) => {
  const route = db.prepare('SELECT * FROM routes WHERE driver_id = ? AND active = 1').get(req.user.id) || null
  if (!route) return res.json({ route: null, users: [] })
  const today = new Date().toISOString().slice(0, 10)
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.phone, p.pickup_location, p.drop_location, p.pickup_time, p.drop_time,
              (SELECT s.id FROM subscriptions s WHERE s.user_id = u.id AND s.status = 'active' ORDER BY s.start_date DESC LIMIT 1) AS has_active_sub,
              (SELECT r.pickup_status FROM rides r WHERE r.user_id = u.id AND r.date = ?) AS today_pickup,
              (SELECT r.drop_status FROM rides r WHERE r.user_id = u.id AND r.date = ?) AS today_drop
       FROM route_subscribers rs
       JOIN users u ON u.id = rs.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE rs.route_id = ?`
    )
    .all(today, today, route.id)
    .filter((r) => r.has_active_sub)
  res.json({ route, users })
})

router.post('/start-day', (req, res) => {
  const today = new Date().toISOString().slice(0, 10)
  const status = req.body?.status || 'present'
  const route = db.prepare('SELECT * FROM routes WHERE driver_id = ? AND active = 1').get(req.user.id)
  const existing = db
    .prepare('SELECT * FROM driver_attendance WHERE driver_id = ? AND date = ?')
    .get(req.user.id, today)
  if (!existing) {
    db.prepare('INSERT INTO driver_attendance (driver_id, date, status) VALUES (?,?,?)').run(req.user.id, today, status)
  }
  if (route && status === 'present') {
    const subscribers = db
      .prepare(
        `SELECT u.id FROM route_subscribers rs
         JOIN users u ON u.id = rs.user_id
         JOIN subscriptions s ON s.user_id = u.id
         WHERE rs.route_id = ? AND s.status = 'active'`
      )
      .all(route.id)
    const insert = db.prepare(
      'INSERT OR IGNORE INTO rides (user_id, driver_id, date, pickup_status, drop_status) VALUES (?,?,?,?,?)'
    )
    for (const s of subscribers) insert.run(s.id, req.user.id, today, 'scheduled', 'scheduled')
  }
  res.json({ ok: true, today })
})

router.post('/rides/:userId', (req, res) => {
  const today = new Date().toISOString().slice(0, 10)
  const { pickup_status, drop_status } = req.body || {}
  const route = db.prepare('SELECT * FROM routes WHERE driver_id = ? AND active = 1').get(req.user.id)
  if (!route) return res.status(404).json({ error: 'No route assigned' })
  const belongs = db
    .prepare('SELECT * FROM route_subscribers WHERE route_id = ? AND user_id = ?')
    .get(route.id, req.params.userId)
  if (!belongs) return res.status(403).json({ error: 'This user is not on your route' })

  const current = db.prepare('SELECT * FROM rides WHERE user_id = ? AND date = ?').get(req.params.userId, today) || {}
  db.prepare(
    'INSERT INTO rides (user_id, driver_id, date, pickup_status, drop_status) VALUES (?,?,?,?,?) ON CONFLICT(user_id, date) DO UPDATE SET pickup_status=?, drop_status=?'
  ).run(
    req.params.userId,
    req.user.id,
    today,
    pickup_status ?? current.pickup_status ?? 'scheduled',
    drop_status ?? current.drop_status ?? 'scheduled',
    pickup_status ?? current.pickup_status ?? 'scheduled',
    drop_status ?? current.drop_status ?? 'scheduled'
  )
  res.json({ ok: true })
})

router.get('/attendance', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM driver_attendance WHERE driver_id = ? ORDER BY date DESC LIMIT 60')
    .all(req.user.id)
  res.json({ attendance: rows })
})

router.get('/earnings', (req, res) => {
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(req.user.id) || {}
  const attendance = db.prepare('SELECT * FROM driver_attendance WHERE driver_id = ?').all(req.user.id)
  const presentDays = attendance.filter((a) => a.status === 'present').length
  const rate = profile.payout_rate || 0
  const payouts = db
    .prepare('SELECT * FROM payouts WHERE driver_id = ? ORDER BY created_at DESC')
    .all(req.user.id)
  res.json({ rate, presentDays, totalEarnings: presentDays * rate, payouts })
})

export default router
