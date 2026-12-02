'use client'

import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/shared/ui-bits'
import { api } from '@/lib/client/api'
import { useSettings } from '@/lib/client/settings'
import { SoftwareCard } from './software-card'
import { CourseGridSkeleton, LoadError, PageHero, Reveal, useAsync } from './shared'
import { cn } from '@/lib/utils'

type TypeFilter = 'all' | 'free' | 'paid'

export function SoftwareStorePage() {
  const { settings } = useSettings()
  const [queryInput, setQueryInput] = useState('')
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')

  // Debounce search input before refetching.
  useEffect(() => {
    const t = setTimeout(() => setQuery(queryInput.trim()), 350)
    return () => clearTimeout(t)
  }, [queryInput])

  const store = useAsync(
    () =>
      api.software.list({
        q: query || undefined,
        category: activeCategory !== 'all' ? activeCategory : undefined,
        type: typeFilter !== 'all' ? typeFilter : undefined,
      }),
    `software-page:${query}:${activeCategory}:${typeFilter}`
  )

  const all = store.data?.software ?? []
  const categories = store.data?.categories ?? []

  const typeTabs: { value: TypeFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'free', label: 'Free' },
    { value: 'paid', label: 'Premium' },
  ]

  const hasFilters = Boolean(query) || activeCategory !== 'all' || typeFilter !== 'all'

  return (
    <>
      {settings.softwarePage.visible ? (
        <PageHero
          eyebrow={settings.softwarePage.eyebrow}
          title={settings.softwarePage.title}
          subtitle={settings.softwarePage.subtitle}
        />
      ) : null}

      <section className="section-y bg-background">
        <div className="container-x">
          {/* Search */}
          <Reveal>
            <div className="relative mx-auto max-w-xl">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search software, tools and kits..."
                className="h-12 rounded-full pl-11"
                aria-label="Search software"
              />
            </div>
          </Reveal>

          {/* Filters */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            {store.loading ? (
              <div className="flex flex-wrap gap-2" aria-hidden="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-11 w-28 animate-pulse rounded-full bg-muted" />
                ))}
              </div>
            ) : (
              <Reveal>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter software by category">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    aria-pressed={activeCategory === 'all'}
                    className={cn(
                      'inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-medium transition-all',
                      activeCategory === 'all'
                        ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20'
                        : 'bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    )}
                  >
                    All
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      aria-pressed={activeCategory === cat.id}
                      className={cn(
                        'inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-medium transition-all',
                        activeCategory === cat.id
                          ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20'
                          : 'bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
                      )}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </Reveal>
            )}

            {/* Type tabs */}
            <div className="flex rounded-full border bg-muted/50 p-1" role="group" aria-label="Filter by price">
              {typeTabs.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTypeFilter(t.value)}
                  aria-pressed={typeFilter === t.value}
                  className={cn(
                    'min-h-9 rounded-full px-4 text-sm font-medium transition-all',
                    typeFilter === t.value
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Results count */}
          {!store.loading && !store.error ? (
            <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
              Showing {all.length} {all.length === 1 ? 'product' : 'products'}
            </p>
          ) : null}

          {/* Grid */}
          <div className="mt-6">
            {store.loading ? (
              <CourseGridSkeleton count={6} />
            ) : store.error ? (
              <LoadError message={store.error} onRetry={store.retry} />
            ) : all.length === 0 ? (
              <EmptyState
                icon="Package"
                title="No software found"
                description={
                  hasFilters
                    ? 'No products match your search or filters. Try clearing them.'
                    : 'The software store is being stocked right now. Please check back soon.'
                }
                action={
                  hasFilters ? (
                    <Button
                      variant="outline"
                      className="rounded-full"
                      onClick={() => {
                        setQueryInput('')
                        setActiveCategory('all')
                        setTypeFilter('all')
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {all.map((software, i) => (
                  <SoftwareCard key={software.id} software={software} delay={i * 0.05} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
