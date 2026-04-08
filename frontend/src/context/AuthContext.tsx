import { createContext, useContext, useState, type ReactNode } from 'react'
import type { User } from '../types'

interface AuthContextType {
  user: User | null
  token: string | null
  setAuth: (user: User, token: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sportiq_token'))
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('sportiq_user')
    return raw ? JSON.parse(raw) : null
  })

  const setAuth = (u: User, t: string) => {
    setUser(u)
    setToken(t)
    localStorage.setItem('sportiq_token', t)
    localStorage.setItem('sportiq_user', JSON.stringify(u))
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('sportiq_token')
    localStorage.removeItem('sportiq_user')
  }

  return <AuthContext.Provider value={{ user, token, setAuth, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
