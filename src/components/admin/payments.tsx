'use client'

// Payment requests review: filter by status, inspect receipts, approve or reject.

import { useCallback, useEffect, useState } from 'react'
import { Check, ExternalLink, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Course, PaymentRequest } from '@/lib/types'
import { AdminHeader, StatusBadge, toastError } from './bits'
import { EmptyState, PageLoader, formatDate, formatPrice } from '@/components/shared/ui-bits'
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
import { cn } from '@/lib/utils'

type AdminPayment = PaymentRequest & {
  course?: Course | null
  user?: { id: string; name: string; email: string } | null
}

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected'

interface ReviewState {
  payment: AdminPayment | null
  status: 'approved' | 'rejected'
  note: string
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<AdminPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [review, setReview] = useState<ReviewState>({ payment: null, status: 'approved', note: '' })
  const [reviewing, setReviewing] = useState(false)

  const load = useCallback(async () => {
    try {
      const { payments: list } = await api.payments.list()
      setPayments(list)
    } catch (err) {
      toastError(err, 'Failed to load payments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const counts = {
    all: payments.length,
    pending: payments.filter((p) => p.status === 'pending').length,
    approved: payments.filter((p) => p.status === 'approved').length,
    rejected: payments.filter((p) => p.status === 'rejected').length,
  }

  const visible = filter === 'all' ? payments : payments.filter((p) => p.status === filter)

  const openReview = (payment: AdminPayment, status: 'approved' | 'rejected') => {
    setReview({ payment, status, note: '' })
  }

  const submitReview = async () => {
    if (!review.payment) return
    setReviewing(true)
    try {
      await api.payments.review(review.payment.id, review.status, review.note.trim() || undefined)
      if (review.status === 'approved') {
        toast.success('Payment approved — course access unlocked')
      } else {
        toast.success('Payment rejected')
      }
      setReview({ payment: null, status: 'approved', note: '' })
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setReviewing(false)
    }
  }

  const PaymentActions = ({ p }: { p: AdminPayment }) =>
    p.status === 'pending' ? (
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
          onClick={() => openReview(p, 'approved')}
        >
          <Check className="mr-1 h-4 w-4" /> Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          onClick={() => openReview(p, 'rejected')}
        >
          <X className="mr-1 h-4 w-4" /> Reject
        </Button>
      </div>
    ) : (
      <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
        {p.adminNote ? <span className="max-w-44 truncate">Note: {p.adminNote}</span> : null}
        {p.reviewedAt ? <span>Reviewed {formatDate(p.reviewedAt)}</span> : null}
      </div>
    )

  return (
    <div>
      <AdminHeader
        title="Payment requests"
        description="Review submitted payment receipts. Approving a request instantly unlocks the course for the student."
        icon="CreditCard"
      />

      <Tabs value={filter} onValueChange={(v) => setFilter(v as StatusFilter)} className="mb-4">
        <TabsList className="h-auto flex-wrap justify-start rounded-full">
          <TabsTrigger value="all" className="rounded-full">
            All ({counts.all})
          </TabsTrigger>
          <TabsTrigger value="pending" className="rounded-full">
            Pending ({counts.pending})
          </TabsTrigger>
          <TabsTrigger value="approved" className="rounded-full">
            Approved ({counts.approved})
          </TabsTrigger>
          <TabsTrigger value="rejected" className="rounded-full">
            Rejected ({counts.rejected})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <PageLoader />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="CreditCard"
          title={filter === 'all' ? 'No payments yet' : `No ${filter} payments`}
          description="Student payment requests will appear here for review."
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
                    <TableHead>Student</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Receipt</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(p.createdAt)}</TableCell>
                      <TableCell>
                        <p className="font-medium">{p.user?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{p.user?.email ?? ''}</p>
                      </TableCell>
                      <TableCell className="max-w-40 truncate">{p.course?.title ?? 'Deleted course'}</TableCell>
                      <TableCell className="font-medium">{formatPrice(p.amount, p.currency)}</TableCell>
                      <TableCell className="text-muted-foreground">{p.method}</TableCell>
                      <TableCell className="max-w-28 truncate font-mono text-xs text-muted-foreground">
                        {p.reference || '—'}
                      </TableCell>
                      <TableCell>
                        {p.screenshotUrl ? (
                          <a
                            href={p.screenshotUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            View <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <PaymentActions p={p} />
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
            {visible.map((p) => (
              <Card key={p.id} className="rounded-2xl border bg-card">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{p.user?.name ?? 'Unknown'}</p>
                      <p className="truncate text-xs text-muted-foreground">{p.user?.email ?? ''}</p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Course</p>
                      <p className="truncate">{p.course?.title ?? 'Deleted course'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="font-medium">{formatPrice(p.amount, p.currency)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Method</p>
                      <p>{p.method}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Reference</p>
                      <p className="truncate font-mono text-xs">{p.reference || '—'}</p>
                    </div>
                  </div>
                  {p.note ? <p className="rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">Student note: {p.note}</p> : null}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{formatDate(p.createdAt)}</span>
                    {p.screenshotUrl ? (
                      <a
                        href={p.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        View receipt <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                  <div className={cn('flex justify-end border-t pt-2')}>
                    <PaymentActions p={p} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Review dialog */}
      <Dialog
        open={review.payment !== null}
        onOpenChange={(open) => !open && setReview({ payment: null, status: 'approved', note: '' })}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {review.status === 'approved' ? 'Approve payment' : 'Reject payment'}
            </DialogTitle>
            <DialogDescription>
              {review.payment
                ? `${review.payment.user?.name ?? 'Student'} · ${formatPrice(review.payment.amount, review.payment.currency)} · ${
                    review.payment.course?.title ?? 'Deleted course'
                  }`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="admin-note">Admin note (optional)</Label>
            <Textarea
              id="admin-note"
              rows={3}
              value={review.note}
              onChange={(e) => setReview((r) => ({ ...r, note: e.target.value }))}
              placeholder={
                review.status === 'approved'
                  ? 'e.g. Receipt verified — payment confirmed.'
                  : 'e.g. Reference number not found — please resubmit.'
              }
            />
            <p className="text-xs text-muted-foreground">
              {review.status === 'approved'
                ? 'The student is enrolled immediately and the course unlocks.'
                : 'The student can submit a new payment request afterwards.'}
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setReview({ payment: null, status: 'approved', note: '' })}
              disabled={reviewing}
            >
              Cancel
            </Button>
            <Button
              className={cn(
                'rounded-full',
                review.status === 'approved' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-red-600 text-white hover:bg-red-700'
              )}
              onClick={() => void submitReview()}
              disabled={reviewing}
            >
              {reviewing ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              {review.status === 'approved' ? 'Approve & unlock' : 'Reject payment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
