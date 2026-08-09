import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Smart Ride error:', error, info)
  }

  render() {
    if (this.state.error) {
      const err = this.state.error
      return (
        <div style={{ padding: 40, fontFamily: 'system-ui, sans-serif', maxWidth: 760, margin: '0 auto', color: '#111827' }}>
          <h2>Something went wrong</h2>
          <p>The error message is shown below — please copy it and share it.</p>
          <pre style={{ background: '#fef2f2', color: '#b91c1c', padding: 16, borderRadius: 8, overflow: 'auto', whiteSpace: 'pre-wrap' }}>
            {err.message}
            {'\n\n'}
            {err.stack}
          </pre>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 8,
              padding: '10px 18px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            }}
          >
            Reload page
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
