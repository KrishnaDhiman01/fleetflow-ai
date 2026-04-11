"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

export type AuthRole = "admin" | "driver" | "student"

export type AuthUser = {
  role: AuthRole
  name: string
}

type AuthContextValue = {
  user: AuthUser | null
  login: (role: AuthRole) => void
  logout: () => void
}

const STORAGE_KEY = "transitpulse_auth_v1"

const AuthContext = createContext<AuthContextValue | null>(null)

function readStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthUser
    if (parsed?.role && parsed?.name) return parsed
  } catch {
    localStorage.removeItem(STORAGE_KEY)
  }
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)

  useEffect(() => {
    setUser(readStoredUser())
  }, [])

  const login = useCallback((role: AuthRole) => {
    const next: AuthUser =
      role === "admin"
        ? { role: "admin", name: "Fleet Admin" }
        : role === "student"
        ? { role: "student", name: "Student Access" }
        : { role: "driver", name: "Driver" }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setUser(next)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
