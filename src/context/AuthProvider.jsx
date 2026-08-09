import { useEffect, useState, useCallback } from 'react'
import { AuthContext } from './authContext.js'
import { api, getToken, setToken } from '../api.js'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(getToken()))

  const refresh = useCallback(async () => {
    if (!getToken()) return
    try {
      const data = await api('/auth/me')
      setUser(data.user)
    } catch {
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!getToken()) return
      try {
        const data = await api('/auth/me')
        if (!cancelled) setUser(data.user)
      } catch {
        setToken(null)
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const login = async (email, password, role) => {
    const data = await api('/auth/login', { method: 'POST', body: { email, password, role } })
    setToken(data.token)
    setUser(data.user)
    return data.user
  }

  const signup = async (payload) => {
    const data = await api('/auth/signup', { method: 'POST', body: payload })
    setToken(data.token)
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}
