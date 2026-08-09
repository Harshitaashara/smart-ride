# Smart Ride — Monthly Pickup & Drop Subscription Platform

A subscription-based transportation platform for daily commuters (office employees, students,
working professionals). Unlike on-demand ride services, Smart Ride offers **fixed pickup/drop
locations, timings, and the same driver and vehicle** for a defined subscription period
(monthly, quarterly or yearly).

## Tech stack

- **Frontend:** React 19 + Vite, React Router, Recharts, Leaflet (live maps), custom CSS design system
- **Backend:** Node.js + Express (REST API)
- **Database:** SQLite (`better-sqlite3`), auto-seeded on first run
- **Auth:** JWT (email/password, role-based access)
- **Payments:** Simulated checkout (records invoices/payment history, no real money)
- **Live GPS:** Browser Geolocation + simulated vehicle movement along the assigned route (falls back to a time-based simulation when the driver is offline)

## Getting started

```bash
npm install
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:4000 (proxied via `/api`)

Build & lint:

```bash
npm run build
npm run lint
```

## Demo accounts

| Role   | Email                       | Password                |
| ------ | --------------------------- | ----------------------- |
| Rider  | `ananya@smartride.com`      | `AnanyaPickupDrop@2026` |
| Driver | `rahul@smartride.com`       | `RahulPickupDrop@2026`  |
| Admin  | `admin.smart@smartride.com` | `SmartRideAdmin@2026`   |

New signups pick their role (Rider or Driver Partner). Admin is seeded.

## Modules

### Rider
- Signup/login, profile with pickup & drop details and timings
- Subscription plans (monthly / quarterly / yearly) with simulated online payment
- Fixed schedule + assigned driver/vehicle visibility, today's ride status
- **Live GPS tracking:** map with the moving vehicle (real driver GPS when live, otherwise simulated), ETA, route progress, and optional "share my live location"
- **Emergency SOS:** one-tap alert with live location, saved emergency contacts, and alert history
- Invoice/payment history, service notifications & ride reminders
- Complaint tickets with admin responses

### Driver
- Onboarding (license + vehicle documents) and verification workflow
- Assigned route with the list of subscribed riders
- **Live GPS:** "go live" toggle broadcasts the driver's position to riders in real time; live rider positions are shown on a map
- **Driver safety SOS** with location sharing
- Daily attendance tracking (starts the day, updates pickup/drop status per rider)
- Earnings (present days × daily rate) and payout history

### Admin
- Analytics dashboard (revenue trend, plan distribution, top routes, KPIs)
- **SOS control room:** real-time alert feed with reporter details, live-location map, and resolve workflow (notifies the reporter)
- User & driver management, document verification
- Route creation and driver-route assignment, rider assignment per route
- Subscription plan & pricing control
- Complaint management and monthly payout generation/settlement

## Project structure

```
server/
  index.js          Express app
  db.js             SQLite schema + seed data + migrations
  middleware.js     JWT auth + role guards
  routes/           auth, plans, user, driver, admin, tracking/SOS APIs
src/
  api.js            fetch client + auth token helpers
  context/          AuthProvider + useAuth hook
  components/       Layout (sidebar/topbar), Map (Leaflet), SosButton, Icon, UI primitives
  pages/            Landing/Login/Signup + user/, driver/, admin/ dashboards
```

The SQLite file is created automatically at `server/smartride.db` (git-ignored).
Delete it to reset to fresh seed data.
