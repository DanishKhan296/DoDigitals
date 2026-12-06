'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/client/api'
import { defaultSettings } from '@/lib/default-settings'
import type { AppSettings } from '@/lib/types'

interface SettingsContextValue {
  settings: AppSettings
  loading: boolean
  /** True when the backend reports the Supabase schema is not applied yet. */
  setupRequired: boolean
  refresh: () => Promise<void>
  update: (items: { key: string; value: unknown }[]) => Promise<void>
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

function hexForVar(color: string | undefined): string | null {
  if (!color) return null
  const v = color.trim()
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v) ? v : null
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => defaultSettings())
  const [loading, setLoading] = useState(true)
  const [setupRequired, setSetupRequired] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const { settings: raw } = await api.settings.get()
      console.log('SETTINGS API SUCCESS')
      setSettings({ ...defaultSettings(), ...(raw as Partial<AppSettings>) })
      setSetupRequired(false)
    } catch (err) {
      console.error('SETTINGS API ERROR:', err)
      // The backend returns 503 + code DB_SETUP while the Supabase schema is missing.
      const isSetup =
        err instanceof Error &&
        'status' in err &&
        (err as { status?: number }).status === 503
      if (isSetup) setSetupRequired(true)
      // keep defaults on other failures
    } finally {
      setLoading(false)
    }
  }, [])

  const update = useCallback(async (items: { key: string; value: unknown }[]) => {
    const { settings: raw } = await api.settings.update(items)
    setSettings({ ...defaultSettings(), ...(raw as Partial<AppSettings>) })
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Apply CMS theme (accent color, radius, heading font) to CSS variables
  useEffect(() => {
    const root = document.documentElement
    const primary = hexForVar(settings.theme?.primary)
    if (primary) {
      root.style.setProperty('--primary', primary)
      root.style.setProperty('--ring', primary)
      root.style.setProperty('--sidebar-primary', primary)
      root.style.setProperty('--chart-1', primary)
    }
    const radius = Number(settings.theme?.radius)
    if (Number.isFinite(radius) && radius >= 0.25 && radius <= 1.75) {
      root.style.setProperty('--radius', `${radius}rem`)
    }
    if (settings.theme?.fontHeading === 'inter') {
      root.style.setProperty('--font-space', 'var(--font-inter)')
    } else {
      root.style.setProperty('--font-space', 'var(--font-space-grotesk)')
    }
  }, [settings.theme?.primary, settings.theme?.radius, settings.theme?.fontHeading])

  // Dynamic document title from CMS SEO settings
  useEffect(() => {
    if (settings.seo?.title) {
      document.title = settings.seo.title
    }
  }, [settings.seo?.title])

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, loading, setupRequired, refresh, update }),
    [settings, loading, setupRequired, refresh, update]
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider')
  return ctx
}

/** Convenience hook for the database setup state. */
export function useSetupStatus(): { setupRequired: boolean; settings: AppSettings; loading: boolean } {
  const { setupRequired, settings, loading } = useSettings()
  return { setupRequired, settings, loading }
}
