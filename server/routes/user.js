import { Router } from 'express'
import { db } from '../db.js'
import { requireAuth } from '../middleware.js'

const router = Router()
router.use(requireAuth)

router.get('/profile', (req, res) => {
  const profile = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(req.user.id)
  res.json({ profile })
})

router.put('/profile', (req, res) => {
  const { pickup_location, drop_location, pickup_time, drop_time, vehicle_preference } = req.body || {}
  const current = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(req.user.id) || {}
  db.prepare(
    `UPDATE user_profiles SET
       pickup_location=?, drop_location=?, pickup_time=?, drop_time=?, vehicle_preference=?
     WHERE user_id=?`
  ).run(
    pickup_location ?? current.pickup_location,
    drop_location ?? current.drop_location,
    pickup_time ?? current.pickup_time,
    drop_time ?? current.drop_time,
    vehicle_preference ?? current.vehicle_preference,
    req.user.id
  )
  res.json({ profile: db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(req.user.id) })
})

router.get('/subscriptions', (req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, p.name AS plan_name, p.duration_days AS duration_days, p.price AS plan_price
       FROM subscriptions s JOIN subscription_plans p ON p.id = s.plan_id
       WHERE s.user_id = ? ORDER BY s.created_at DESC`
    )
    .all(req.user.id)
  const active = rows.find((r) => r.status === 'active')
  res.json({ subscriptions: rows, active })
})

router.post('/subscribe', (req, res) => {
  const { plan_id, method } = req.body || {}
  if (!plan_id) return res.status(400).json({ error: 'Select a plan' })
  const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(plan_id)
  if (!plan || !plan.active) return res.status(404).json({ error: 'Plan not found or inactive' })

  const activeSub = db
    .prepare("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active'")
    .get(req.user.id)
  if (activeSub) {
    return res.status(409).json({ error: 'You already have an active subscription. Renew when it ends.' })
  }

  const today = new Date()
  const start = today.toISOString().slice(0, 10)
  const end = new Date(today.getTime() + plan.duration_days * 86400000).toISOString().slice(0, 10)

  const subId = db
    .prepare('INSERT INTO subscriptions (user_id, plan_id, status, start_date, end_date) VALUES (?,?,?,?,?)')
    .run(req.user.id, plan.id, 'active', start, end).lastInsertRowid

  const invoiceNo = 'INV-' + new Date().getFullYear() + '-' + String(2000 + db.prepare('SELECT COUNT(*) c FROM payments').get().c + 1)
  const txId = 'TXN-' + Math.floor(100000 + Math.random() * 900000)
  const amount = Math.round(plan.price * 100) / 100
  db.prepare(
    'INSERT INTO payments (user_id, subscription_id, amount, status, method, invoice_no, transaction_id) VALUES (?,?,?,?,?,?,?)'
  ).run(req.user.id, subId, amount, 'success', method || 'card', invoiceNo, txId)

  autoAssignRoute(req.user.id)

  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Payment successful', ?, 'payment')"
  ).run(req.user.id, `Your ${plan.name} of ₹${amount.toLocaleString('en-IN')} is active till ${end}. Invoice ${invoiceNo}.`)
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Subscription activated', ?, 'info')"
  ).run(req.user.id, `Your ${plan.name} subscription is now active. Check your schedule for daily pickup details.`)

  res.status(201).json({
    subscription: db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(subId),
    payment: db.prepare('SELECT * FROM payments WHERE invoice_no = ?').get(invoiceNo),
  })
})

function autoAssignRoute(userId) {
  const profile = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId)
  const location = profile?.pickup_location || ''
  const route =
    db.prepare('SELECT * FROM routes WHERE active = 1 AND pickup_location = ?').get(location) ||
    db.prepare('SELECT * FROM routes WHERE active = 1 ORDER BY id ASC LIMIT 1').get()
  if (!route) return
  const existing = db.prepare('SELECT * FROM route_subscribers WHERE route_id = ? AND user_id = ?').get(route.id, userId)
  if (existing) return
  db.prepare('INSERT INTO route_subscribers (route_id, user_id) VALUES (?,?)').run(route.id, userId)
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Route assigned', ?, 'service')"
  ).run(userId, `You have been assigned to the ${route.name} route. Your driver details will appear in your schedule.`)
}

router.get('/payments', (req, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, s.plan_id, pl.name AS plan_name
       FROM payments p
       LEFT JOIN subscriptions s ON s.id = p.subscription_id
       LEFT JOIN subscription_plans pl ON pl.id = s.plan_id
       WHERE p.user_id = ? ORDER BY p.paid_at DESC`
    )
    .all(req.user.id)
  res.json({ payments: rows })
})

router.get('/schedule', (req, res) => {
  const today = new Date().toISOString().slice(0, 10)
  const sub = db
    .prepare("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active' ORDER BY start_date DESC LIMIT 1")
    .get(req.user.id)
  const profile = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(req.user.id)
  const assignment = db
    .prepare('SELECT * FROM route_subscribers WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(req.user.id)
  let route = null
  let driver = null
  if (assignment) {
    route = db.prepare('SELECT * FROM routes WHERE id = ?').get(assignment.route_id) || null
    if (route && route.driver_id) {
      const d = db.prepare('SELECT * FROM users WHERE id = ?').get(route.driver_id)
      const dp = db.prepare('SELECT * FROM driver_profiles WHERE driver_id = ?').get(route.driver_id)
      driver = { name: d.name, phone: d.phone, vehicle_no: dp?.vehicle_no, vehicle_model: dp?.vehicle_model }
    }
  }
  const todayRide = db.prepare('SELECT * FROM rides WHERE user_id = ? AND date = ?').get(req.user.id, today) || null
  const recentRides = db
    .prepare('SELECT * FROM rides WHERE user_id = ? AND date <= ? ORDER BY date DESC LIMIT 14')
    .all(req.user.id, today)

  res.json({ today, sub, profile, route, driver, todayRide, recentRides })
})

router.get('/notifications', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 30')
    .all(req.user.id)
  res.json({ notifications: rows })
})

router.post('/notifications/read-all', (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id)
  res.json({ ok: true })
})

router.post('/notifications/:id/read', (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id)
  res.json({ ok: true })
})

router.get('/complaints', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM complaints WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id)
  res.json({ complaints: rows })
})

router.post('/complaints', (req, res) => {
  const { subject, message } = req.body || {}
  if (!subject || !message) return res.status(400).json({ error: 'Subject and message are required' })
  const id = db
    .prepare('INSERT INTO complaints (user_id, subject, message) VALUES (?,?,?)')
    .run(req.user.id, subject, message).lastInsertRowid
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Complaint received', 'We have received your complaint and our support team will respond shortly.', 'info')"
  ).run(req.user.id)
  res.status(201).json({ complaint: db.prepare('SELECT * FROM complaints WHERE id = ?').get(id) })
})

export default router
