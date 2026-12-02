'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Download, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { api, ApiError } from '@/lib/client/api'
import { navigateTo } from '@/hooks/use-hash-route'
import { EmptyState, PageLoader, formatPrice, formatDate } from '@/components/shared/ui-bits'
import { Icon } from '@/components/shared/icon'
import type { SoftwareRequestWithRefs } from '@/lib/types'

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  approved: {
    label: 'Approved',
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

export default function MySoftware() {
  const [requests, setRequests] = useState<SoftwareRequestWithRefs[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const { requests: list } = await api.softwareRequests.list()
        if (!cancelled) setRequests(list)
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Something went wrong')
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [tick])

  const download = async (softwareId: string, kind: 'file' | 'guide') => {
    setDownloadingId(`${softwareId}:${kind}`)
    try {
      const url = kind === 'guide' ? await api.download.guide(softwareId) : await api.download.file(softwareId)
      const a = document.createElement('a')
      a.href = url
      a.target = '_blank'
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.message ? err.message : 'Could not start the download.'
      )
    } finally {
      setDownloadingId(null)
    }
  }

  function retry() {
    setError(null)
    setTick((t) => t + 1)
  }

  if (!requests && !error) return <PageLoader />

  if (error) {
    return (
      <EmptyState
        icon="Package"
        title="We could not load your software"
        description={error}
        action={
          <Button className="rounded-full" onClick={retry}>
            Try again
          </Button>
        }
      />
    )
  }

  const list = requests ?? []
  const approved = list.filter((r) => r.status === 'approved')
  const pending = list.filter((r) => r.status === 'pending')
  const rejected = list.filter((r) => r.status === 'rejected')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">My Software</h1>
        <p className="mt-1 text-muted-foreground">
          {list.length === 0
            ? 'Software you download or request will show up here.'
            : `${approved.length} unlocked · ${pending.length} under review · ${rejected.length} declined`}
        </p>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon="Package"
          title="No software yet"
          description="Visit the Software Store to download free tools or request premium products."
          action={
            <Button className="rounded-full" onClick={() => navigateTo('/software')}>
              Browse the Software Store <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Approved */}
          {approved.length > 0 ? (
            <section aria-label="Unlocked software">
              <h2 className="font-heading text-lg font-bold tracking-tight">Unlocked downloads</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {approved.map((r, index) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.04 }}
                  >
                    <Card className="h-full">
                      <CardContent className="flex h-full flex-col gap-4 p-5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <Icon name={r.software?.icon ?? 'Package'} className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-heading text-base font-semibold">
                              {r.software?.name ?? 'Removed product'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Approved on {formatDate(r.reviewedAt)}
                            </p>
                          </div>
                          <Badge className={STATUS_BADGE.approved.className + ' ml-auto shrink-0'}>
                            {STATUS_BADGE.approved.label}
                          </Badge>
                        </div>

                        <div className="mt-auto flex flex-wrap gap-2">
                          <Button
                            className="h-10 flex-1 rounded-full"
                            disabled={downloadingId === `${r.software?.id}:file`}
                            onClick={() => r.software && void download(r.software.id, 'file')}
                          >
                            {downloadingId === `${r.software?.id}:file` ? (
                              <>
                                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                                Preparing...
                              </>
                            ) : (
                              <>
                                <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                Download
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Pending */}
          {pending.length > 0 ? (
            <section aria-label="Requests under review">
              <h2 className="font-heading text-lg font-bold tracking-tight">Under review</h2>
              <div className="mt-3 space-y-3">
                {pending.map((r) => (
                  <Card key={r.id}>
                    <CardContent className="flex flex-wrap items-center gap-4 p-5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <Icon name={r.software?.icon ?? 'Package'} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{r.software?.name ?? 'Removed product'}</p>
                        <p className="text-xs text-muted-foreground">
                          Submitted {formatDate(r.createdAt)} · {r.method}
                          {r.amount ? ` · ${formatPrice(r.amount, r.currency)}` : ''}
                        </p>
                      </div>
                      <Badge className={STATUS_BADGE.pending.className}>{STATUS_BADGE.pending.label}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {/* Rejected */}
          {rejected.length > 0 ? (
            <section aria-label="Declined requests">
              <h2 className="font-heading text-lg font-bold tracking-tight">Declined requests</h2>
              <div className="mt-3 space-y-3">
                {rejected.map((r) => (
                  <Card key={r.id}>
                    <CardContent className="flex flex-wrap items-center gap-4 p-5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                        <Icon name={r.software?.icon ?? 'Package'} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{r.software?.name ?? 'Removed product'}</p>
                        <p className="text-xs text-muted-foreground">
                          Reviewed {formatDate(r.reviewedAt)}
                        </p>
                        {r.adminNote ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            <span className="font-medium">Note from the team:</span> {r.adminNote}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={STATUS_BADGE.rejected.className}>{STATUS_BADGE.rejected.label}</Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => navigateTo(`/software/${r.software?.id ?? ''}`)}
                        >
                          Retry
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        Installation guides and receipts are available inside each product page when provided.
      </p>
    </div>
  )
}
