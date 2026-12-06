
'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Wrench,
  Eye,
  EyeOff,
  MonitorPlay,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { api, type ToolInput } from '@/lib/client/api'
import type { Tool } from '@/lib/types'
import { AdminHeader, ConfirmDialog } from './bits'

const emptyForm: ToolInput = {
  title: '',
  slug: '',
  category: '',
  description: '',
  icon: 'Wrench',
  published: false,
  order: 0,
  html: '',
  css: '',
  javascript: '',
}

function createPreviewDocument(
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
    body { margin: 0; padding: 16px; font-family: Arial, sans-serif; }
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

export default function ToolsAdminPage() {
  const [tools, setTools] = useState<Tool[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ToolInput>(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Tool | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [activeEditor, setActiveEditor] = useState<
    'html' | 'css' | 'javascript'
  >('html')
  const [showPreview, setShowPreview] = useState(false)

  const loadTools = useCallback(async () => {
    setLoading(true)

    try {
      const result = await api.tools.list({ all: true })
      setTools(result.tools ?? [])
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to load tools.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadTools()
  }, [loadTools])

  const filteredTools = tools.filter((tool) => {
    const query = search.toLowerCase().trim()

    if (!query) return true

    return `${tool.title} ${tool.category} ${tool.description}`
      .toLowerCase()
      .includes(query)
  })

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...emptyForm })
    setActiveEditor('html')
    setShowPreview(false)
    setShowForm(true)
  }

  const openEdit = (tool: Tool) => {
    setEditingId(tool.id)
    setForm({
      title: tool.title,
      slug: tool.slug,
      category: tool.category,
      description: tool.description,
      icon: tool.icon,
      published: tool.published,
      order: tool.order,
      html: tool.html ?? '',
      css: tool.css ?? '',
      javascript: tool.javascript ?? '',
    })
    setActiveEditor('html')
    setShowPreview(false)
    setShowForm(true)
  }

  const updateField = <K extends keyof ToolInput>(
    key: K,
    value: ToolInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const saveTool = async (publishOverride?: boolean) => {
    if (!form.title?.trim()) {
      toast.error('Please enter a tool title.')
      return
    }

    if (!form.category?.trim()) {
      toast.error('Please enter a category.')
      return
    }

    if (!form.description?.trim()) {
      toast.error('Please enter a description.')
      return
    }

    const totalSize =
      (form.html ?? '').length +
      (form.css ?? '').length +
      (form.javascript ?? '').length

    if (totalSize > 450000) {
      toast.error('Total tool code is too large.')
      return
    }

    const payload: ToolInput = {
      ...form,
      published: publishOverride ?? form.published ?? false,
    }

    setSaving(true)

    try {
      if (editingId) {
        await api.tools.update(editingId, payload)
        toast.success(
          payload.published
            ? 'Tool updated and published.'
            : 'Tool saved as draft.',
        )
      } else {
        await api.tools.create(payload)
        toast.success(
          payload.published
            ? 'Tool created and published.'
            : 'Tool saved as draft.',
        )
      }

      setShowForm(false)
      setEditingId(null)
      setForm({ ...emptyForm })
      setShowPreview(false)
      await loadTools()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to save tool.',
      )
    } finally {
      setSaving(false)
    }
  }

  const deleteTool = async () => {
    if (!deleteTarget) return

    setDeleting(true)

    try {
      await api.tools.remove(deleteTarget.id)
      toast.success('Tool deleted successfully.')
      setDeleteTarget(null)
      await loadTools()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to delete tool.',
      )
    } finally {
      setDeleting(false)
    }
  }

  const togglePublished = async (tool: Tool) => {
    try {
      await api.tools.update(tool.id, {
        published: !tool.published,
      })

      toast.success(
        tool.published ? 'Tool unpublished.' : 'Tool published.',
      )

      await loadTools()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to update tool.',
      )
    }
  }

  const previewDocument = createPreviewDocument(
    form.html ?? '',
    form.css ?? '',
    form.javascript ?? '',
  )

  const editorConfig = {
    html: {
      title: 'HTML Code',
      description: 'Tool ka structure aur content yahan paste karo.',
      placeholder:
        '<div class="tool-container">\n  <h1>My Tool</h1>\n  <button id="run">Run Tool</button>\n</div>',
      value: form.html ?? '',
      field: 'html' as const,
    },
    css: {
      title: 'CSS Code',
      description: 'Tool ki styling aur design yahan paste karo.',
      placeholder:
        '.tool-container {\n  padding: 24px;\n  border-radius: 12px;\n}\n',
      value: form.css ?? '',
      field: 'css' as const,
    },
    javascript: {
      title: 'JavaScript Code',
      description: 'Tool ki functionality yahan paste karo.',
      placeholder:
        "document.getElementById('run')?.addEventListener('click', () => {\n  alert('Tool is working!')\n})",
      value: form.javascript ?? '',
      field: 'javascript' as const,
    },
  }

  const currentEditor = editorConfig[activeEditor]

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Tools Management"
        description="Create, edit, preview and manage your digital tools."
        icon="Wrench"
      >
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Add Tool
        </button>
      </AdminHeader>

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">All Digital Tools</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {tools.length} tool{tools.length === 1 ? '' : 's'} in your database
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tools..."
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary sm:w-64"
              />
            </div>

            <button
              onClick={() => void loadTools()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit Tool' : 'Create New Tool'}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Add your tool information and HTML, CSS and JavaScript code.
              </p>
            </div>

            <button
              onClick={() => {
                setShowForm(false)
                setShowPreview(false)
              }}
              className="rounded-lg border border-border p-2 hover:bg-muted"
              title="Close editor"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tool Title *</label>
              <input
                value={form.title ?? ''}
                onChange={(event) =>
                  updateField('title', event.target.value)
                }
                placeholder="Example: SEO Analyzer"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Slug</label>
              <input
                value={form.slug ?? ''}
                onChange={(event) =>
                  updateField('slug', event.target.value)
                }
                placeholder="seo-analyzer"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Category *</label>
              <input
                value={form.category ?? ''}
                onChange={(event) =>
                  updateField('category', event.target.value)
                }
                placeholder="Example: SEO"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Icon Name</label>
              <input
                value={form.icon ?? ''}
                onChange={(event) =>
                  updateField('icon', event.target.value)
                }
                placeholder="Wrench"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
              <p className="text-xs text-muted-foreground">
                Lucide icon name, for example Wrench or Search.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Display Order</label>
              <input
                type="number"
                value={form.order ?? 0}
                onChange={(event) =>
                  updateField('order', Number(event.target.value))
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border p-3">
              <input
                id="tool-published"
                type="checkbox"
                checked={form.published ?? false}
                onChange={(event) =>
                  updateField('published', event.target.checked)
                }
                className="h-4 w-4 accent-primary"
              />
              <label htmlFor="tool-published" className="text-sm font-medium">
                Publish this tool
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  Published tools appear on the public page.
                </span>
              </label>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium">Description *</label>
              <textarea
                value={form.description ?? ''}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                rows={3}
                placeholder="Describe what this tool does..."
                className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-5">
            <div>
              <h3 className="font-semibold">Tool Source Code</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your tool's HTML, CSS and JavaScript code below.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['html', 'css', 'javascript'] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  onClick={() => setActiveEditor(language)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    activeEditor === language
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border hover:bg-muted'
                  }`}
                >
                  {language === 'html'
                    ? 'HTML'
                    : language === 'css'
                      ? 'CSS'
                      : 'JavaScript'}
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-xl border border-border">
              <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold">
                    {currentEditor.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {currentEditor.description}
                  </p>
                </div>
                <span className="rounded-md bg-background px-2 py-1 text-xs text-muted-foreground">
                  {currentEditor.value.length.toLocaleString()} characters
                </span>
              </div>

              <textarea
                value={currentEditor.value}
                onChange={(event) =>
                  updateField(currentEditor.field, event.target.value)
                }
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                rows={16}
                placeholder={currentEditor.placeholder}
                className="min-h-[320px] w-full resize-y bg-background p-4 font-mono text-sm leading-6 outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Live preview runs in a separate sandboxed frame.
              </p>

              <button
                type="button"
                onClick={() => setShowPreview((current) => !current)}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-muted"
              >
                <MonitorPlay className="h-4 w-4" />
                {showPreview ? 'Hide Preview' : 'Live Preview'}
              </button>
            </div>

            {showPreview && (
              <div className="overflow-hidden rounded-xl border border-border">
                <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
                  <span className="text-sm font-semibold">
                    Browser Tool Preview
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Sandboxed preview
                  </span>
                </div>

                <iframe
                  title="Tool code preview"
                  srcDoc={previewDocument}
                  sandbox="allow-scripts"
                  referrerPolicy="no-referrer"
                  className="h-[520px] w-full bg-white"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
            <button
              onClick={() => {
                setShowForm(false)
                setShowPreview(false)
              }}
              disabled={saving}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={() => void saveTool(false)}
              disabled={saving}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50"
            >
              Save Draft
            </button>

            <button
              onClick={() => void saveTool(true)}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? 'Update & Publish' : 'Publish Tool'}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading tools...
          </div>
        ) : filteredTools.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Wrench className="mb-3 h-10 w-10 text-muted-foreground" />
            <h3 className="font-semibold">No tools found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {search
                ? 'Try another search term.'
                : 'Create your first digital tool to get started.'}
            </p>
            {!search && (
              <button
                onClick={openCreate}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                <Plus className="h-4 w-4" />
                Add First Tool
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredTools.map((tool) => (
              <div
                key={tool.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Wrench className="h-5 w-5" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{tool.title}</h3>
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                        {tool.category}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          tool.published
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-amber-500/10 text-amber-600'
                        }`}
                      >
                        {tool.published ? 'Published' : 'Draft'}
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {tool.description}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Slug: {tool.slug} · Order: {tool.order}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => void togglePublished(tool)}
                    title={tool.published ? 'Unpublish' : 'Publish'}
                    className="rounded-lg border border-border p-2.5 transition hover:bg-muted"
                  >
                    {tool.published ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    onClick={() => openEdit(tool)}
                    title="Edit tool"
                    className="rounded-lg border border-border p-2.5 transition hover:bg-muted"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => setDeleteTarget(tool)}
                    title="Delete tool"
                    className="rounded-lg border border-border p-2.5 text-destructive transition hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null)
        }}
        title={`Delete "${deleteTarget?.title ?? ''}"?`}
        description="This action cannot be undone."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={deleteTool}
      />
    </div>
  )
}
