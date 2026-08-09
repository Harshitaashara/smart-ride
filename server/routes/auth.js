import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { db } from '../db.js'
import { signToken, requireAuth } from '../middleware.js'

const router = Router()

router.post('/signup', (req, res) => {
  const { name, email, phone, password, role } = req.body || {}
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Name, email, password and role are required' })
  }
  if (!['user', 'driver'].includes(role)) {
    return res.status(400).json({ error: 'Role must be user or driver' })
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase())
  if (exists) return res.status(409).json({ error: 'An account with this email already exists' })

  const hash = bcrypt.hashSync(password, 10)
  const result = db
    .prepare('INSERT INTO users (name, email, phone, role, password_hash) VALUES (?,?,?,?,?)')
    .run(name, email.toLowerCase(), phone || null, role, hash)

  const userId = result.lastInsertRowid
  if (role === 'user') {
    db.prepare('INSERT INTO user_profiles (user_id) VALUES (?)').run(userId)
  } else {
    db.prepare('INSERT INTO driver_profiles (driver_id) VALUES (?)').run(userId)
    db.prepare(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Welcome to Smart Ride', 'Your driver account is created. Please complete onboarding with license and vehicle documents.', 'info')"
    ).run(userId)
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
  res.status(201).json({ token: signToken(user), user: publicUser(user) })
})

router.post('/login', (req, res) => {
  const { email, password, role } = req.body || {}
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase())
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }
  if (role && role !== user.role) {
    return res.status(403).json({ error: 'This account is not a ' + role + ' account' })
  }
  if (user.status !== 'active') {
    return res.status(403).json({ error: 'This account has been suspended' })
  }
  res.json({ token: signToken(user), user: publicUser(user) })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) })
})

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    createdAt: user.created_at,
  }
}

export default router
