'use client'

import { useSettings } from '@/lib/client/settings'
import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { GraduationCap } from 'lucide-react'
import { ApiError } from '@/lib/client/api'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/shared/ui-bits'
import { cn } from '@/lib/utils'

// ─── Motion helpers ──────────────────────────────────────────────────────────

/**
 * Reveal — scroll-triggered fade/slide used across all marketing sections.
 * Pass `delay` (typically index * 0.05) to stagger items in a list.
 */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5, delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ─── Page hero band (About / Services / Courses headers) ─────────────────────

export function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <section className="relative overflow-hidden border-b bg-muted/40">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_80%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
      />
      <div className="container-x relative py-16 text-center sm:py-20 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-3xl"
        >
          {eyebrow ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              {eyebrow}
            </span>
          ) : null}
          <h1 className="mt-4 font-heading text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
          {subtitle ? <p className="mt-4 text-base text-muted-foreground sm:text-lg">{subtitle}</p> : null}
        </motion.div>
      </div>
    </section>
  )
}

// ─── Image with gradient fallback ────────────────────────────────────────────

/**
 * Renders a plain <img>, or a decorative gradient tile with a GraduationCap
 * icon when the source URL is empty/undefined.
 */

export function ImageOrThumb({
  src,
  alt,
  className,
  iconClassName,
  priority = false,
}: {
  src?: string
  alt: string
  className?: string
  iconClassName?: string
  priority?: boolean
}) {
  const { loading } = useSettings()

  if (loading) {
    return (
      <div
        className={cn('animate-pulse bg-muted', className)}
        role="img"
        aria-label={`Loading ${alt}`}
      />
    )
  }

  if (!src) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-gradient-to-br from-primary/25 via-primary/10 to-transparent',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <GraduationCap
          className={cn('h-10 w-10 text-primary/70', iconClassName)}
          aria-hidden="true"
        />
      </div>
    )
  }

  return (
  <img
    src={src}
    alt={alt}
    loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : 'auto'}
    decoding="async"
    className={className}
  />
)
}


// ─── Data fetching helper ────────────────────────────────────────────────────

export interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: string | null
  status: number | null
  retry: () => void
}

/**
 * Minimal fetch-on-mount hook with error + retry support for marketing pages.
 * Consumers that change `key` over time should remount via React `key` prop so
 * the initial loading state applies cleanly (see course detail routing).
 */
export function useAsync<T>(fetcher: () => Promise<T>, key: string): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
    status: null,
    retry: () => {},
  })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    fetcher()
      .then((data) => {
        if (alive) setState({ data, loading: false, error: null, status: 200, retry: () => {} })
      })
      .catch((err: unknown) => {
        if (!alive) return
        const status = err instanceof ApiError ? err.status : null
        setState({
          data: null,
          loading: false,
          error: apiErrorMessage(err),
          status,
          retry: () => {},
        })
      })
    return () => {
      alive = false
    }
  }, [key, tick])

  const retry = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null, status: null }))
    setTick((t) => t + 1)
  }, [])

  return { ...state, retry }
}

export function apiErrorMessage(err: unknown): string {
  return err instanceof ApiError && err.message
    ? err.message
    : 'Something went wrong. Please try again.'
}

// ─── Error / empty states ────────────────────────────────────────────────────

export function LoadError({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="Sparkles"
      title="Something went wrong"
      description={message ?? 'We could not load this content right now.'}
      action={
        onRetry ? (
          <Button variant="outline" className="rounded-full" onClick={onRetry}>
            Try again
          </Button>
        ) : undefined
      }
    />
  )
}

// ─── Loading skeletons ───────────────────────────────────────────────────────

export function CourseGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border bg-card">
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="space-y-3 p-6">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ServiceGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-4 rounded-2xl border bg-card p-6">
          <Skeleton className="h-11 w-11 rounded-xl" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  )
}

export function TestimonialGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-4 rounded-2xl border bg-card p-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <div className="flex items-center gap-3 pt-2">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function RowsSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)} aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  )
}
