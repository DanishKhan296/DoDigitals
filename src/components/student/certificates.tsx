'use client'

// Student — My Certificates: application status per course, and View/Download
// for issued certificates. Files are served through entitlement-checked,
// short-lived signed URLs.

import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Award, Download, Eye, FileText, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { api, ApiError } from '@/lib/client/api'
import { navigateTo } from '@/hooks/use-hash-route'
import { EmptyState, PageLoader, formatDate } from '@/components/shared/ui-bits'
import type { CertificateApplicationWithRefs, CertificateStatus } from '@/lib/types'

const STATUS_BADGE: Record<CertificateStatus, { label: string; className: string }> = {
  approved: {
    label: 'Issued',
    className: 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
  pending: {
    label: 'Under review',
    className: 'border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  },
  rejected: {
    label: 'Declined',
    className: 'border border-destructive/40 bg-destructive/10 text-destructive',
  },
}

function openSignedUrl(url: string, download = false) {
  const a = document.createElement('a')
  a.href = url
  if (download) a.download = ''
  a.target = '_blank'
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export default function Certificates() {
  const [applications, setApplications] = useState<CertificateApplicationWithRefs[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const { applications: list } = await api.certificates.mine()
      setApplications(list)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const access = async (application: CertificateApplicationWithRefs, download: boolean) => {
    setBusyId(application.id)
    try {
      const { url, fileName } = await api.certificates.fileUrl(application.id)
      openSignedUrl(url, download)
      if (download && fileName) {
        toast.success(`Downloading ${fileName}`)
      }
    } catch (err) {
      toast.error(err instanceof ApiError && err.message ? err.message : 'Could not open the certificate.')
    } finally {
      setBusyId(null)
    }
  }

  if (!applications && !error) return <PageLoader />

  if (error) {
    return (
      <EmptyState
        icon="Award"
        title="We could not load your certificates"
        description={error}
        action={
          <Button className="rounded-full" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
          </Button>
        }
      />
    )
  }

  const list = applications ?? []
  const issued = list.filter((a) => a.status === 'approved')
  const pending = list.filter((a) => a.status === 'pending')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">My Certificates</h1>
        <p className="mt-1 text-muted-foreground">
          {list.length === 0
            ? 'Complete a course and apply for its certificate — everything shows up here.'
            : `${issued.length} issued · ${pending.length} under review`}
        </p>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon="Award"
          title="No certificates yet"
          description="Finish all lessons of a course, then apply from My Courses or the course player. Once the team approves, your certificate appears here."
          action={
            <Button className="rounded-full" onClick={() => navigateTo('/dashboard/courses')}>
              Go to My Courses
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {list.map((application, i) => {
            const badge = STATUS_BADGE[application.status]
            const hasFile = Boolean(application.certificateUrl)
            return (
              <motion.div
                key={application.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
              >
                <Card className="rounded-2xl border bg-card transition hover:border-primary/30">
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Award className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-heading text-base font-bold">
                          {application.course?.title ?? 'Removed course'}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge className={badge.className}>{badge.label}</Badge>
                          {application.serial ? (
                            <span className="font-mono">{application.serial}</span>
                          ) : null}
                          <span>Applied {formatDate(application.createdAt)}</span>
                          {application.issuedAt ? (
                            <span>· Issued {formatDate(application.issuedAt)}</span>
                          ) : null}
                        </div>
                        {application.status === 'pending' ? (
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            Our team is reviewing your completion — certificates are usually issued within a few days.
                          </p>
                        ) : null}
                        {application.status === 'rejected' && application.adminNote ? (
                          <p className="mt-1.5 text-xs text-destructive">Team note: {application.adminNote}</p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                      {application.status === 'approved' ? (
                        hasFile ? (
                          <>
                            <Button
                              variant="outline"
                              className="min-h-11 rounded-full"
                              disabled={busyId === application.id}
                              onClick={() => void access(application, false)}
                            >
                              {busyId === application.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              )}
                              View
                            </Button>
                            <Button
                              className="min-h-11 rounded-full"
                              disabled={busyId === application.id}
                              onClick={() => void access(application, true)}
                            >
                              {busyId === application.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Download className="h-4 w-4" aria-hidden="true" />
                              )}
                              Download
                            </Button>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted px-3 py-1.5 text-xs text-muted-foreground">
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            Certificate file coming soon
                          </span>
                        )
                      ) : application.status === 'rejected' ? (
                        <Button
                          variant="outline"
                          className="min-h-11 rounded-full"
                          onClick={() => navigateTo('/dashboard/courses')}
                        >
                          Re-apply from My Courses
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-400">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          Awaiting review
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
