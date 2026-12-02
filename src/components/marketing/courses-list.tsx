'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/ui-bits'
import { api } from '@/lib/client/api'
import { useSettings } from '@/lib/client/settings'
import { CourseCard } from './course-card'
import { CourseGridSkeleton, LoadError, PageHero, Reveal, useAsync } from './shared'
import { cn } from '@/lib/utils'

export function CoursesPage() {
  const { settings } = useSettings()
  const courses = useAsync(() => api.courses.list(), 'courses-page')
  const categories = useAsync(() => api.categories.list(), 'courses-page:categories')
  const [activeCategory, setActiveCategory] = useState<string>('all')

  const all = courses.data?.courses ?? []
  const categoryList = categories.data?.categories ?? []

  const filtered = useMemo(
    () => (activeCategory === 'all' ? all : all.filter((c) => c.categoryId === activeCategory)),
    [all, activeCategory]
  )

  return (
    <>
      {settings.coursesPage.visible ? (
        <PageHero
          eyebrow={settings.coursesPage.eyebrow}
          title={settings.coursesPage.title}
          subtitle={settings.coursesPage.subtitle}
        />
      ) : null}

      <section className="section-y bg-background">
        <div className="container-x">
          {/* Category filter chips */}
          {categories.loading ? (
            <div className="flex flex-wrap gap-2" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-11 w-28 animate-pulse rounded-full bg-muted" />
              ))}
            </div>
          ) : (
            <Reveal>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter courses by category">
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
              {categoryList.map((cat) => (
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

          {/* Results count */}
          {!courses.loading && !courses.error ? (
            <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
              Showing {filtered.length} of {all.length} {all.length === 1 ? 'course' : 'courses'}
            </p>
          ) : null}

          {/* Grid */}
          <div className="mt-6">
            {courses.loading ? (
              <CourseGridSkeleton count={6} />
            ) : courses.error ? (
              <LoadError message={courses.error} onRetry={courses.retry} />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon="Search"
                title="No courses found"
                description={
                  activeCategory === 'all'
                    ? 'No courses have been published yet. Please check back soon.'
                    : 'This category has no courses right now. Try another category or clear the filter.'
                }
                action={
                  activeCategory !== 'all' ? (
                    <Button variant="outline" className="rounded-full" onClick={() => setActiveCategory('all')}>
                      Clear filter
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((course, i) => (
                  <CourseCard key={course.id} course={course} delay={i * 0.05} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
