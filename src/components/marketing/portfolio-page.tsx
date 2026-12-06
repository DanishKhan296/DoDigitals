
'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  ExternalLink,
  Layers3,
  Sparkles,
} from 'lucide-react'

const categories = [
  'All',
  'Website Development',
  'AI Automation',
  'Graphic Designing',
  'Logo & Branding',
  'Social Media Design',
  'Digital Marketing',
  'UI/UX Design',
]

const projects = [
  {
    id: 1,
    title: 'Modern Business Website',
    category: 'Website Development',
    description:
      'A modern, responsive website designed to create a strong digital presence for a business.',
    image:
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1000&q=85',
    link: '',
  },
  {
    id: 2,
    title: 'AI Customer Support',
    category: 'AI Automation',
    description:
      'An AI-powered customer support concept designed to improve response times and customer experience.',
    image:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1000&q=85',
    link: '',
  },
  {
    id: 3,
    title: 'Brand Identity Design',
    category: 'Logo & Branding',
    description:
      'A clean and professional branding concept with a consistent visual identity.',
    image:
      'https://images.unsplash.com/photo-1634942536790-253e6ccc2d97?w=1000&q=85',
    link: '',
  },
  {
    id: 4,
    title: 'Social Media Campaign',
    category: 'Social Media Design',
    description:
      'Creative social media visuals designed to build brand awareness and engagement.',
    image:
      'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1000&q=85',
    link: '',
  },
  {
    id: 5,
    title: 'Creative Dashboard UI',
    category: 'UI/UX Design',
    description:
      'A clean dashboard interface focused on usability, clarity and a smooth user experience.',
    image:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1000&q=85',
    link: '',
  },
  {
    id: 6,
    title: 'Digital Marketing Concept',
    category: 'Digital Marketing',
    description:
      'A digital marketing concept focused on online visibility and brand growth.',
    image:
      'https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07?w=1000&q=85',
    link: '',
  },
]

export function PortfolioPage() {
  const [activeCategory, setActiveCategory] = useState('All')

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return projects

    return projects.filter(
      (project) => project.category === activeCategory,
    )
  }, [activeCategory])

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
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-medium transition-all duration-300 ${
                activeCategory === category
                  ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Project Cards */}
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
                  {project.category}
                </span>

                {project.link && (
                  <a
                    href={project.link}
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
