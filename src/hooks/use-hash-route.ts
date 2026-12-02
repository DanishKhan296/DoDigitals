'use client'

import { useCallback, useSyncExternalStore } from 'react'

function currentPath(): string {
  if (typeof window === 'undefined') return '/'
  const hash = window.location.hash.replace(/^#/, '')
  return hash.startsWith('/') ? hash : `/${hash}`
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  window.addEventListener('popstate', onChange)
  return () => {
    window.removeEventListener('hashchange', onChange)
    window.removeEventListener('popstate', onChange)
  }
}

export function useHashRoute() {
  // useSyncExternalStore keeps SSR output ("path = /") and the first client
  // render consistent, then re-renders with the real hash after hydration —
  // no mismatch and no visible flash.
  const path = useSyncExternalStore(subscribe, currentPath, () => '/')

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`
    if (currentPath() === target) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    window.location.hash = target
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [])

  return { path, navigate }
}

export function navigateTo(to: string) {
  const target = to.startsWith('/') ? to : `/${to}`
  window.location.hash = target
  window.scrollTo({ top: 0 })
}
