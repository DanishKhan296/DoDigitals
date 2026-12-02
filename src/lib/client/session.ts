'use client'

import { create } from 'zustand'
import { api, ApiError, setUnauthorizedHandler } from '@/lib/client/api'
import type { SafeUser } from '@/lib/types'

interface SessionState {
  user: SafeUser | null
  ready: boolean
  loading: boolean
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<SafeUser>
  register: (name: string, email: string, password: string) => Promise<SafeUser>
  logout: () => Promise<void>
  setUser: (user: SafeUser | null) => void
}

export const useSession = create<SessionState>((set) => ({
  user: null,
  ready: false,
  loading: false,

  refresh: async () => {
    try {
      const { user } = await api.auth.me()
      set({ user, ready: true })
    } catch {
      set({ user: null, ready: true })
    }
  },

  login: async (email, password) => {
    set({ loading: true })
    try {
      const { user } = await api.auth.login(email, password)
      set({ user })
      return user
    } finally {
      set({ loading: false })
    }
  },

  register: async (name, email, password) => {
    set({ loading: true })
    try {
      const { user } = await api.auth.register(name, email, password)
      set({ user })
      return user
    } finally {
      set({ loading: false })
    }
  },

  logout: async () => {
    try {
      await api.auth.logout()
    } catch (err) {
      if (!(err instanceof ApiError)) throw err
    }
    set({ user: null })
  },

  setUser: (user) => set({ user }),
}))

// If the server invalidates our session (expired cookie, deactivated account),
// reset the client to a signed-out state so guards redirect to /login.
setUnauthorizedHandler(() => {
  const state = useSession.getState()
  if (state.user || !state.ready) {
    state.setUser(null)
  }
})
