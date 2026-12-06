
'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Search,
  Link2,
  QrCode,
  SearchCheck,
  Image,
  Instagram,
  Hash,
  Globe,
  Sparkles,
  Wrench,
  Clock,
  Loader2,
  X,
  Play,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Tool } from '@/lib/types'

const iconMap: Record<string, LucideIcon> = {
  Link2,
  QrCode,
  SearchCheck,
  Image,
  Instagram,
  Hash,
  Globe,
  Sparkles,
  Wrench,
  Search,
  Clock,
}

const getToolIcon = (iconName: string): LucideIcon => {
  return iconMap[iconName] ?? Wrench
}

function createToolDocument(
  html: string,
  css: string,
  javascript: string,
) {
  const safeCss = css.replace(/<\/style/gi, '<\\/style')
  const safeJs = javascript.replace(/<\/script/gi, '<\\/script')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none';">
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      font-family: Arial, sans-serif;
      color: #171717;
      background: #ffffff;
    }
    ${safeCss}
  </style>
</head>
<body>
  ${html}
  <script>
    ${safeJs}
  <\/script>
</body>
</html>`
}

function hasBrowserCode(tool: Tool) {
  return Boolean(
    tool.html?.trim() ||
    tool.css?.trim() ||
    tool.javascript?.trim(),
  )
}

function getToolStatus(tool: Tool) {
  return hasBrowserCode(tool) ? 'ready' : 'empty'
}

export function ToolsPage() {
  const [tools, setTools] = useState<Tool[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('All Tools')
  const [search, setSearch] = useState('')
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null)

  useEffect(() => {
    let active = true

    const loadTools = async () => {
      setLoading(true)

      try {
        const result = await api.tools.list()

        if (active) {
          setTools(result.tools ?? [])
        }
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof Error
              ? error.message
              : 'Unable to load digital tools.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadTools()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selectedTool) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedTool(null)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }
  }, [selectedTool])

  const categories = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(
        tools
          .map((tool) => tool.category.trim())
          .filter(Boolean),
      ),
    )

    return ['All Tools', ...uniqueCategories]
  }, [tools])

  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      const matchesCategory =
        activeCategory === 'All Tools' ||
        tool.category === activeCategory

      const query = search.toLowerCase().trim()

      const matchesSearch =
        !query ||
        `${tool.title} ${tool.description} ${tool.category}`
          .toLowerCase()
          .includes(query)

      return matchesCategory && matchesSearch
    })
  }, [tools, activeCategory, search])

  const selectedCanRun = selectedTool
    ? hasBrowserCode(selectedTool)
    : false

  const selectedDocument =
    selectedTool && selectedCanRun
      ? createToolDocument(
          selectedTool.html ?? '',
          selectedTool.css ?? '',
          selectedTool.javascript ?? '',
        )
      : ''

  const openTool = (tool: Tool) => {
    const status = getToolStatus(tool)

    if (status === 'empty') {
      toast.info('This tool does not have executable code yet.')
      return
    }

    setSelectedTool(tool)
  }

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
            Free Digital Tools
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl md:text-7xl"
          >
            Powerful tools for{' '}
            <span className="text-primary">digital growth.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mx-auto mt-6 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg"
          >
            Explore free digital marketing, SEO, social media and automation
            tools designed to make your everyday work easier.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mx-auto mt-9 flex max-w-xl items-center gap-3 rounded-full border border-border bg-card px-5 py-3.5 shadow-lg shadow-primary/5"
          >
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tools..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </motion.div>
        </div>
      </section>

      {/* Tools */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary">
              <Wrench className="h-4 w-4" />
              Explore Our Tools
            </div>

            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Tools for Every Task
            </h2>

            <p className="mt-3 text-muted-foreground">
              Useful tools to simplify your digital workflow.
            </p>
          </div>

          <span className="text-sm text-muted-foreground">
            {filteredTools.length} Tools
          </span>
        </div>

        {/* Categories */}
        {!loading && categories.length > 1 && (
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
        )}

        {/* Loading */}
        {loading && (
          <div className="flex min-h-52 items-center justify-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Loading digital tools...
          </div>
        )}

        {/* Tool Cards */}
        {!loading && filteredTools.length > 0 && (
          <motion.div
            layout
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredTools.map((tool, index) => {
              const ToolIcon = getToolIcon(tool.icon)
              const status = getToolStatus(tool)
              const isReady = status === 'ready'

              return (
                <motion.article
                  layout
                  key={tool.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className="group rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5"
                >
                  <div className="mb-6 flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                      <ToolIcon className="h-6 w-6" />
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                        isReady
                          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
                          : 'border-border bg-muted/50 text-muted-foreground'
                      }`}
                    >
                      {isReady ? (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          Ready to Use
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" />
                          Coming Soon
                        </>
                      )}
                    </span>
                  </div>

                  <span className="text-xs font-medium text-primary">
                    {tool.category}
                  </span>

                  <div className="mt-2 flex items-start justify-between gap-3">
                    <h3 className="text-xl font-semibold tracking-tight">
                      {tool.title}
                    </h3>

                    <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-primary" />
                  </div>

                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {tool.description}
                  </p>

                  <div className="mt-5 flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
                    <Wrench className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />

                    <span className="text-xs font-medium text-muted-foreground">
                      HTML / CSS / JavaScript
                    </span>
                  </div>

                  <div className="mt-6 border-t border-border pt-4">
                    <button
                      onClick={() => openTool(tool)}
                      disabled={!isReady}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
                    >
                      {isReady ? 'Open Tool' : 'Coming Soon'}

                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </motion.article>
              )
            })}
          </motion.div>
        )}

        {/* Empty State */}
        {!loading && filteredTools.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border py-20 text-center">
            <Search className="mx-auto h-10 w-10 text-muted-foreground" />

            <h3 className="mt-4 text-lg font-semibold">
              {tools.length === 0 ? 'No tools available yet' : 'No tools found'}
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              {tools.length === 0
                ? 'New digital tools will appear here soon.'
                : 'Try another search or category.'}
            </p>
          </div>
        )}
      </section>

      {/* Browser Tool Runner */}
      {selectedTool && selectedCanRun && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-2 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedTool(null)
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tool-runner-title"
            className="flex h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Wrench className="h-5 w-5" />
                </div>

                <div className="min-w-0">
                  <h2
                    id="tool-runner-title"
                    className="truncate font-semibold"
                  >
                    {selectedTool.title}
                  </h2>

                  <p className="text-xs text-muted-foreground">
                    {selectedTool.category} · Do Digitals Tool
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedTool(null)}
                className="shrink-0 rounded-lg border border-border p-2 transition hover:bg-muted"
                title="Close tool"
                aria-label="Close tool"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 bg-white">
              <iframe
                key={selectedTool.id}
                title={selectedTool.title}
                srcDoc={selectedDocument}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                className="h-full w-full border-0 bg-white"
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-6">
              <span className="text-xs text-muted-foreground">
                Powered by Do Digitals
              </span>

              <button
                onClick={() => setSelectedTool(null)}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted"
              >
                Close Tool
              </button>
            </div>
          </section>
        </div>
      )}

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-14 text-center sm:px-12">
          <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-80 -translate-x-1/2 rounded-full bg-primary/10 blur-[90px]" />

          <div className="relative">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Have an idea for a tool?
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              We are building useful free tools to make digital work easier.
              More tools are coming soon.
            </p>

            <a
              href="#/contact"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90"
            >
              Contact Us
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </main>
  )
}
