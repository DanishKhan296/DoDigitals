'use client'

// Software purchase requests review: filter by status, inspect receipts,
// approve (unlocks downloads) or reject.

import { useCallback, useEffect, useState } from 'react'
import { Check, ExternalLink, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { SoftwareRequestWithRefs } from '@/lib/types'
import { AdminHeader, StatusBadge, toastError } from './bits'
import { EmptyState, PageLoader, formatDate, formatPrice } from '@/components/shared/ui-bits'
import { Icon } from '@/components/shared/icon'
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

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected'

interface ReviewState {
  request: SoftwareRequestWithRefs | null
  status: 'approved' | 'rejected'
  note: string
}

export default function SoftwareRequestsPage() {
  const [requests, setRequests] = useState<SoftwareRequestWithRefs[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [review, setReview] = useState<ReviewState>({ request: null, status: 'approved', note: '' })
  const [reviewing, setReviewing] = useState(false)

  const load = useCallback(async () => {
    try {
      const { requests: list } = await api.softwareRequests.list(true)
      setRequests(list)
    } catch (err) {
      toastError(err, 'Failed to load software requests')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    rejected: requests.filter((r) => r.status === 'rejected').length,
  }

  const visible = filter === 'all' ? requests : requests.filter((r) => r.status === filter)

  const openReview = (request: SoftwareRequestWithRefs, status: 'approved' | 'rejected') => {
    setReview({ request, status, note: '' })
  }

  const submitReview = async () => {
    if (!review.request) return
    setReviewing(true)
    try {
      await api.softwareRequests.review(review.request.id, review.status, review.note.trim() || undefined)
      if (review.status === 'approved') {
        toast.success('Request approved — downloads unlocked')
      } else {
        toast.success('Request rejected')
      }
      setReview({ request: null, status: 'approved', note: '' })
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setReviewing(false)
    }
  }

  const RequestActions = ({ r }: { r: SoftwareRequestWithRefs }) =>
    r.status === 'pending' ? (
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
          onClick={() => openReview(r, 'approved')}
        >
          <Check className="mr-1 h-4 w-4" /> Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          onClick={() => openReview(r, 'rejected')}
        >
          <X className="mr-1 h-4 w-4" /> Reject
        </Button>
      </div>
    ) : (
      <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
        {r.adminNote ? <span className="max-w-44 truncate">Note: {r.adminNote}</span> : null}
        {r.reviewedAt ? <span>Reviewed {formatDate(r.reviewedAt)}</span> : null}
      </div>
    )

  return (
    <div>
      <AdminHeader
        title="Software requests"
        description="Review purchase requests for premium software. Approving a request instantly unlocks the download for the student."
        icon="Package"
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
          icon="Package"
          title={filter === 'all' ? 'No requests yet' : `No ${filter} requests`}
          description="Software purchase requests will appear here for review."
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
                    <TableHead>Software</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Receipt</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</TableCell>
                      <TableCell>
                        <p className="font-medium">{r.user?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{r.user?.email ?? ''}</p>
                      </TableCell>
                      <TableCell className="max-w-40">
                        <span className="flex items-center gap-2">
                          <Icon name={r.software?.icon ?? 'Package'} className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate">{r.software?.name ?? 'Removed product'}</span>
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{formatPrice(r.amount, r.currency)}</TableCell>
                      <TableCell className="text-muted-foreground">{r.method}</TableCell>
                      <TableCell className="max-w-28 truncate font-mono text-xs text-muted-foreground">
                        {r.reference || '—'}
                      </TableCell>
                      <TableCell>
                        {r.screenshotUrl ? (
                          <a
                            href={r.screenshotUrl}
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
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <RequestActions r={r} />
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
              <Card key={r.id} className="rounded-2xl border bg-card">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{r.user?.name ?? 'Unknown'}</p>
                      <p className="truncate text-xs text-muted-foreground">{r.user?.email ?? ''}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Software</p>
                      <p className="truncate">{r.software?.name ?? 'Removed product'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="font-medium">{formatPrice(r.amount, r.currency)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Method</p>
                      <p>{r.method}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Reference</p>
                      <p className="truncate font-mono text-xs">{r.reference || '—'}</p>
                    </div>
                  </div>
                  {r.note ? <p className="rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">Student note: {r.note}</p> : null}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                    {r.screenshotUrl ? (
                      <a
                        href={r.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        View receipt <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                  <div className={cn('flex justify-end border-t pt-2')}>
                    <RequestActions r={r} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Review dialog */}
      <Dialog
        open={review.request !== null}
        onOpenChange={(open) => !open && setReview({ request: null, status: 'approved', note: '' })}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {review.status === 'approved' ? 'Approve request' : 'Reject request'}
            </DialogTitle>
            <DialogDescription>
              {review.request
                ? `${review.request.user?.name ?? 'Student'} · ${formatPrice(review.request.amount, review.request.currency)} · ${
                    review.request.software?.name ?? 'Removed product'
                  }`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="sw-admin-note">Admin note (optional)</Label>
            <Textarea
              id="sw-admin-note"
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
                ? 'The student can download the software immediately from their dashboard.'
                : 'The student can submit a new purchase request afterwards.'}
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setReview({ request: null, status: 'approved', note: '' })}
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
              {review.status === 'approved' ? 'Approve & unlock' : 'Reject request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
