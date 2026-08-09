import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/auth.js'
import planRoutes from './routes/plans.js'
import userRoutes from './routes/user.js'
import driverRoutes from './routes/driver.js'
import adminRoutes from './routes/admin.js'
import trackingRoutes from './routes/tracking.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'smart-ride-api' }))

app.use('/api/auth', authRoutes)
app.use('/api/plans', planRoutes)
app.use('/api/user', userRoutes)
app.use('/api/driver', driverRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', trackingRoutes)

const dist = path.join(__dirname, '..', 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(dist, 'index.html'))
    }
    next()
  })
}

app.use((err, req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`Smart Ride API running on http://localhost:${PORT}`)
})
