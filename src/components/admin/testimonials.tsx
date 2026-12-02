'use client'

// Testimonials manager: student & client quotes with ratings shown on the site.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Testimonial } from '@/lib/types'
import { AdminHeader, ConfirmDialog, Field, TagBadge, toastError } from './bits'
import { EmptyState, PageLoader, Stars } from '@/components/shared/ui-bits'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { MediaPicker } from '@/components/shared/media-picker'

interface TestimonialForm {
  name: string
  role: string
  company: string
  quote: string
  rating: number
  avatar: string
  order: number
  visible: boolean
}

function emptyForm(): TestimonialForm {
  return { name: '', role: '', company: '', quote: '', rating: 5, avatar: '', order: 0, visible: true }
}

export default function TestimonialsPage() {
  const [items, setItems] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Testimonial | null>(null)
  const [form, setForm] = useState<TestimonialForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const { testimonials } = await api.testimonials.list(true)
      setItems(testimonials)
    } catch (err) {
      toastError(err, 'Failed to load testimonials')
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

  const openEdit = (t: Testimonial) => {
    setEditing(t)
    setForm({
      name: t.name,
      role: t.role,
      company: t.company ?? '',
      quote: t.quote,
      rating: t.rating,
      avatar: t.avatar ?? '',
      order: t.order,
      visible: t.visible,
    })
    setDialogOpen(true)
  }

  const save = async () => {
    if (!form.name.trim() || !form.quote.trim()) {
      toast.error('Name and quote are required')
      return
    }
    setSaving(true)
    const payload = {
      name: form.name.trim(),
      role: form.role.trim(),
      company: form.company.trim() || undefined,
      quote: form.quote.trim(),
      rating: Math.min(5, Math.max(1, form.rating)),
      avatar: form.avatar || undefined,
      order: form.order,
      visible: form.visible,
    }
    try {
      if (editing) {
        await api.testimonials.update(editing.id, payload)
        toast.success('Testimonial updated')
      } else {
        await api.testimonials.create(payload)
        toast.success('Testimonial created')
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
      await api.testimonials.remove(deleteTarget.id)
      toast.success('Testimonial deleted')
      setDeleteTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <AdminHeader
        title="Testimonials"
        description="Quotes from clients and students displayed on the home page and testimonials section."
        icon="Star"
      >
        <Button className="rounded-full" onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" /> New testimonial
        </Button>
      </AdminHeader>

      {loading ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <EmptyState
          icon="Star"
          title="No testimonials yet"
          description="Add real quotes to build social proof."
          action={
            <Button className="rounded-full" onClick={openCreate}>
              <Plus className="mr-1 h-4 w-4" /> New testimonial
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <Card key={t.id} className="flex flex-col rounded-2xl border bg-card">
              <CardContent className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <Stars rating={t.rating} />
                  <div className="flex shrink-0 items-center gap-1.5">
                    <TagBadge>Order {t.order}</TagBadge>
                    {t.visible ? (
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">Visible</span>
                    ) : (
                      <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-600">Hidden</span>
                    )}
                  </div>
                </div>
                <p className="flex-1 text-sm leading-relaxed text-foreground">“{t.quote}”</p>
                <div className="flex items-center gap-3 border-t pt-3">
                  {t.avatar ? (
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border bg-muted">
                      <img src={t.avatar} alt={t.name} className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {t.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{t.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[t.role, t.company].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                      onClick={() => openEdit(t)}
                      aria-label={`Edit testimonial by ${t.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-red-600"
                      onClick={() => setDeleteTarget(t)}
                      aria-label={`Delete testimonial by ${t.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto scrollbar-thin rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{editing ? 'Edit testimonial' : 'New testimonial'}</DialogTitle>
            <DialogDescription>Keep quotes short and authentic — they read best in one or two sentences.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full name" />
              </Field>
              <Field label="Rating">
                <Select
                  value={String(form.rating)}
                  onValueChange={(v) => setForm((f) => ({ ...f, rating: Number(v) }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((r) => (
                      <SelectItem key={r} value={String(r)}>
                        {r} star{r > 1 ? 's' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Role">
                <Input value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder="e.g. Business Owner" />
              </Field>
              <Field label="Company">
                <Input value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} placeholder="e.g. Acme Ltd" />
              </Field>
            </div>
            <Field label="Quote">
              <Textarea
                rows={4}
                value={form.quote}
                onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
                placeholder="What they said about working with you or taking a course."
              />
            </Field>
            <Field label="Avatar">
              <MediaPicker value={form.avatar} onChange={(avatar) => setForm((f) => ({ ...f, avatar }))} label="Pick avatar" folder="avatars" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Order">
                <Input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm((f) => ({ ...f, order: e.target.valueAsNumber }))}
                />
              </Field>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={form.visible} onCheckedChange={(visible) => setForm((f) => ({ ...f, visible }))} aria-label="Visible" />
                  Visible on site
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={() => void save()} disabled={saving || !form.name.trim() || !form.quote.trim()}>
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              {editing ? 'Save changes' : 'Create testimonial'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete testimonial from "${deleteTarget?.name ?? ''}"?`}
        description="This permanently removes the quote from the site."
        loading={deleting}
        onConfirm={() => remove()}
      />
    </div>
  )
}
