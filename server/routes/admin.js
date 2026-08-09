import { Router } from 'express'
import { db } from '../db.js'
import { requireAuth, requireRole } from '../middleware.js'

const router = Router()
router.use(requireAuth, requireRole('admin'))

router.get('/stats', (req, res) => {
  const totalUsers = db.prepare("SELECT COUNT(*) c FROM users WHERE role = 'user'").get().c
  const totalDrivers = db.prepare("SELECT COUNT(*) c FROM users WHERE role = 'driver'").get().c
  const activeSubs = db.prepare("SELECT COUNT(*) c FROM subscriptions WHERE status = 'active'").get().c
  const revenue = db.prepare("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE status = 'success'").get().s
  const openComplaints = db.prepare("SELECT COUNT(*) c FROM complaints WHERE status != 'resolved'").get().c
  const unverifiedDrivers = db.prepare("SELECT COUNT(*) c FROM driver_profiles WHERE verification_status != 'verified'").get().c
  const routes = db.prepare("SELECT COUNT(*) c FROM routes WHERE active = 1").get().c
  const pendingPayouts = db.prepare("SELECT COALESCE(SUM(amount),0) s FROM payouts WHERE status = 'pending'").get().s
  const activeSos = db.prepare("SELECT COUNT(*) c FROM sos_alerts WHERE status = 'active'").get().c
  res.json({ totalUsers, totalDrivers, activeSubs, revenue, openComplaints, unverifiedDrivers, routes, pendingPayouts, activeSos })
})

router.get('/analytics', (req, res) => {
  const months = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    months.push({ month: d.toLocaleString('en', { month: 'short' }), key, revenue: 0, signups: 0 })
  }
  const payments = db.prepare("SELECT paid_at, amount FROM payments WHERE status = 'success'").all()
  const usersAll = db.prepare('SELECT created_at FROM users').all()
  for (const m of months) {
    m.revenue = payments
      .filter((p) => p.paid_at.startsWith(m.key))
      .reduce((a, p) => a + p.amount, 0)
    m.signups = usersAll.filter((u) => u.created_at.startsWith(m.key)).length
  }

  const planDistribution = db
    .prepare(
      `SELECT p.name, COUNT(s.id) c FROM subscription_plans p
       LEFT JOIN subscriptions s ON s.plan_id = p.id AND s.status = 'active'
       GROUP BY p.id`
    )
    .all()

  const ridesToday = db
    .prepare(
      `SELECT date, pickup_status, COUNT(*) c FROM rides WHERE date >= date('now','-7 days') GROUP BY date, pickup_status ORDER BY date`
    )
    .all()

  const topRoutes = db
    .prepare(
      `SELECT r.name, COUNT(rs.user_id) c FROM routes r
       JOIN route_subscribers rs ON rs.route_id = r.id
       WHERE r.active = 1 GROUP BY r.id ORDER BY c DESC LIMIT 5`
    )
    .all()

  res.json({ monthly: months, planDistribution, ridesToday, topRoutes })
})

router.get('/users', (req, res) => {
  const { q } = req.query
  const rows = db
    .prepare(
      `SELECT u.*, p.pickup_location, p.drop_location, p.pickup_time, p.drop_time,
              (SELECT s.status FROM subscriptions s WHERE s.user_id = u.id AND s.status = 'active' LIMIT 1) AS sub_status
       FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.role = 'user' ${q ? 'AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)' : ''}
       ORDER BY u.created_at DESC`
    )
    .all(...(q ? [`%${q}%`, `%${q}%`, `%${q}%`] : []))
  res.json({ users: rows })
})

router.put('/users/:id/status', (req, res) => {
  const { status } = req.body || {}
  if (!['active', 'suspended'].includes(status)) return res.status(400).json({ error: 'Invalid status' })
  db.prepare('UPDATE users SET status = ? WHERE id = ? AND role = ?').run(status, req.params.id, 'user')
  if (status === 'suspended') {
    db.prepare("UPDATE subscriptions SET status = 'cancelled' WHERE user_id = ? AND status = 'active'").run(req.params.id)
  }
  res.json({ ok: true })
})

router.get('/drivers', (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.*, dp.license_no, dp.vehicle_no, dp.vehicle_model, dp.experience_years, dp.payout_rate,
              dp.documents_status, dp.verification_status,
              (SELECT r.name FROM routes r WHERE r.driver_id = u.id AND r.active = 1) AS route_name,
              (SELECT COUNT(*) FROM driver_attendance da WHERE da.driver_id = u.id AND da.status = 'present') AS present_days
       FROM users u JOIN driver_profiles dp ON dp.driver_id = u.id
       WHERE u.role = 'driver'
       ORDER BY u.created_at DESC`
    )
    .all()
  res.json({ drivers: rows })
})

router.put('/drivers/:id/verify', (req, res) => {
  const { verified } = req.body
  const driver = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'driver'").get(req.params.id)
  if (!driver) return res.status(404).json({ error: 'Driver not found' })
  db.prepare(
    "UPDATE driver_profiles SET verification_status = ?, documents_status = ?, updated_at = datetime('now') WHERE driver_id = ?"
  ).run(verified ? 'verified' : 'rejected', verified ? 'verified' : 'rejected', driver.id)
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'service')"
  ).run(
    driver.id,
    verified ? 'Verification approved' : 'Verification rejected',
    verified ? 'Congratulations! Your documents are verified and you are ready to take rides.' : 'Your submitted documents did not pass verification. Please resubmit valid documents.'
  )
  res.json({ ok: true })
})

router.get('/routes', (req, res) => {
  const rows = db
    .prepare(
      `SELECT r.*, u.name AS driver_name, u.phone AS driver_phone,
              (SELECT COUNT(*) FROM route_subscribers rs WHERE rs.route_id = r.id) AS user_count
       FROM routes r LEFT JOIN users u ON u.id = r.driver_id
       ORDER BY r.created_at DESC`
    )
    .all()
  res.json({ routes: rows })
})

router.post('/routes', (req, res) => {
  const { name, pickup_location, drop_location, route_time, vehicle_no, driver_id } = req.body || {}
  if (!name || !pickup_location || !drop_location) {
    return res.status(400).json({ error: 'Name and locations are required' })
  }
  const id = db
    .prepare('INSERT INTO routes (name, pickup_location, drop_location, route_time, vehicle_no, driver_id) VALUES (?,?,?,?,?,?)')
    .run(name, pickup_location, drop_location, route_time || null, vehicle_no || '', driver_id || null).lastInsertRowid
  if (driver_id) {
    db.prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Route assigned', ?, 'service')").run(
      driver_id,
      `You have been assigned to route ${name}.`
    )
  }
  res.status(201).json({ route: db.prepare('SELECT * FROM routes WHERE id = ?').get(id) })
})

router.put('/routes/:id', (req, res) => {
  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(req.params.id)
  if (!route) return res.status(404).json({ error: 'Route not found' })
  const { name, pickup_location, drop_location, route_time, vehicle_no, driver_id, active } = req.body || {}
  const newDriver = driver_id === undefined ? route.driver_id : driver_id
  if (newDriver && newDriver !== route.driver_id) {
    db.prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Route assigned', ?, 'service')").run(
      newDriver,
      `You have been assigned to route ${name ?? route.name}.`
    )
    const oldDriver = route.driver_id
    if (oldDriver) {
      db.prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Route reassigned', ?, 'service')").run(
        oldDriver,
        `Route ${name ?? route.name} has been assigned to another driver.`
      )
    }
  }
  db.prepare(
    'UPDATE routes SET name=?, pickup_location=?, drop_location=?, route_time=?, vehicle_no=?, driver_id=?, active=? WHERE id=?'
  ).run(
    name ?? route.name,
    pickup_location ?? route.pickup_location,
    drop_location ?? route.drop_location,
    route_time ?? route.route_time,
    vehicle_no ?? route.vehicle_no,
    newDriver,
    active === undefined ? route.active : active ? 1 : 0,
    route.id
  )
  res.json({ route: db.prepare('SELECT * FROM routes WHERE id = ?').get(route.id) })
})

router.delete('/routes/:id', (req, res) => {
  db.prepare('DELETE FROM route_subscribers WHERE route_id = ?').run(req.params.id)
  db.prepare('DELETE FROM routes WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

router.get('/routes/:id/users', (req, res) => {
  const subscribers = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, p.pickup_location, p.drop_location
       FROM route_subscribers rs JOIN users u ON u.id = rs.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE rs.route_id = ?`
    )
    .all(req.params.id)
  const available = db
    .prepare(
      `SELECT u.id, u.name, u.email FROM users u
       WHERE u.role = 'user' AND u.id NOT IN (SELECT user_id FROM route_subscribers WHERE route_id = ?)
       ORDER BY u.name`
    )
    .all(req.params.id)
  res.json({ subscribers, available })
})

router.post('/routes/:id/users', (req, res) => {
  const { user_id } = req.body || {}
  if (!user_id) return res.status(400).json({ error: 'User required' })
  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(req.params.id)
  db.prepare('INSERT OR IGNORE INTO route_subscribers (route_id, user_id) VALUES (?,?)').run(route.id, user_id)
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Route assigned', ?, 'service')"
  ).run(user_id, `You have been added to the ${route.name} route.`)
  res.json({ ok: true })
})

router.delete('/routes/:id/users/:userId', (req, res) => {
  db.prepare('DELETE FROM route_subscribers WHERE route_id = ? AND user_id = ?').run(req.params.id, req.params.userId)
  res.json({ ok: true })
})

router.get('/complaints', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, u.name AS user_name, u.email FROM complaints c
       JOIN users u ON u.id = c.user_id ORDER BY c.created_at DESC`
    )
    .all()
  res.json({ complaints: rows })
})

router.put('/complaints/:id', (req, res) => {
  const { status, admin_response } = req.body || {}
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(req.params.id)
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' })
  const resolved = status === 'resolved'
  db.prepare(
    'UPDATE complaints SET status=?, admin_response=?, resolved_at=CASE WHEN ? THEN datetime(\'now\') ELSE resolved_at END WHERE id=?'
  ).run(status || complaint.status, admin_response ?? complaint.admin_response, resolved ? 1 : 0, complaint.id)
  if (admin_response) {
    db.prepare(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Complaint update', ?, 'info')"
    ).run(complaint.user_id, `Your complaint "${complaint.subject}" was updated: ${admin_response}`)
  }
  res.json({ complaint: db.prepare('SELECT * FROM complaints WHERE id = ?').get(complaint.id) })
})

router.post('/payouts', (req, res) => {
  const { driver_id } = req.body || {}
  if (!driver_id) return res.status(400).json({ error: 'Driver required' })
  const driver = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'driver'").get(driver_id)
  if (!driver) return res.status(404).json({ error: 'Driver not found' })
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(driver_id)
  const pending = db.prepare("SELECT COALESCE(SUM(amount),0) s FROM payouts WHERE driver_id = ? AND status = 'pending'").get(driver_id).s
  if (pending > 0) return res.status(409).json({ error: 'Driver already has a pending payout' })

  const now = new Date()
  const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const days = db
    .prepare("SELECT COUNT(*) c FROM driver_attendance WHERE driver_id = ? AND status = 'present' AND date LIKE ?")
    .get(driver_id, period + '%').c
  const amount = Math.round(days * (profile.payout_rate || 0))
  const id = db
    .prepare('INSERT INTO payouts (driver_id, amount, status, period) VALUES (?,?,?,?)')
    .run(driver_id, amount, 'pending', period).lastInsertRowid
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Payout generated', ?, 'payment')"
  ).run(driver_id, `A payout of ₹${amount.toLocaleString('en-IN')} for ${period} has been generated.`)
  res.status(201).json({ payout: db.prepare('SELECT * FROM payouts WHERE id = ?').get(id) })
})

router.get('/payouts', (req, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, u.name AS driver_name FROM payouts p
       JOIN users u ON u.id = p.driver_id ORDER BY p.created_at DESC`
    )
    .all()
  res.json({ payouts: rows })
})

router.post('/payouts/:id/pay', (req, res) => {
  const payout = db.prepare('SELECT * FROM payouts WHERE id = ?').get(req.params.id)
  if (!payout) return res.status(404).json({ error: 'Payout not found' })
  db.prepare("UPDATE payouts SET status = 'paid', paid_at = datetime('now') WHERE id = ?").run(payout.id)
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Payout paid', ?, 'payment')"
  ).run(payout.driver_id, `Your payout of ₹${payout.amount.toLocaleString('en-IN')} has been processed.`)
  res.json({ ok: true })
})

export default router
