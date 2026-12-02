'use client'

// FAQs manager: question/answer pairs shown in the public FAQ section.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Faq } from '@/lib/types'
import { AdminHeader, ConfirmDialog, Field, TagBadge, toastError } from './bits'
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

interface FaqForm {
  question: string
  answer: string
  order: number
  visible: boolean
}

function emptyForm(): FaqForm {
  return { question: '', answer: '', order: 0, visible: true }
}

export default function FaqsPage() {
  const [faqs, setFaqs] = useState<Faq[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Faq | null>(null)
  const [form, setForm] = useState<FaqForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Faq | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const { faqs: list } = await api.faqs.list(true)
      setFaqs(list)
    } catch (err) {
      toastError(err, 'Failed to load FAQs')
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

  const openEdit = (f: Faq) => {
    setEditing(f)
    setForm({ question: f.question, answer: f.answer, order: f.order, visible: f.visible })
    setDialogOpen(true)
  }

  const save = async () => {
    if (!form.question.trim() || !form.answer.trim()) {
      toast.error('Question and answer are required')
      return
    }
    setSaving(true)
    const payload = {
      question: form.question.trim(),
      answer: form.answer.trim(),
      order: form.order,
      visible: form.visible,
    }
    try {
      if (editing) {
        await api.faqs.update(editing.id, payload)
        toast.success('FAQ updated')
      } else {
        await api.faqs.create(payload)
        toast.success('FAQ created')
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
      await api.faqs.remove(deleteTarget.id)
      toast.success('FAQ deleted')
      setDeleteTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeleting(false)
    }
  }

  const quickToggle = async (f: Faq) => {
    setTogglingId(f.id)
    try {
      await api.faqs.update(f.id, { visible: !f.visible })
      setFaqs((prev) => prev.map((x) => (x.id === f.id ? { ...x, visible: !f.visible } : x)))
    } catch (err) {
      toastError(err)
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div>
      <AdminHeader
        title="FAQs"
        description="Common questions and answers shown in the FAQ section of the site."
        icon="MessageSquare"
      >
        <Button className="rounded-full" onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" /> New FAQ
        </Button>
      </AdminHeader>

      {loading ? (
        <PageLoader />
      ) : faqs.length === 0 ? (
        <EmptyState
          icon="MessageSquare"
          title="No FAQs yet"
          description="Add questions your students and clients ask most often."
          action={
            <Button className="rounded-full" onClick={openCreate}>
              <Plus className="mr-1 h-4 w-4" /> New FAQ
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {faqs.map((f) => (
            <Card key={f.id} className="rounded-2xl border bg-card">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading font-bold tracking-tight">{f.question}</h3>
                      <TagBadge>Order {f.order}</TagBadge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{f.answer}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Switch
                        checked={f.visible}
                        onCheckedChange={() => void quickToggle(f)}
                        disabled={togglingId === f.id}
                        aria-label={`Toggle visibility for ${f.question}`}
                      />
                      Visible
                    </label>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
                      onClick={() => openEdit(f)}
                      aria-label={`Edit ${f.question}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-full text-muted-foreground hover:text-red-600"
                      onClick={() => setDeleteTarget(f)}
                      aria-label={`Delete ${f.question}`}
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
            <DialogTitle className="font-heading">{editing ? 'Edit FAQ' : 'New FAQ'}</DialogTitle>
            <DialogDescription>Keep answers concise — two to three sentences works best.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Question">
              <Input
                value={form.question}
                onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
                placeholder="e.g. Do courses come with a certificate?"
              />
            </Field>
            <Field label="Answer">
              <Textarea
                rows={4}
                value={form.answer}
                onChange={(e) => setForm((f) => ({ ...f, answer: e.target.value }))}
                placeholder="Write the full answer here."
              />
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
            <Button className="rounded-full" onClick={() => void save()} disabled={saving || !form.question.trim() || !form.answer.trim()}>
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              {editing ? 'Save changes' : 'Create FAQ'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this FAQ?"
        description={deleteTarget ? `"${deleteTarget.question}" will be permanently removed.` : ''}
        loading={deleting}
        onConfirm={() => remove()}
      />
    </div>
  )
}
