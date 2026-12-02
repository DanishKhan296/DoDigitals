'use client'

// Certificate management: review student applications, approve (issues a
// serial) or reject with a note, upload the issued certificate file (PDF or
// image, stored in the private `certificates` bucket) and view it.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Check, ExternalLink, Loader2, Trash2, UploadCloud, X } from 'lucide-react'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/client/api'
import type { CertificateApplicationWithRefs, CertificateStatus } from '@/lib/types'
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

type StatusFilter = 'all' | CertificateStatus

const STATUS_BADGE: Record<CertificateStatus, string> = {
  approved: 'border-transparent bg-emerald-500/15 text-emerald-600',
  pending: 'border-transparent bg-amber-500/15 text-amber-600',
  rejected: 'border-transparent bg-red-500/15 text-red-600',
}

function Badge({ status }: { status: CertificateStatus }) {
  const label = status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Pending'
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}>
      {label}
    </span>
  )
}

interface ReviewState {
  application: CertificateApplicationWithRefs | null
  status: 'approved' | 'rejected'
  note: string
}

export default function CertificatesAdminPage() {
  const [applications, setApplications] = useState<CertificateApplicationWithRefs[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [review, setReview] = useState<ReviewState>({ application: null, status: 'approved', note: '' })
  const [reviewing, setReviewing] = useState(false)
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CertificateApplicationWithRefs | null>(null)
  const [deleting, setDeleting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadTargetRef = useRef<string | null>(null)

  const load = useCallback(async () => {
    try {
      const { applications: list } = await api.certificates.list()
      setApplications(list)
    } catch (err) {
      toastError(err, 'Failed to load certificate applications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const counts: Record<StatusFilter, number> = {
    all: applications.length,
    pending: applications.filter((a) => a.status === 'pending').length,
    approved: applications.filter((a) => a.status === 'approved').length,
    rejected: applications.filter((a) => a.status === 'rejected').length,
  }

  const visible = filter === 'all' ? applications : applications.filter((a) => a.status === filter)

  const openReview = (application: CertificateApplicationWithRefs, status: 'approved' | 'rejected') => {
    setReview({ application, status, note: '' })
  }

  const submitReview = async () => {
    if (!review.application) return
    setReviewing(true)
    try {
      const { application } = await api.certificates.review(
        review.application.id,
        review.status,
        review.note.trim() || undefined
      )
      toast.success(
        review.status === 'approved'
          ? `Approved — certificate serial ${application.serial ?? 'issued'}`
          : 'Application rejected'
      )
      setReview({ application: null, status: 'approved', note: '' })
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setReviewing(false)
    }
  }

  const pickFile = (applicationId: string) => {
    uploadTargetRef.current = applicationId
    fileInputRef.current?.click()
  }

  const uploadFile = async (file: File) => {
    const id = uploadTargetRef.current
    if (!id) return
    setUploadingId(id)
    try {
      await api.certificates.upload(id, file)
      toast.success('Certificate uploaded — the student can now view and download it.')
      await load()
    } catch (err) {
      toastError(err, err instanceof ApiError ? err.message : 'Upload failed')
    } finally {
      setUploadingId(null)
      uploadTargetRef.current = null
    }
  }

  const viewFile = async (application: CertificateApplicationWithRefs) => {
    setOpeningId(application.id)
    try {
      const { url } = await api.certificates.fileUrl(application.id)
      window.open(url, '_blank', 'noopener')
    } catch (err) {
      toastError(err, err instanceof ApiError ? err.message : 'Could not open the certificate')
    } finally {
      setOpeningId(null)
    }
  }

  const removeApplication = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.certificates.remove(deleteTarget.id)
      toast.success('Application deleted')
      setDeleteTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeleting(false)
    }
  }

  const FileCell = ({ a }: { a: CertificateApplicationWithRefs }) => {
    if (a.status !== 'approved') {
      return <span className="text-xs text-muted-foreground">—</span>
    }
    if (a.certificateUrl) {
      return (
        <button
          type="button"
          className="inline-flex max-w-40 items-center gap-1 text-xs font-medium text-primary hover:underline"
          onClick={() => void viewFile(a)}
        >
          <span className="truncate">{a.certificateName ?? 'certificate'}</span>
          {openingId === a.id ? (
            <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          )}
        </button>
      )
    }
    return (
      <Button size="sm" variant="outline" className="h-8 rounded-full" disabled={uploadingId === a.id} onClick={() => pickFile(a.id)}>
        {uploadingId === a.id ? (
          <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <UploadCloud className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
        )}
        Upload
      </Button>
    )
  }

  const ActionsCell = ({ a }: { a: CertificateApplicationWithRefs }) => {
    if (a.status === 'pending') {
      return (
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={() => openReview(a, 'approved')}
          >
            <Check className="mr-1 h-4 w-4" aria-hidden="true" /> Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => openReview(a, 'rejected')}
          >
            <X className="mr-1 h-4 w-4" aria-hidden="true" /> Reject
          </Button>
        </div>
      )
    }
    return (
      <div className="flex flex-col items-end gap-1">
        {a.serial ? <span className="font-mono text-xs text-muted-foreground">{a.serial}</span> : null}
        <div className="flex items-center gap-1.5">
          {a.certificateUrl ? (
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={uploadingId === a.id}
              onClick={() => pickFile(a.id)}
            >
              {uploadingId === a.id ? (
                <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              )}
              Replace
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setDeleteTarget(a)}
            aria-label="Delete application"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <AdminHeader
        title="Certificates"
        description="Review certificate applications from students who completed a course. Approving issues a serial — then upload the certificate file and it appears in the student's dashboard instantly."
        icon="Award"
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

      {/* Hidden file input used by the Upload / Replace buttons */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void uploadFile(f)
          e.target.value = ''
        }}
      />

      {loading ? (
        <PageLoader />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="Award"
          title={filter === 'all' ? 'No applications yet' : `No ${filter} applications`}
          description="Students can apply from My Courses once they complete every lesson."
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
                    <TableHead>Status</TableHead>
                    <TableHead>Certificate file</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</TableCell>
                      <TableCell>
                        <p className="font-medium">{a.user?.name ?? 'Unknown user'}</p>
                        <p className="text-xs text-muted-foreground">{a.user?.email ?? ''}</p>
                        {a.note ? <p className="mt-1 max-w-40 truncate text-xs text-muted-foreground">Note: {a.note}</p> : null}
                      </TableCell>
                      <TableCell className="max-w-48">
                        <span className="truncate text-sm">{a.course?.title ?? 'Removed course'}</span>
                        {a.status === 'rejected' && a.adminNote ? (
                          <p className="max-w-40 truncate text-xs text-red-500">Note: {a.adminNote}</p>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge status={a.status} />
                      </TableCell>
                      <TableCell>
                        <FileCell a={a} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <ActionsCell a={a} />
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
            {visible.map((a) => (
              <Card key={a.id} className="rounded-2xl border bg-card">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{a.user?.name ?? 'Unknown user'}</p>
                      <p className="truncate text-xs text-muted-foreground">{a.user?.email ?? ''}</p>
                    </div>
                    <Badge status={a.status} />
                  </div>
                  <div className="text-sm">
                    <p className="text-xs text-muted-foreground">Course</p>
                    <p className="truncate">{a.course?.title ?? 'Removed course'}</p>
                  </div>
                  {a.serial ? <p className="font-mono text-xs text-muted-foreground">{a.serial}</p> : null}
                  {a.note ? <p className="rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">Student note: {a.note}</p> : null}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</span>
                    <FileCell a={a} />
                  </div>
                  <div className="flex justify-end border-t pt-2">
                    <ActionsCell a={a} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Review dialog */}
      <Dialog
        open={review.application !== null}
        onOpenChange={(open) => !open && setReview({ application: null, status: 'approved', note: '' })}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {review.status === 'approved' ? 'Approve application' : 'Reject application'}
            </DialogTitle>
            <DialogDescription>
              {review.application
                ? `${review.application.user?.name ?? 'Student'} · ${review.application.course?.title ?? 'Removed course'}`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="cert-admin-note">Admin note (optional)</Label>
            <Textarea
              id="cert-admin-note"
              rows={3}
              value={review.note}
              onChange={(e) => setReview((r) => ({ ...r, note: e.target.value }))}
              placeholder={
                review.status === 'approved'
                  ? 'e.g. Completion verified — congratulations!'
                  : 'e.g. Some lessons are still incomplete — please finish the course first.'
              }
            />
            <p className="text-xs text-muted-foreground">
              {review.status === 'approved'
                ? 'A certificate serial is issued immediately. Upload the certificate file afterwards — it appears in the student dashboard with View and Download options.'
                : 'The student sees your note and can re-apply once the requirements are met.'}
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setReview({ application: null, status: 'approved', note: '' })}
              disabled={reviewing}
            >
              Cancel
            </Button>
            <Button
              className={
                review.status === 'approved'
                  ? 'rounded-full bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'rounded-full bg-red-600 text-white hover:bg-red-700'
              }
              onClick={() => void submitReview()}
              disabled={reviewing}
            >
              {reviewing ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : <Award className="mr-1 h-4 w-4" aria-hidden="true" />}
              {review.status === 'approved' ? 'Approve & issue' : 'Reject application'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this application?"
        description={
          deleteTarget
            ? `The application by ${deleteTarget.user?.name ?? 'this student'} for “${deleteTarget.course?.title ?? 'Removed course'}” will be removed along with its uploaded file.`
            : ''
        }
        loading={deleting}
        onConfirm={() => void removeApplication()}
      />
    </div>
  )
}
