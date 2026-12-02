'use client'

// AI Automation inquiries review: filter by status, inspect full inquiries,
// update the pipeline status and keep internal admin notes.

import { useCallback, useEffect, useState } from 'react'
import { Check, ExternalLink, Loader2, Phone, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { AiInquiryStatus, AiInquiryWithRefs } from '@/lib/types'
import { AdminHeader, ConfirmDialog, toastError } from './bits'
import { EmptyState, PageLoader, formatDate } from '@/components/shared/ui-bits'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type StatusFilter = 'all' | AiInquiryStatus

const STATUS_META: Record<AiInquiryStatus, { label: string; badge: string }> = {
  new: { label: 'New', badge: 'border-transparent bg-sky-500/15 text-sky-600' },
  in_review: { label: 'In review', badge: 'border-transparent bg-amber-500/15 text-amber-600' },
  contacted: { label: 'Contacted', badge: 'border-transparent bg-emerald-500/15 text-emerald-600' },
  closed: { label: 'Closed', badge: 'border-transparent bg-muted text-muted-foreground' },
}

function StatusBadge({ status }: { status: AiInquiryStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.new
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  )
}

interface DetailState {
  inquiry: AiInquiryWithRefs | null
  status: AiInquiryStatus
  note: string
}

export default function AiInquiriesPage() {
  const [inquiries, setInquiries] = useState<AiInquiryWithRefs[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [detail, setDetail] = useState<DetailState>({ inquiry: null, status: 'new', note: '' })
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AiInquiryWithRefs | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const { inquiries: list } = await api.aiInquiries.list()
      setInquiries(list)
    } catch (err) {
      toastError(err, 'Failed to load AI automation inquiries')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const counts: Record<StatusFilter, number> = {
    all: inquiries.length,
    new: inquiries.filter((r) => r.status === 'new').length,
    in_review: inquiries.filter((r) => r.status === 'in_review').length,
    contacted: inquiries.filter((r) => r.status === 'contacted').length,
    closed: inquiries.filter((r) => r.status === 'closed').length,
  }

  const visible = filter === 'all' ? inquiries : inquiries.filter((r) => r.status === filter)

  const openDetail = (inquiry: AiInquiryWithRefs) => {
    setDetail({ inquiry, status: inquiry.status, note: inquiry.adminNote ?? '' })
  }

  const saveDetail = async () => {
    if (!detail.inquiry) return
    setSaving(true)
    try {
      await api.aiInquiries.update(detail.inquiry.id, {
        status: detail.status !== detail.inquiry.status ? detail.status : undefined,
        adminNote: detail.note.trim() !== (detail.inquiry.adminNote ?? '') ? detail.note.trim() : undefined,
      })
      toast.success('Inquiry updated')
      setDetail({ inquiry: null, status: 'new', note: '' })
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setSaving(false)
    }
  }

  const removeInquiry = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.aiInquiries.remove(deleteTarget.id)
      toast.success('Inquiry deleted')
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
        title="AI Automation inquiries"
        description="Leads from the AI Automation page — WhatsApp chatbots, business automation, lead generation, customer support and custom builds. Track each one through the pipeline."
        icon="Bot"
      />

      <Tabs value={filter} onValueChange={(v) => setFilter(v as StatusFilter)} className="mb-4">
        <TabsList className="h-auto flex-wrap justify-start rounded-full">
          <TabsTrigger value="all" className="rounded-full">
            All ({counts.all})
          </TabsTrigger>
          <TabsTrigger value="new" className="rounded-full">
            New ({counts.new})
          </TabsTrigger>
          <TabsTrigger value="in_review" className="rounded-full">
            In review ({counts.in_review})
          </TabsTrigger>
          <TabsTrigger value="contacted" className="rounded-full">
            Contacted ({counts.contacted})
          </TabsTrigger>
          <TabsTrigger value="closed" className="rounded-full">
            Closed ({counts.closed})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <PageLoader />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="Bot"
          title={filter === 'all' ? 'No inquiries yet' : `No ${STATUS_META[filter as AiInquiryStatus].label.toLowerCase()} inquiries`}
          description="Inquiries from the AI Automation page will appear here for follow-up."
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden rounded-2xl border bg-card lg:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((r) => (
                    <TableRow key={r.id} className="cursor-pointer" onClick={() => openDetail(r)}>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</TableCell>
                      <TableCell>
                        <p className="font-medium">{r.name}</p>
                        <p className="text-xs text-muted-foreground">{r.email}</p>
                      </TableCell>
                      <TableCell className="max-w-44">
                        <span className="truncate text-sm">{r.serviceLabel}</span>
                        {r.company ? <p className="text-xs text-muted-foreground">{r.company}</p> : null}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{r.budget || '—'}</TableCell>
                      <TableCell className="max-w-48">
                        <span className="line-clamp-2 text-xs text-muted-foreground">{r.message}</span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full"
                            onClick={(e) => {
                              e.stopPropagation()
                              openDetail(r)
                            }}
                          >
                            <ExternalLink className="mr-1 h-4 w-4" /> Open
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {visible.map((r) => (
              <Card key={r.id} className="rounded-2xl border bg-card" onClick={() => openDetail(r)}>
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{r.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{r.email}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Service</p>
                      <p className="truncate">{r.serviceLabel}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Budget</p>
                      <p className="truncate">{r.budget || '—'}</p>
                    </div>
                  </div>
                  <p className="line-clamp-2 rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">{r.message}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                    <Button size="sm" variant="outline" className="rounded-full" onClick={() => openDetail(r)}>
                      Open
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Detail dialog */}
      <Dialog
        open={detail.inquiry !== null}
        onOpenChange={(open) => !open && setDetail({ inquiry: null, status: 'new', note: '' })}
      >
        <DialogContent className="max-w-xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{detail.inquiry?.name ?? 'Inquiry'}</DialogTitle>
            <DialogDescription>
              {detail.inquiry ? `${detail.inquiry.serviceLabel} · received ${formatDate(detail.inquiry.createdAt)}` : ''}
            </DialogDescription>
          </DialogHeader>

          {detail.inquiry ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border bg-muted/30 p-3 text-sm">
                  <p className="text-xs text-muted-foreground">Email</p>
                  <a href={`mailto:${detail.inquiry.email}`} className="break-all font-medium text-primary hover:underline">
                    {detail.inquiry.email}
                  </a>
                </div>
                <div className="rounded-xl border bg-muted/30 p-3 text-sm">
                  <p className="text-xs text-muted-foreground">Phone / WhatsApp</p>
                  {detail.inquiry.phone ? (
                    <a
                      href={`https://wa.me/${detail.inquiry.phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" /> {detail.inquiry.phone}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">Not provided</span>
                  )}
                </div>
                <div className="rounded-xl border bg-muted/30 p-3 text-sm">
                  <p className="text-xs text-muted-foreground">Company</p>
                  <p className="font-medium">{detail.inquiry.company || '—'}</p>
                </div>
                <div className="rounded-xl border bg-muted/30 p-3 text-sm">
                  <p className="text-xs text-muted-foreground">Budget</p>
                  <p className="font-medium">{detail.inquiry.budget || '—'}</p>
                </div>
              </div>

              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-xs font-medium text-muted-foreground">Project details</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{detail.inquiry.message}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ai-status">Pipeline status</Label>
                  <Select
                    value={detail.status}
                    onValueChange={(v) => setDetail((d) => ({ ...d, status: v as AiInquiryStatus }))}
                  >
                    <SelectTrigger id="ai-status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(['new', 'in_review', 'contacted', 'closed'] as AiInquiryStatus[]).map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_META[s].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <div className="w-full rounded-xl border bg-muted/30 p-3 text-xs text-muted-foreground">
                    {detail.inquiry.reviewedAt ? (
                      <>Last update {formatDate(detail.inquiry.reviewedAt)}
                        {detail.inquiry.reviewedByName ? ` · by ${detail.inquiry.reviewedByName}` : ''}</>
                    ) : (
                      'Not reviewed yet'
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ai-note">Internal note (visible to admins only)</Label>
                <Textarea
                  id="ai-note"
                  rows={3}
                  value={detail.note}
                  onChange={(e) => setDetail((d) => ({ ...d, note: e.target.value }))}
                  placeholder="e.g. Discovery call booked for Friday — proposal: WhatsApp chatbot + lead capture."
                />
              </div>
            </div>
          ) : null}

          <DialogFooter className="items-center sm:justify-between">
            <Button
              variant="ghost"
              className="rounded-full text-red-600 hover:bg-red-50 hover:text-red-700"
              disabled={saving}
              onClick={() => setDeleteTarget(detail.inquiry)}
            >
              <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" /> Delete
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                disabled={saving}
                onClick={() => setDetail({ inquiry: null, status: 'new', note: '' })}
              >
                Close
              </Button>
              <Button className="rounded-full" disabled={saving} onClick={() => void saveDetail()}>
                {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="mr-1 h-4 w-4" aria-hidden="true" />}
                Save changes
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this inquiry?"
        description={
          deleteTarget
            ? `The inquiry from ${deleteTarget.name} (${deleteTarget.serviceLabel}) will be permanently removed.`
            : ''
        }
        loading={deleting}
        onConfirm={() => void removeInquiry()}
      />
    </div>
  )
}
