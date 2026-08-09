import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const db = new Database(path.join(__dirname, 'smartride.db'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('user','driver','admin')),
  password_hash TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  pickup_location TEXT,
  drop_location TEXT,
  pickup_time TEXT,
  drop_time TEXT,
  vehicle_preference TEXT
);

CREATE TABLE IF NOT EXISTS driver_profiles (
  driver_id INTEGER PRIMARY KEY REFERENCES users(id),
  license_no TEXT,
  vehicle_no TEXT,
  vehicle_model TEXT,
  experience_years INTEGER,
  payout_rate REAL DEFAULT 0,
  documents_status TEXT DEFAULT 'pending',
  verification_status TEXT DEFAULT 'pending',
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS subscription_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  price REAL NOT NULL,
  description TEXT,
  active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  plan_id INTEGER NOT NULL REFERENCES subscription_plans(id),
  status TEXT DEFAULT 'active',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS routes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  driver_id INTEGER REFERENCES users(id),
  vehicle_no TEXT,
  pickup_location TEXT,
  drop_location TEXT,
  route_time TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS route_subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_id INTEGER NOT NULL REFERENCES routes(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(route_id, user_id)
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  subscription_id INTEGER REFERENCES subscriptions(id),
  amount REAL NOT NULL,
  status TEXT DEFAULT 'success',
  method TEXT DEFAULT 'card',
  invoice_no TEXT UNIQUE,
  transaction_id TEXT,
  paid_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rides (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  driver_id INTEGER REFERENCES users(id),
  date TEXT NOT NULL,
  pickup_status TEXT DEFAULT 'scheduled',
  drop_status TEXT DEFAULT 'scheduled',
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, date)
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  admin_response TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS driver_attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  driver_id INTEGER NOT NULL REFERENCES users(id),
  date TEXT NOT NULL,
  status TEXT DEFAULT 'present',
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(driver_id, date)
);

CREATE TABLE IF NOT EXISTS payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  driver_id INTEGER NOT NULL REFERENCES users(id),
  amount REAL NOT NULL,
  status TEXT DEFAULT 'pending',
  period TEXT,
  paid_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS emergency_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  relation TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sos_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_id INTEGER NOT NULL REFERENCES users(id),
  reporter_role TEXT NOT NULL CHECK (reporter_role IN ('user','driver','admin')),
  latitude REAL,
  longitude REAL,
  message TEXT,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS locations (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  role TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);
`)

function addColumnIfMissing(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all()
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}
addColumnIfMissing('routes', 'pickup_lat', 'REAL')
addColumnIfMissing('routes', 'pickup_lng', 'REAL')
addColumnIfMissing('routes', 'drop_lat', 'REAL')
addColumnIfMissing('routes', 'drop_lng', 'REAL')

const ROUTE_COORDS = {
  'Green Valley - Tech Park': [12.9716, 77.5946, 12.9352, 77.6245],
  'Central Station - IT Corridor': [12.9784, 77.5713, 12.9352, 77.6245],
  'Lakeview - Business District': [13.0125, 77.582, 12.9716, 77.5946],
  'North Gate - University': [13.0222, 77.5683, 13.001, 77.5723],
}
{
  const stmt = db.prepare('UPDATE routes SET pickup_lat=?, pickup_lng=?, drop_lat=?, drop_lng=? WHERE name=?')
  for (const [name, [plat, plng, dlat, dlng]] of Object.entries(ROUTE_COORDS)) {
    stmt.run(plat, plng, dlat, dlng, name)
  }
}

const daysAgo = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}
const daysFromNow = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}
const monthPeriod = (offset) => {
  const d = new Date()
  d.setMonth(d.getMonth() - offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const hash = (pw) => bcrypt.hashSync(pw, 10)

function seed() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c
  if (userCount > 0) return

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, phone, role, password_hash, status) VALUES (?,?,?,?,?,?)'
  )
  const insertProfile = db.prepare(
    'INSERT INTO user_profiles (user_id, pickup_location, drop_location, pickup_time, drop_time, vehicle_preference) VALUES (?,?,?,?,?,?)'
  )
  const insertDriverProfile = db.prepare(
    'INSERT INTO driver_profiles (driver_id, license_no, vehicle_no, vehicle_model, experience_years, payout_rate, documents_status, verification_status) VALUES (?,?,?,?,?,?,?,?)'
  )

  const adminId = insertUser.run('Admin', 'admin.smart@smartride.com', '9810000000', 'admin', hash('SmartRideAdmin@2026'), 'active').lastInsertRowid

  const drivers = [
    ['Rahul Sharma', 'rahul@smartride.com', '9820000001', 'MH-01-AB-4821', 'Toyota Innova', 8, 1500, 'verified', 'verified', 'RahulPickupDrop@2026'],
    ['Vikram Patel', 'vikram@smartride.com', '9820000002', 'MH-02-CD-1903', 'Tata Nexon EV', 5, 1200, 'verified', 'verified', 'VikramPickupDrop@2026'],
    ['Suresh Kumar', 'suresh@smartride.com', '9820000003', 'MH-03-EF-7754', 'Mahindra XUV300', 6, 1300, 'verified', 'verified', 'SureshPickupDrop@2026'],
    ['Deepak Yadav', 'deepak@smartride.com', '9820000004', 'MH-04-GH-6622', 'Hyundai Creta', 3, 1100, 'under_review', 'pending', 'DeepakPickupDrop@2026'],
  ]
  const driverIds = drivers.map(([name, email, phone, vno, model, exp, rate, docs, ver, pw]) => {
    const id = insertUser.run(name, email, phone, 'driver', hash(pw), 'active').lastInsertRowid
    insertDriverProfile.run(id, `DL-${id}-${1000 + id}`, vno, model, exp, rate, docs, ver)
    return id
  })
  const [d1, d2, d3, d4] = driverIds

  const users = [
    ['Ananya Iyer', 'ananya@smartride.com', '9830000001', 'Green Valley Phase 2', 'Tech Park Tower B', '08:10', '17:45', 'AC Sedan', 'AnanyaPickupDrop@2026'],
    ['Rohan Mehta', 'rohan@smartride.com', '9830000002', 'Central Station Metro', 'IT Corridor Block C', '08:30', '18:00', 'AC SUV', 'RohanPickupDrop@2026'],
    ['Priya Singh', 'priya@smartride.com', '9830000003', 'Lakeview Colony', 'Business District 4', '08:15', '17:30', 'EV Car', 'PriyaPickupDrop@2026'],
    ['Arjun Nair', 'arjun@smartride.com', '9830000004', 'Green Valley Phase 1', 'Tech Park Tower A', '08:05', '17:50', 'AC Sedan', 'ArjunPickupDrop@2026'],
    ['Meera Joshi', 'meera@smartride.com', '9830000005', 'North Gate', 'University Campus', '07:50', '16:30', 'AC Sedan', 'MeeraPickupDrop@2026'],
    ['Karan Malhotra', 'karan@smartride.com', '9830000006', 'Lakeview Heights', 'Business District 2', '08:20', '18:10', 'AC SUV', 'KaranPickupDrop@2026'],
  ]
  const userIds = users.map(([name, email, phone, pu, drop, pt, dt, vp, pw]) => {
    const id = insertUser.run(name, email, phone, 'user', hash(pw), 'active').lastInsertRowid
    insertProfile.run(id, pu, drop, pt, dt, vp)
    return id
  })
  const [u1, u2, u3, u4, u5, u6] = userIds

  const insertPlan = db.prepare(
    'INSERT INTO subscription_plans (name, duration_days, price, description, active) VALUES (?,?,?,?,?)'
  )
  const pMonthly = insertPlan.run('Monthly Pass', 30, 4999, 'Unlimited weekday pickups & drops for 30 days. Same driver, same vehicle, fixed schedule.', 1).lastInsertRowid
  const pQuarterly = insertPlan.run('Quarterly Pass', 90, 13497, 'Save 10% on 3 months of daily commute with priority scheduling support.', 1).lastInsertRowid
  const pYearly = insertPlan.run('Yearly Pass', 365, 47990, 'Save 20% for a full year. Freeze up to 4 weeks, premium vehicle, dedicated helpline.', 1).lastInsertRowid

  const insertRoute = db.prepare(
    'INSERT INTO routes (name, driver_id, vehicle_no, pickup_location, drop_location, route_time, active, pickup_lat, pickup_lng, drop_lat, drop_lng) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  )
  const r1 = insertRoute.run('Green Valley - Tech Park', d1, 'MH-01-AB-4821', 'Green Valley Gate 2', 'Tech Park Towers A & B', '08:05', 1, 12.9716, 77.5946, 12.9352, 77.6245).lastInsertRowid
  const r2 = insertRoute.run('Central Station - IT Corridor', d2, 'MH-02-CD-1903', 'Central Station Metro', 'IT Corridor Block C', '08:30', 1, 12.9784, 77.5713, 12.9352, 77.6245).lastInsertRowid
  const r3 = insertRoute.run('Lakeview - Business District', d3, 'MH-03-EF-7754', 'Lakeview Colony', 'Business District 4', '08:15', 1, 13.0125, 77.582, 12.9716, 77.5946).lastInsertRowid
  const r4 = insertRoute.run('North Gate - University', null, '', 'North Gate', 'University Campus', '07:50', 1, 13.0222, 77.5683, 13.001, 77.5723).lastInsertRowid
  void r4

  const sub = db.prepare(
    'INSERT INTO subscriptions (user_id, plan_id, status, start_date, end_date) VALUES (?,?,?,?,?)'
  )
  const assign = db.prepare('INSERT OR IGNORE INTO route_subscribers (route_id, user_id) VALUES (?,?)')

  const addSub = (uid, pid, status, startOffset, endOffset, routeId) => {
    const id = sub.run(uid, pid, status, daysAgo(startOffset), daysFromNow(endOffset)).lastInsertRowid
    if (routeId) assign.run(routeId, uid)
    return id
  }
  const s1 = addSub(u1, pQuarterly, 'active', 45, 45, r1)
  const s2 = addSub(u2, pMonthly, 'active', 12, 18, r2)
  const s3 = addSub(u3, pYearly, 'active', 120, 245, r3)
  const s4 = addSub(u4, pMonthly, 'active', 3, 27, r1)
  const s5 = addSub(u5, pMonthly, 'active', 20, 10, r4)
  const s6 = addSub(u6, pYearly, 'active', 200, 165, r3)
  addSub(u1, pMonthly, 'expired', 90, 0, r1)

  const pay = db.prepare(
    'INSERT INTO payments (user_id, subscription_id, amount, status, method, invoice_no, transaction_id, paid_at) VALUES (?,?,?,?,?,?,?,?)'
  )
  const inv = (n) => `INV-2026-${String(n).padStart(4, '0')}`
  pay.run(u1, s1, 13497, 'success', 'upi', inv(1001), 'TXN-881210', daysAgo(45))
  pay.run(u2, s2, 4999, 'success', 'card', inv(1002), 'TXN-881211', daysAgo(12))
  pay.run(u3, s3, 47990, 'success', 'upi', inv(1003), 'TXN-881212', daysAgo(120))
  pay.run(u4, s4, 4999, 'success', 'card', inv(1004), 'TXN-881213', daysAgo(3))
  pay.run(u5, s5, 4999, 'success', 'netbanking', inv(1005), 'TXN-881214', daysAgo(20))
  pay.run(u6, s6, 47990, 'success', 'upi', inv(1006), 'TXN-881215', daysAgo(200))
  pay.run(u1, null, 4999, 'success', 'card', inv(1007), 'TXN-881216', daysAgo(90))

  const ride = db.prepare('INSERT INTO rides (user_id, driver_id, date, pickup_status, drop_status) VALUES (?,?,?,?,?)')
  const pickupFlow = ['picked_up', 'picked_up', 'no_show', 'picked_up', 'picked_up']
  for (let i = 1; i <= 6; i++) {
    const uid = [u1, u2, u3, u4, u5, u6][i - 1]
    const did = [d1, d2, d3, d1, d4, d3][i - 1]
    for (let d = 1; d <= 5; d++) {
      const status = pickupFlow[(i + d) % pickupFlow.length]
      ride.run(uid, did, daysAgo(d), status, status === 'no_show' ? 'no_show' : 'dropped')
    }
  }

  const notif = db.prepare('INSERT INTO notifications (user_id, title, message, type, read) VALUES (?,?,?,?,?)')
  notif.run(u1, 'Payment successful', 'Your quarterly subscription of ₹13,497 has been activated.', 'payment', 1)
  notif.run(u1, 'Ride reminder', 'Your pickup from Green Valley Phase 2 is tomorrow at 08:10 with Rahul Sharma (MH-01-AB-4821).', 'reminder', 0)
  notif.run(u2, 'Plan expiring soon', 'Your Monthly Pass ends on ' + daysFromNow(18) + '. Renew now to keep your seat.', 'reminder', 0)
  notif.run(u3, 'Driver update', 'Suresh Kumar (MH-03-EF-7754) is your new assigned driver from tomorrow.', 'service', 1)
  notif.run(u4, 'Welcome to Smart Ride', 'Your account is active. Your pickup is scheduled at 08:05 from Green Valley Phase 1.', 'info', 1)
  notif.run(u5, 'Route unassigned', 'Your route is awaiting driver assignment. We will update you shortly.', 'service', 0)
  notif.run(u2, 'Invoice available', 'Invoice INV-2026-1002 is available in your payment history.', 'payment', 1)

  const complaint = db.prepare('INSERT INTO complaints (user_id, subject, message, status, admin_response, resolved_at) VALUES (?,?,?,?,?,?)')
  complaint.run(u2, 'Late pickup', 'Driver arrived 20 minutes late this morning.', 'resolved', 'We apologize. Driver has been notified and schedules adjusted.', daysAgo(4))
  complaint.run(u4, 'Vehicle AC not working', 'AC was not functional on the morning ride.', 'in_progress', null, null)
  complaint.run(u6, 'Change drop point', 'Please allow drop at Business District Gate 2 from next week.', 'open', null, null)

  const contact = db.prepare('INSERT INTO emergency_contacts (user_id, name, phone, relation) VALUES (?,?,?,?)')
  contact.run(u1, 'Ravi Iyer', '9845011223', 'Father')
  contact.run(u1, 'Nisha Iyer', '9845022334', 'Sister')
  contact.run(u2, 'Sneha Mehta', '9845033445', 'Wife')
  contact.run(u3, 'Ajay Singh', '9845044556', 'Brother')
  contact.run(u4, 'Lakshmi Nair', '9845055667', 'Mother')

  const sos = db.prepare('INSERT INTO sos_alerts (reporter_id, reporter_role, latitude, longitude, message, status, created_at, resolved_at) VALUES (?,?,?,?,?,?,?,?)')
  sos.run(u1, 'user', 12.9721, 77.5938, 'Feeling unsafe near pickup point, please check.', 'resolved', daysAgo(3) + 'T07:40:00', daysAgo(3) + 'T07:55:00')
  sos.run(u2, 'user', 12.9788, 77.571, 'Missed my pickup, need alternate transport.', 'active', daysAgo(1) + 'T08:35:00', null)

  const attendance = db.prepare('INSERT INTO driver_attendance (driver_id, date, status) VALUES (?,?,?)')
  for (const did of [d1, d2, d3, d4]) {
    for (let d = 1; d <= 5; d++) {
      attendance.run(did, daysAgo(d), 'present')
    }
  }

  const payout = db.prepare('INSERT INTO payouts (driver_id, amount, status, period, paid_at) VALUES (?,?,?,?,?)')
  payout.run(d1, 30000, 'paid', monthPeriod(1), daysAgo(6))
  payout.run(d2, 24000, 'paid', monthPeriod(1), daysAgo(6))
  payout.run(d3, 26000, 'paid', monthPeriod(1), daysAgo(6))
  payout.run(d1, 7500, 'pending', monthPeriod(0), null)
  payout.run(d2, 6000, 'pending', monthPeriod(0), null)
  payout.run(d3, 6500, 'pending', monthPeriod(0), null)

  void adminId
  console.log('Seeded Smart Ride database.')
}

seed()
