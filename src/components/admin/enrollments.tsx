'use client'

// Enrollments manager: see who is enrolled in what and revoke access when needed.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, ShieldOff } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Course, Enrollment, EnrollmentStatus } from '@/lib/types'
import { AdminHeader, ConfirmDialog, TagBadge, toastError } from './bits'
import { EmptyState, PageLoader, formatDate } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type AdminEnrollment = Enrollment & {
  course?: Course | null
  user?: { id: string; name: string; email: string } | null
  completedLessons?: number
  totalLessons?: number
}

function StatusPill({ status }: { status: EnrollmentStatus }) {
  if (status === 'active') {
    return <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">Active</span>
  }
  return <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-600">Pending</span>
}

function SourcePill({ source }: { source: 'free' | 'payment' }) {
  if (source === 'free') {
    return <TagBadge>Free enroll</TagBadge>
  }
  return <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Payment</span>
}

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<AdminEnrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [revokeTarget, setRevokeTarget] = useState<AdminEnrollment | null>(null)
  const [revoking, setRevoking] = useState(false)

  const load = useCallback(async () => {
    try {
      const { enrollments: list } = await api.enrollments.list()
      setEnrollments(list)
    } catch (err) {
      toastError(err, 'Failed to load enrollments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const revoke = async () => {
    if (!revokeTarget) return
    setRevoking(true)
    try {
      await api.enrollments.remove(revokeTarget.id)
      toast.success('Access revoked')
      setRevokeTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setRevoking(false)
    }
  }

  return (
    <div>
      <AdminHeader
        title="Enrollments"
        description="Every active and pending course enrollment. Revoke access if a payment is reversed or an account needs to be suspended."
        icon="GraduationCap"
      />

      {loading ? (
        <PageLoader />
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon="GraduationCap"
          title="No enrollments yet"
          description="Enrollments appear here as soon as students join courses."
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden rounded-2xl border bg-card lg:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Enrolled</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrollments.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>
                        <p className="font-medium">{e.user?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{e.user?.email ?? ''}</p>
                      </TableCell>
                      <TableCell className="max-w-48 truncate">{e.course?.title ?? 'Deleted course'}</TableCell>
                      <TableCell>
                        <StatusPill status={e.status} />
                      </TableCell>
                      <TableCell>
                        <SourcePill source={e.source} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {typeof e.completedLessons === 'number' && typeof e.totalLessons === 'number'
                          ? `${e.completedLessons}/${e.totalLessons} lessons`
                          : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(e.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setRevokeTarget(e)}
                        >
                          <ShieldOff className="mr-1 h-4 w-4" /> Revoke
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {enrollments.map((e) => (
              <Card key={e.id} className="rounded-2xl border bg-card">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{e.user?.name ?? 'Unknown'}</p>
                      <p className="truncate text-xs text-muted-foreground">{e.user?.email ?? ''}</p>
                    </div>
                    <StatusPill status={e.status} />
                  </div>
                  <p className="truncate text-sm">{e.course?.title ?? 'Deleted course'}</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SourcePill source={e.source} />
                    {typeof e.completedLessons === 'number' && typeof e.totalLessons === 'number' ? (
                      <TagBadge>
                        {e.completedLessons}/{e.totalLessons} lessons
                      </TagBadge>
                    ) : null}
                    <TagBadge>{formatDate(e.createdAt)}</TagBadge>
                  </div>
                  <div className="flex justify-end border-t pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setRevokeTarget(e)}
                      disabled={revoking}
                    >
                      {revoking ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ShieldOff className="mr-1 h-4 w-4" />}
                      Revoke access
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke course access?"
        description={
          revokeTarget
            ? `${revokeTarget.user?.name ?? 'This student'} will lose access to "${revokeTarget.course?.title ?? 'this course'}" immediately.`
            : ''
        }
        confirmLabel="Revoke access"
        loading={revoking}
        onConfirm={() => revoke()}
      />
    </div>
  )
}
