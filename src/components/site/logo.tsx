'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { useSettings } from '@/lib/client/settings'
import { cn } from '@/lib/utils'

export function Logo({ className, onClick }: { className?: string; onClick?: () => void }) {
  const { resolvedTheme } = useTheme()
  const { settings } = useSettings()
  const { logoLight, logoDark, siteName } = settings.branding
  const [mounted, setMounted] = useState(false)

  // Avoid SSR/client hydration mismatch: render the light logo until the
  // client confirms which theme is active.
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const src = mounted && resolvedTheme === 'dark' ? logoDark || '/logo-dark.svg' : logoLight || '/logo-light.svg'

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex items-center gap-2 transition hover:opacity-85', className)}
      aria-label={`${siteName} — home`}
    >
      <img src={src} alt={siteName} className="h-15 w-auto" />
    </button>
  )
}
