'use client'

// Services manager: create/edit/delete/reorder services shown on the public site.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Service } from '@/lib/types'
import { AdminHeader, ConfirmDialog, Field, IconPicker, ReorderButtons, TagBadge, TextListEditor, toastError } from './bits'
import { EmptyState, PageLoader } from '@/components/shared/ui-bits'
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Icon } from '@/components/shared/icon'
import { MediaPicker } from '@/components/shared/media-picker'

interface ServiceForm {
  title: string
  shortDescription: string
  description: string
  icon: string
  features: string[]
  image: string
  order: number
  visible: boolean
  featured: boolean
}

function emptyForm(): ServiceForm {
  return {
    title: '',
    shortDescription: '',
    description: '',
    icon: 'Sparkles',
    features: [''],
    image: '',
    order: 0,
    visible: true,
    featured: false,
  }
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState<ServiceForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [movingId, setMovingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const { services: list } = await api.services.list(true)
      setServices(list)
    } catch (err) {
      toastError(err, 'Failed to load services')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  const openEdit = (s: Service) => {
    setEditing(s)
    setForm({
      title: s.title,
      shortDescription: s.shortDescription,
      description: s.description,
      icon: s.icon,
      features: s.features.length ? s.features : [''],
      image: s.image ?? '',
      order: s.order,
      visible: s.visible,
      featured: s.featured,
    })
    setDialogOpen(true)
  }

  const save = async () => {
    if (!form.title.trim()) {
      toast.error('Title is required')
      return
    }
    setSaving(true)
    const payload = {
      title: form.title.trim(),
      shortDescription: form.shortDescription.trim(),
      description: form.description,
      icon: form.icon,
      features: form.features.map((f) => f.trim()).filter(Boolean),
      image: form.image || undefined,
      order: Number.isFinite(form.order) ? form.order : 0,
      visible: form.visible,
      featured: form.featured,
    }
    try {
      if (editing) {
        await api.services.update(editing.id, payload)
        toast.success('Service updated')
      } else {
        await api.services.create(payload)
        toast.success('Service created')
      }
      setDialogOpen(false)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.services.remove(deleteTarget.id)
      toast.success('Service deleted')
      setDeleteTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeleting(false)
    }
  }

  const move = async (index: number, dir: -1 | 1) => {
    const a = services[index]
    const b = services[index + dir]
    if (!a || !b) return
    setMovingId(a.id)
    const aOrder = a.order
    const bOrder = b.order === a.order ? a.order + dir : b.order
    try {
      await Promise.all([api.services.update(a.id, { order: bOrder }), api.services.update(b.id, { order: aOrder })])
      await load()
      toast.success('Order updated')
    } catch (err) {
      toastError(err)
    } finally {
      setMovingId(null)
    }
  }

  return (
    <div>
      <AdminHeader
        title="Services"
        description="Manage the services displayed on the public site. Reorder, feature or hide them at any time."
        icon="Sparkles"
      >
        <Button className="rounded-full" onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" /> New service
        </Button>
      </AdminHeader>

      {loading ? (
        <PageLoader />
      ) : services.length === 0 ? (
        <EmptyState
          icon="Sparkles"
          title="No services yet"
          description="Create your first service so visitors can see what you offer."
          action={
            <Button className="rounded-full" onClick={openCreate}>
              <Plus className="mr-1 h-4 w-4" /> New service
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {services.map((s, i) => (
            <Card key={s.id} className="rounded-2xl border bg-card">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <Icon name={s.icon} className="h-5 w-5 text-primary" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-bold tracking-tight">{s.title}</h3>
                    {s.featured ? (
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Featured</span>
                    ) : null}
                    {s.visible ? (
                      <TagBadge>Visible</TagBadge>
                    ) : (
                      <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-600">Hidden</span>
                    )}
                    <TagBadge>Order {s.order}</TagBadge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{s.shortDescription || 'No short description'}</p>
                  {s.features.length ? (
                    <p className="mt-1 truncate text-xs text-muted-foreground">{s.features.join(' · ')}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5 sm:justify-end">
                  <ReorderButtons
                    onUp={() => void move(i, -1)}
                    onDown={() => void move(i, 1)}
                    canUp={i > 0}
                    canDown={i < services.length - 1}
                    disabled={movingId !== null}
                  />
                  <Button variant="outline" size="sm" className="rounded-full" onClick={() => openEdit(s)}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full text-muted-foreground hover:text-red-600"
                    onClick={() => setDeleteTarget(s)}
                    aria-label={`Delete ${s.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto scrollbar-thin rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{editing ? 'Edit service' : 'New service'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Update this service and save your changes.' : 'Fill in the details for a new service.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Title">
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Web Development"
              />
            </Field>
            <Field label="Short description" hint="Shown on service cards.">
              <Textarea
                rows={2}
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
                placeholder="One or two sentences describing the service."
              />
            </Field>
            <Field label="Full description">
              <Textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Longer details for the service page."
              />
            </Field>
            <Field label="Icon" hint="Pick the icon shown on service cards.">
              <IconPicker value={form.icon} onChange={(icon) => setForm((f) => ({ ...f, icon }))} />
            </Field>
            <Field label="Features" hint="Bullet points listed under the service.">
              <TextListEditor
                items={form.features}
                onChange={(features) => setForm((f) => ({ ...f, features }))}
                placeholder="Feature description"
                addLabel="Add feature"
              />
            </Field>
            <Field label="Image">
              <MediaPicker
                value={form.image}
                onChange={(image) => setForm((f) => ({ ...f, image }))}
                label="Pick image"
                folder="services"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Order" hint="Lower numbers appear first.">
                <Input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) || 0 }))}
                />
              </Field>
              <div className="flex items-end gap-4 pb-1">
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={form.visible}
                    onCheckedChange={(visible) => setForm((f) => ({ ...f, visible }))}
                    aria-label="Visible"
                  />
                  Visible
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={form.featured}
                    onCheckedChange={(featured) => setForm((f) => ({ ...f, featured }))}
                    aria-label="Featured"
                  />
                  Featured
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={() => void save()} disabled={saving || !form.title.trim()}>
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              {editing ? 'Save changes' : 'Create service'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title ?? ''}"?`}
        description="This permanently removes the service from the site. This action cannot be undone."
        loading={deleting}
        onConfirm={() => remove()}
      />
    </div>
  )
}
