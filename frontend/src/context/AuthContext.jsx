import { createContext, useCallback, useContext, useEffect, useState } from 'react'

import { api, errorMessage, tokenStore } from '../services/api'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(tokenStore.get()))

  // On page load, restore the session if a token is saved.
  useEffect(() => {
    if (!tokenStore.get()) return
    api
      .get('/api/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    try {
      const { data } = await api.post('/api/auth/login', { email, password })
      tokenStore.set(data.access_token)
      const me = await api.get('/api/auth/me')
      setUser(me.data)
    } catch (error) {
      throw new Error(errorMessage(error))
    }
  }, [])

  const register = useCallback(async (name, email, password) => {
    try {
      await api.post('/api/auth/register', { name, email, password })
    } catch (error) {
      throw new Error(errorMessage(error))
    }
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
