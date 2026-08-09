import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { api, fmt } from '../api.js'

const features = [
  { icon: 'clock', title: 'Fixed Timings', text: 'Guaranteed pickup and drop at the same time every working day — no surges, no waiting games.' },
  { icon: 'user', title: 'Same Driver & Vehicle', text: 'Your driver and vehicle stay constant for the entire subscription, so you always know who is taking you.' },
  { icon: 'card', title: 'Predictable Pricing', text: 'Pay once per month, quarter or year. Lock in your commute cost and never open the meter again.' },
  { icon: 'shieldcheck', title: 'Verified & Safe', text: 'Every driver is document-verified and vehicles are checked. Track status and attendance in real time.' },
  { icon: 'route', title: 'Your Route, Your Seat', text: 'Join a fixed route that matches your pickup and drop points, or we assign the nearest match.' },
  { icon: 'pin', title: 'Live GPS Tracking', text: 'Watch your vehicle move in real time on the map and share your own location with your driver.' },
  { icon: 'alert', title: 'One-tap SOS', text: 'An emergency alert with your live location goes straight to our control room and your saved contacts.' },
  { icon: 'bell', title: 'Smart Reminders', text: 'Ride reminders, invoice updates and service alerts delivered straight to your notifications.' },
]

const steps = [
  { n: '01', title: 'Create your account', text: 'Sign up with your email or mobile in under a minute.' },
  { n: '02', title: 'Set pickup & drop details', text: 'Tell us where and when you commute every day.' },
  { n: '03', title: 'Pick a subscription', text: 'Choose monthly, quarterly or yearly. Pay securely online.' },
  { n: '04', title: 'Ride every day', text: 'Same driver, same vehicle, same schedule. Just show up.' },
]

export default function Landing() {
  const [plans, setPlans] = useState([])

  useEffect(() => {
    api('/plans').then((d) => setPlans(d.plans)).catch(() => {})
  }, [])

  return (
    <div>
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="brand">
            <Icon name="bus" size={26} />
            Smart Ride
          </Link>
          <div className="row">
            <Link to="/login" className="btn btn-ghost" style={{ color: '#fff' }}>Log in</Link>
            <Link to="/signup" className="btn btn-light btn-sm">Get Started</Link>
          </div>
        </div>
      </nav>

      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div>
            <h1>Your daily commute, on subscription.</h1>
            <p>
              Smart Ride gives office employees, students and professionals a fixed pickup, drop,
              driver and vehicle — for a predictable monthly, quarterly or yearly plan. No
              on-demand surges. Just reliable rides, every single day.
            </p>
            <div className="hero-cta">
              <Link to="/signup" className="btn btn-light">
                Subscribe now
              </Link>
              <Link to="/login" className="btn btn-outline-light">
                Explore as driver partner
              </Link>
            </div>
          </div>
          <div className="hero-card">
            <h3>Today's ride</h3>
            <div className="route-line">
              <Icon name="pin" className="pin" size={18} />
              <div>
                <div style={{ fontWeight: 700 }}>Green Valley Phase 2</div>
                <div className="small muted">Pickup 08:10</div>
              </div>
            </div>
            <div className="route-line" style={{ justifyContent: 'center' }}>
              <Icon name="car" size={20} style={{ color: '#1d4ed8' }} />
            </div>
            <div className="route-line">
              <Icon name="pin" className="pin" size={18} />
              <div>
                <div style={{ fontWeight: 700 }}>Tech Park Tower B</div>
                <div className="small muted">Drop 17:45</div>
              </div>
            </div>
            <div className="row" style={{ marginTop: 12, background: '#f8fafc', padding: 10, borderRadius: 9 }}>
              <Icon name="shieldcheck" style={{ color: '#16a34a' }} size={18} />
              <div className="small">
                <b>Rahul Sharma</b> · MH-01-AB-4821
                <div className="muted">Quarterly Pass · Active</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <h2>Why Smart Ride?</h2>
        <p className="sub">Reliability and predictable commuting costs, by design.</p>
        <div className="grid grid-3">
          {features.map((f) => (
            <div className="feature-card" key={f.title}>
              <span className="fc-icon"><Icon name={f.icon} size={22} /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section" style={{ paddingTop: 0 }}>
        <h2>How it works</h2>
        <p className="sub">From signup to seat, in four steps.</p>
        <div className="grid grid-4">
          {steps.map((s) => (
            <div className="feature-card" key={s.n} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--primary)', opacity: 0.35 }}>{s.n}</div>
              <h3 style={{ margin: '8px 0 6px' }}>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section" style={{ paddingTop: 0 }}>
        <h2>Simple, transparent pricing</h2>
        <p className="sub">One payment, zero surge pricing. Cancel or pause anytime between cycles.</p>
        <div className="grid grid-3">
          {plans.map((p, i) => (
            <div className={`plan-card${i === 1 ? ' popular' : ''}`} key={p.id}>
              {i === 1 && <span className="pop-tag">Most popular</span>}
              <div className="plan-name">{p.name}</div>
              <div className="plan-price">
                {fmt(p.price)} <span>/ {p.duration_days} days</span>
              </div>
              <p className="plan-desc">{p.description}</p>
              <ul className="plan-features">
                <li><Icon name="check" size={16} /> Fixed daily pickup & drop</li>
                <li><Icon name="check" size={16} /> Same verified driver & vehicle</li>
                <li><Icon name="check" size={16} /> Live schedule & ride tracking</li>
                {i === 2 && <li><Icon name="check" size={16} /> 4 weeks of plan freeze</li>}
                {i === 1 && <li><Icon name="check" size={16} /> Priority scheduling support</li>}
              </ul>
              <Link to="/signup" className="btn btn-block">Choose {p.name}</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section" style={{ paddingTop: 0, paddingBottom: 40 }}>
        <div className="banner">
          <div>
            <h2>Join the network as a driver partner</h2>
            <p>Steady weekly income, fixed routes, and a community that values your reliability.</p>
          </div>
          <Link to="/signup" className="btn btn-light">Apply as driver</Link>
        </div>
      </section>

      <footer className="landing-footer">
        Smart Ride · Monthly Pickup & Drop Subscription Platform · © {new Date().getFullYear()}
      </footer>
    </div>
  )
}
