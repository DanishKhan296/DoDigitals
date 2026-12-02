'use client'

// Admin — Software Store manager: full CRUD, publish/unpublish, prices,
// categories, images/icons, installer files, installation guides.

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FileText,
  FolderPlus,
  Loader2,
  Package,
  PackagePlus,
  Pencil,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { MediaPicker } from '@/components/shared/media-picker'
import { EmptyState, formatPrice } from '@/components/shared/ui-bits'
import { Icon } from '@/components/shared/icon'
import { api, ApiError } from '@/lib/client/api'
import type { Category, Software, SoftwareWithCategory } from '@/lib/types'
import { AdminHeader, ConfirmDialog, Field, SwitchField, TextListEditor, toastError } from './bits'

interface EditorState {
  id?: string
  name: string
  slug: string
  categoryId: string
  type: 'free' | 'paid'
  price: number
  comparePrice: number | ''
  currency: string
  icon: string
  image: string
  shortDescription: string
  description: string
  features: string[]
  requirements: string[]
  version: string
  fileUrl: string
  fileName: string
  guideUrl: string
  guideName: string
  published: boolean
  featured: boolean
  order: number
}

function emptyEditor(): EditorState {
  return {
    name: '',
    slug: '',
    categoryId: '',
    type: 'free',
    price: 0,
    comparePrice: '',
    currency: 'USD',
    icon: 'Package',
    image: '',
    shortDescription: '',
    description: '',
    features: [],
    requirements: [],
    version: '',
    fileUrl: '',
    fileName: '',
    guideUrl: '',
    guideName: '',
    published: false,
    featured: false,
    order: 0,
  }
}

function editorFromSoftware(sw: Software): EditorState {
  return {
    id: sw.id,
    name: sw.name,
    slug: sw.slug,
    categoryId: sw.categoryId ?? '',
    type: sw.type,
    price: sw.price ?? 0,
    comparePrice: sw.comparePrice ?? '',
    currency: sw.currency || 'USD',
    icon: sw.icon ?? 'Package',
    image: sw.image ?? '',
    shortDescription: sw.shortDescription,
    description: sw.description ?? '',
    features: sw.features ?? [],
    requirements: sw.requirements ?? [],
    version: sw.version ?? '',
    fileUrl: sw.fileUrl ?? '',
    fileName: sw.fileName ?? '',
    guideUrl: sw.guideUrl ?? '',
    guideName: sw.guideName ?? '',
    published: sw.published,
    featured: sw.featured,
    order: sw.order ?? 0,
  }
}

export default function AdminSoftwarePage() {
  const [items, setItems] = useState<SoftwareWithCategory[] | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'free' | 'paid'>('all')

  // Category manager state
  const [catsOpen, setCatsOpen] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatOrder, setNewCatOrder] = useState(0)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [editingCatName, setEditingCatName] = useState('')
  const [catBusy, setCatBusy] = useState(false)

  const [editorOpen, setEditorOpen] = useState(false)
  const [editor, setEditor] = useState<EditorState>(emptyEditor())
  const [saving, setSaving] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [uploadingGuide, setUploadingGuide] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Software | null>(null)
  const [deleting, setDeleting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const guideInputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const res = await api.software.list({ all: true })
      setItems(res.software)
      setCategories(res.categories)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load software')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, tick])

  const reload = () => setTick((t) => t + 1)

  const openCreate = () => {
    setEditor(emptyEditor())
    setEditorOpen(true)
  }

  const openEdit = (sw: Software) => {
    setEditor(editorFromSoftware(sw))
    setEditorOpen(true)
  }

  const save = async () => {
    if (!editor.name.trim()) {
      toast.error('Name is required.')
      return
    }
    if (!editor.shortDescription.trim()) {
      toast.error('Short description is required.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: editor.name.trim(),
        slug: editor.slug.trim() || undefined,
        categoryId: editor.categoryId || undefined,
        type: editor.type,
        price: editor.type === 'free' ? 0 : Number(editor.price) || 0,
        comparePrice:
          editor.comparePrice === '' || Number(editor.comparePrice) <= 0 ? undefined : Number(editor.comparePrice),
        currency: editor.currency || 'USD',
        icon: editor.icon,
        image: editor.image || undefined,
        shortDescription: editor.shortDescription.trim(),
        description: editor.description,
        features: editor.features.map((f) => f.trim()).filter(Boolean),
        requirements: editor.requirements.map((f) => f.trim()).filter(Boolean),
        version: editor.version.trim() || undefined,
        fileUrl: editor.fileUrl.trim() || undefined,
        fileName: editor.fileName.trim() || undefined,
        guideUrl: editor.guideUrl.trim() || undefined,
        guideName: editor.guideName.trim() || undefined,
        published: editor.published,
        featured: editor.featured,
        order: editor.order,
      }
      if (editor.id) {
        await api.software.update(editor.id, payload)
        toast.success('Software updated')
      } else {
        await api.software.create(payload)
        toast.success('Software created')
      }
      setEditorOpen(false)
      reload()
    } catch (err) {
      toastError(err, 'Could not save software')
    } finally {
      setSaving(false)
    }
  }

  const togglePublished = async (sw: Software, published: boolean) => {
    try {
      await api.software.update(sw.id, { published })
      setItems((prev) => (prev ?? []).map((s) => (s.id === sw.id ? { ...s, published } : s)))
      toast.success(published ? `${sw.name} published` : `${sw.name} unpublished`)
    } catch (err) {
      toastError(err, 'Could not update visibility')
    }
  }

  const toggleFeatured = async (sw: Software, featured: boolean) => {
    try {
      await api.software.update(sw.id, { featured })
      setItems((prev) => (prev ?? []).map((s) => (s.id === sw.id ? { ...s, featured } : s)))
    } catch (err) {
      toastError(err, 'Could not update featured flag')
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.software.remove(deleteTarget.id)
      toast.success(`${deleteTarget.name} deleted`)
      setDeleteTarget(null)
      reload()
    } catch (err) {
      toastError(err, 'Delete failed')
    } finally {
      setDeleting(false)
    }
  }

  // Upload installer/guide to the private software-files bucket.
  const uploadPrivate = async (file: File, kind: 'file' | 'guide') => {
    const setUploading = kind === 'file' ? setUploadingFile : setUploadingGuide
    setUploading(true)
    try {
      const { media } = await api.media.upload(file, kind === 'file' ? 'software' : 'guides', 'software-files')
      setEditor((prev) => ({
        ...prev,
        ...(kind === 'file'
          ? { fileUrl: media.path, fileName: media.name }
          : { guideUrl: media.path, guideName: media.name }),
      }))
      toast.success(`${kind === 'file' ? 'Installer' : 'Guide'} uploaded`)
    } catch (err) {
      toastError(err, 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  // ── Category management (kind: 'software') ──
  const addCategory = async () => {
    const name = newCatName.trim()
    if (!name) {
      toast.error('Category name is required.')
      return
    }
    setCatBusy(true)
    try {
      const { category } = await api.categories.create({ name, order: newCatOrder, kind: 'software' })
      setCategories((prev) => [...prev, category])
      setNewCatName('')
      setNewCatOrder((o) => o + 1)
      toast.success(`Category "${category.name}" created`)
    } catch (err) {
      toastError(err, 'Could not create category')
    } finally {
      setCatBusy(false)
    }
  }

  const renameCategory = async () => {
    if (!editingCat) return
    const name = editingCatName.trim()
    if (!name) {
      toast.error('Category name is required.')
      return
    }
    setCatBusy(true)
    try {
      const { category } = await api.categories.update(editingCat.id, { name })
      setCategories((prev) => prev.map((c) => (c.id === category.id ? { ...c, name: category.name } : c)))
      setEditingCat(null)
      toast.success('Category renamed')
    } catch (err) {
      toastError(err, 'Could not rename category')
    } finally {
      setCatBusy(false)
    }
  }

  const deleteCategory = async (cat: Category) => {
    const inUse = (items ?? []).some((s) => s.categoryId === cat.id)
    if (inUse) {
      toast.error('This category is assigned to software — reassign those products first.')
      return
    }
    setCatBusy(true)
    try {
      await api.categories.remove(cat.id)
      setCategories((prev) => prev.filter((c) => c.id !== cat.id))
      toast.success('Category deleted')
    } catch (err) {
      toastError(err, 'Could not delete category')
    } finally {
      setCatBusy(false)
    }
  }

  const filtered = (items ?? []).filter((s) => {
    const matchesQuery =
      !query.trim() ||
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.shortDescription.toLowerCase().includes(query.toLowerCase())
    const matchesType = typeFilter === 'all' || s.type === typeFilter
    return matchesQuery && matchesType
  })

  return (
    <div>
      <AdminHeader
        title="Software Store"
        description="Add, edit, publish and manage every product in your software store — prices, categories, files, guides and visibility."
        icon="Package"
      >
        <Button variant="outline" className="rounded-full" onClick={() => setCatsOpen(true)}>
          <FolderPlus className="mr-1.5 h-4 w-4" />
          Categories
        </Button>
        <Button className="rounded-full" onClick={openCreate}>
          <PackagePlus className="mr-1.5 h-4 w-4" />
          Add software
        </Button>
      </AdminHeader>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search software..."
          className="h-10 max-w-64 rounded-full"
          aria-label="Search software"
        />
        <div className="flex rounded-full border bg-muted/50 p-1" role="group" aria-label="Filter by type">
          {(['all', 'free', 'paid'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              aria-pressed={typeFilter === t}
              className={
                'min-h-8 rounded-full px-3.5 text-sm font-medium transition-all ' +
                (typeFilter === t ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')
              }
            >
              {t === 'all' ? 'All' : t === 'free' ? 'Free' : 'Paid'}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} items</span>
      </div>

      {items === null && !error ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon="Package"
          title="Could not load software"
          description={error}
          action={
            <Button className="rounded-full" onClick={reload}>
              Try again
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="Package"
          title={items && items.length > 0 ? 'No matches' : 'No software yet'}
          description={
            items && items.length > 0
              ? 'Try clearing the search or filters.'
              : 'Create your first software product — it will appear in the store once published.'
          }
          action={
            <Button className="rounded-full" onClick={openCreate}>
              <PackagePlus className="mr-1.5 h-4 w-4" /> Add software
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((sw) => (
            <Card key={sw.id} className="h-full">
              <CardContent className="flex h-full flex-col gap-3 p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon name={sw.icon ?? 'Package'} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-base font-semibold">{sw.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {sw.category?.name ?? 'Uncategorized'}
                      {sw.version ? ` · v${sw.version}` : ''}
                      {` · ${sw.downloads ?? 0} downloads`}
                    </p>
                  </div>
                  {sw.type === 'free' ? (
                    <Badge className="border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      Free
                    </Badge>
                  ) : (
                    <Badge>{formatPrice(sw.price, sw.currency)}</Badge>
                  )}
                </div>

                <p className="line-clamp-2 text-sm text-muted-foreground">{sw.shortDescription}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Switch
                      checked={sw.published}
                      onCheckedChange={(v) => void togglePublished(sw, v)}
                      aria-label={`Toggle published for ${sw.name}`}
                    />
                    {sw.published ? 'Published' : 'Draft'}
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Switch
                      checked={sw.featured}
                      onCheckedChange={(v) => void toggleFeatured(sw, v)}
                      aria-label={`Toggle featured for ${sw.name}`}
                    />
                    Featured
                  </label>
                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={() => openEdit(sw)}
                      aria-label={`Edit ${sw.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-red-600"
                      onClick={() => setDeleteTarget(sw)}
                      aria-label={`Delete ${sw.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {sw.fileUrl ? (
                    <span className="inline-flex items-center gap-1">
                      <UploadCloud className="h-3.5 w-3.5" /> Installer attached
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400">No installer attached</span>
                  )}
                  {sw.guideUrl ? (
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" /> Guide attached
                    </span>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Editor dialog */}
      <Dialog open={editorOpen} onOpenChange={(open) => !saving && setEditorOpen(open)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{editor.id ? 'Edit software' : 'New software'}</DialogTitle>
            <DialogDescription>
              Everything below is editable at any time — changes appear on the website immediately after saving.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <Input
                  value={editor.name}
                  onChange={(e) => setEditor({ ...editor, name: e.target.value })}
                  placeholder="e.g. Brand Starter Kit"
                  maxLength={120}
                />
              </Field>
              <Field label="Slug" hint="Leave empty to auto-generate from the name.">
                <Input
                  value={editor.slug}
                  onChange={(e) => setEditor({ ...editor, slug: e.target.value })}
                  placeholder="brand-starter-kit"
                  maxLength={120}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category">
                <Select
                  value={editor.categoryId || 'none'}
                  onValueChange={(v) => setEditor({ ...editor, categoryId: v === 'none' ? '' : v })}
                >
                  <SelectTrigger className="w-full" aria-label="Category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Uncategorized</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Version">
                <Input
                  value={editor.version}
                  onChange={(e) => setEditor({ ...editor, version: e.target.value })}
                  placeholder="e.g. 1.0"
                  maxLength={40}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type">
                <Select
                  value={editor.type}
                  onValueChange={(v) => setEditor({ ...editor, type: v as 'free' | 'paid' })}
                >
                  <SelectTrigger className="w-full" aria-label="Type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free — instant download</SelectItem>
                    <SelectItem value="paid">Paid — purchase request + approval</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Display order" hint="Lower numbers appear first.">
                <Input
                  type="number"
                  min={0}
                  value={editor.order}
                  onChange={(e) => setEditor({ ...editor, order: Math.max(0, Number(e.target.value) || 0) })}
                />
              </Field>
            </div>

            {editor.type === 'paid' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={`Price (${editor.currency})`}>
                  <Input
                    type="number"
                    min={0}
                    value={editor.price}
                    onChange={(e) => setEditor({ ...editor, price: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </Field>
                <Field label="Compare-at price" hint="Optional — shown struck through.">
                  <Input
                    type="number"
                    min={0}
                    value={editor.comparePrice}
                    onChange={(e) =>
                      setEditor({ ...editor, comparePrice: e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0) })
                    }
                  />
                </Field>
              </div>
            ) : null}

            <Field label="Short description" hint="Shown on cards and search results (max 300 chars).">
              <Textarea
                value={editor.shortDescription}
                onChange={(e) => setEditor({ ...editor, shortDescription: e.target.value })}
                rows={2}
                maxLength={300}
              />
            </Field>

            <Field label="Full description" hint="Markdown supported (## headings, **bold**, lists).">
              <Textarea
                value={editor.description}
                onChange={(e) => setEditor({ ...editor, description: e.target.value })}
                rows={5}
              />
            </Field>

            <Field label="Features (what is included)">
              <TextListEditor
                items={editor.features}
                onChange={(features) => setEditor({ ...editor, features })}
                placeholder="e.g. 12 editable templates"
                addLabel="Add feature"
              />
            </Field>

            <Field label="Requirements">
              <TextListEditor
                items={editor.requirements}
                onChange={(requirements) => setEditor({ ...editor, requirements })}
                placeholder="e.g. Google Sheets or Excel"
                addLabel="Add requirement"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Icon" hint="Used on cards when no image is set.">
                <Select value={editor.icon} onValueChange={(v) => setEditor({ ...editor, icon: v })}>
                  <SelectTrigger className="w-full" aria-label="Icon">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {ICON_OPTIONS.map((name) => (
                      <SelectItem key={name} value={name}>
                        <span className="flex items-center gap-2">
                          <Icon name={name} className="h-4 w-4" />
                          {name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Cover image" hint="Shown on the product card and detail page.">
                <MediaPicker
                  value={editor.image}
                  onChange={(url) => setEditor({ ...editor, image: url })}
                  label="Choose image"
                  folder="software"
                />
              </Field>
            </div>

            {/* Downloads */}
            <div className="rounded-2xl border p-4">
              <p className="text-sm font-semibold">Downloads</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Upload files to Supabase Storage (private bucket, served through secure signed links) or paste
                an external download URL.
              </p>

              <div className="mt-4 grid gap-4">
                <Field label="Installer / archive file">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) void uploadPrivate(f, 'file')
                        e.target.value = ''
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingFile}
                    >
                      {uploadingFile ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-1 h-4 w-4" />}
                      Upload file
                    </Button>
                    <Input
                      value={editor.fileUrl}
                      onChange={(e) => setEditor({ ...editor, fileUrl: e.target.value })}
                      placeholder="or external URL (https://...)"
                      className="h-9 max-w-72"
                    />
                  </div>
                  {editor.fileName ? (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Attached: {editor.fileName}
                    </p>
                  ) : null}
                </Field>

                <Field label="Installation guide" hint="PDF or document shown on the product page.">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={guideInputRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) void uploadPrivate(f, 'guide')
                        e.target.value = ''
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => guideInputRef.current?.click()}
                      disabled={uploadingGuide}
                    >
                      {uploadingGuide ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-1 h-4 w-4" />}
                      Upload guide
                    </Button>
                    <Input
                      value={editor.guideUrl}
                      onChange={(e) => setEditor({ ...editor, guideUrl: e.target.value })}
                      placeholder="or external URL (https://...)"
                      className="h-9 max-w-72"
                    />
                  </div>
                  {editor.guideName ? (
                    <p className="mt-1.5 text-xs text-muted-foreground">Attached: {editor.guideName}</p>
                  ) : null}
                </Field>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <SwitchField
                label="Published"
                description="Visible in the public store."
                checked={editor.published}
                onChange={(published) => setEditor({ ...editor, published })}
              />
              <SwitchField
                label="Featured"
                description="Shown first on the homepage."
                checked={editor.featured}
                onChange={(featured) => setEditor({ ...editor, featured })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" className="rounded-full" onClick={() => setEditorOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={() => void save()} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save software'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        description="This permanently removes the product and its purchase requests. This cannot be undone."
        loading={deleting}
        onConfirm={remove}
      />

      {/* Categories manager */}
      <Dialog open={catsOpen} onOpenChange={setCatsOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">Software categories</DialogTitle>
            <DialogDescription>
              Categories organize the store — create, rename or remove them at any time.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {categories.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                No categories yet — add your first one below.
              </p>
            ) : (
              categories
                .slice()
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                .map((cat) => (
                  <div key={cat.id} className="flex items-center gap-2 rounded-xl border p-2.5">
                    {editingCat?.id === cat.id ? (
                      <>
                        <Input
                          value={editingCatName}
                          onChange={(e) => setEditingCatName(e.target.value)}
                          className="h-9 flex-1"
                          aria-label="Category name"
                        />
                        <Button size="sm" className="h-9 rounded-full" onClick={() => void renameCategory()} disabled={catBusy}>
                          Save
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 rounded-full"
                          onClick={() => setEditingCat(null)}
                          aria-label="Cancel rename"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{cat.name}</span>
                          <span className="text-[11px] text-muted-foreground">/{cat.slug}</span>
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full"
                          onClick={() => {
                            setEditingCat(cat)
                            setEditingCatName(cat.name)
                          }}
                          aria-label={`Rename ${cat.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full text-muted-foreground hover:text-red-600"
                          onClick={() => void deleteCategory(cat)}
                          disabled={catBusy}
                          aria-label={`Delete ${cat.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                ))
            )}
          </div>

          <div className="space-y-2 border-t pt-4">
            <Label htmlFor="new-category-name">New category</Label>
            <div className="flex gap-2">
              <Input
                id="new-category-name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Productivity Tools"
                className="h-10 flex-1"
                maxLength={60}
              />
              <Button className="h-10 rounded-full" onClick={() => void addCategory()} disabled={catBusy}>
                {catBusy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <FolderPlus className="mr-1 h-4 w-4" />}
                Add
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const ICON_OPTIONS = [
  'Package',
  'Palette',
  'Code2',
  'ReceiptText',
  'CalendarDays',
  'BarChart3',
  'Bot',
  'Briefcase',
  'Camera',
  'CircleDollarSign',
  'Cloud',
  'Cpu',
  'Database',
  'GraduationCap',
  'Image',
  'Layout',
  'Lightbulb',
  'Mail',
  'MapPin',
  'Megaphone',
  'MessageSquare',
  'MonitorSmartphone',
  'PenTool',
  'Rocket',
  'Search',
  'Server',
  'Share2',
  'ShieldCheck',
  'ShoppingBag',
  'Smartphone',
  'Sparkles',
  'Star',
  'Target',
  'TrendingUp',
  'Users',
  'Video',
  'Wand2',
  'Youtube',
  'Zap',
]
