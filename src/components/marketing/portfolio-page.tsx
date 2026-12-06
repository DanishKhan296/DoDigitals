
'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  ExternalLink,
  Layers3,
  Sparkles,
} from 'lucide-react'
import { api } from '@/lib/client/api'
import type { PortfolioCategory, PortfolioProject } from '@/lib/types'

export function PortfolioPage() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [projects, setProjects] = useState<PortfolioProject[]>([])
  const [categories, setCategories] = useState<PortfolioCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadPortfolio() {
      try {
        setLoading(true)
        setError('')

        const [projectData, categoryData] = await Promise.all([
          api.portfolio.list(),
          api.portfolioCategories.list(),
        ])

        if (!cancelled) {
          setProjects(projectData.projects)
          setCategories(categoryData.categories)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load portfolio projects.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadPortfolio()

    return () => {
      cancelled = true
    }
  }, [])

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return projects

    return projects.filter(
      (project) => project.categoryId === activeCategory
    )
  }, [activeCategory, projects])

  const categoryName = (categoryId: string) =>
    categories.find((category) => category.id === categoryId)?.name ||
    'Uncategorized'

  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-5 py-24 text-center sm:px-8 md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm text-muted-foreground"
          >
            <Sparkles className="h-4 w-4 text-primary" />
            Our Creative Work
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl md:text-7xl"
          >
            Ideas transformed into{' '}
            <span className="text-primary">digital experiences.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mx-auto mt-6 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg"
          >
            Explore our creative work across website development, AI
            automation, branding, graphic design and digital marketing.
          </motion.p>
        </div>
      </section>

      {/* Portfolio */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary">
              <Layers3 className="h-4 w-4" />
              Selected Projects
            </div>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Explore Our Portfolio
            </h2>
            <p className="mt-3 text-muted-foreground">
              A selection of creative digital solutions.
            </p>
          </div>

          <span className="text-sm text-muted-foreground">
            {filteredProjects.length} Projects
          </span>
        </div>

        {/* Category Filters */}
        <div className="mb-10 flex gap-2 overflow-x-auto pb-3">
          <button
            onClick={() => setActiveCategory('All')}
            className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-medium transition-all duration-300 ${
              activeCategory === 'All'
                ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
            }`}
          >
            All
          </button>

          {categories
            .filter((category) => category.visible)
            .map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-medium transition-all duration-300 ${
                  activeCategory === category.id
                    ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                }`}
              >
                {category.name}
              </button>
            ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-20 text-center text-muted-foreground">
            Loading portfolio projects...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 py-12 text-center">
            <h3 className="text-lg font-semibold">Unable to load portfolio</h3>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          </div>
        )}

        {/* Project Cards */}
        {!loading && !error && (
          <>
            <motion.div
              layout
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {filteredProjects.map((project, index) => (
                <motion.article
                  layout
                  key={project.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className="group overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5"
                >
                  <div className="relative aspect-[16/11] overflow-hidden bg-muted">
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-70" />

                    <span className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-black/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                      {categoryName(project.categoryId)}
                    </span>

                    {project.projectUrl && (
                      <a
                        href={project.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${project.title}`}
                        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-transform duration-300 hover:scale-110"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-semibold tracking-tight">
                        {project.title}
                      </h3>
                      <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-primary" />
                    </div>

                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                      {project.description}
                    </p>
                  </div>
                </motion.article>
              ))}
            </motion.div>

            {filteredProjects.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border py-20 text-center">
                <Layers3 className="mx-auto h-10 w-10 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">
                  No projects found
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  There are no projects in this category yet.
                </p>
              </div>
            )}
          </>
        )}
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-14 text-center sm:px-12">
          <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-80 -translate-x-1/2 rounded-full bg-primary/10 blur-[90px]" />

          <div className="relative">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Have a project in mind?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Let's turn your idea into something extraordinary.
            </p>
            <a
              href="#/contact"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90"
            >
              Let's Talk
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </main>
  )
}
