import { Router } from 'express'
import { db } from '../db.js'
import { requireAuth, requireRole } from '../middleware.js'

const router = Router()

router.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM subscription_plans ORDER BY duration_days ASC')
    .all()
  res.json({ plans: rows })
})

router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  const { name, duration_days, price, description, active } = req.body || {}
  if (!name || !duration_days || !price) {
    return res.status(400).json({ error: 'Name, duration and price are required' })
  }
  const result = db
    .prepare(
      'INSERT INTO subscription_plans (name, duration_days, price, description, active) VALUES (?,?,?,?,?)'
    )
    .run(name, duration_days, price, description || null, active === false ? 0 : 1)
  res.status(201).json({ plan: db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(result.lastInsertRowid) })
})

router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(req.params.id)
  if (!plan) return res.status(404).json({ error: 'Plan not found' })
  const { name, duration_days, price, description, active } = req.body || {}
  db.prepare(
    'UPDATE subscription_plans SET name=?, duration_days=?, price=?, description=?, active=? WHERE id=?'
  ).run(
    name ?? plan.name,
    duration_days ?? plan.duration_days,
    price ?? plan.price,
    description ?? plan.description,
    active === undefined ? plan.active : active ? 1 : 0,
    plan.id
  )
  res.json({ plan: db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(plan.id) })
})

router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM subscription_plans WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

export default router
