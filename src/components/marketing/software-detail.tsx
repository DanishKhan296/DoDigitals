'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  TriangleAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, formatPrice, PageLoader } from '@/components/shared/ui-bits'
import { Icon } from '@/components/shared/icon'
import { navigateTo } from '@/hooks/use-hash-route'
import { api, ApiError } from '@/lib/client/api'
import { useSession } from '@/lib/client/session'
import { useSettings } from '@/lib/client/settings'
import type { SoftwareWithCategory } from '@/lib/types'
import { LoadError, Reveal, useAsync } from './shared'
import { SoftwareRequestDialog } from './software-request-dialog'

// Loose check: render rich markdown only when the text actually uses markdown syntax.
const MARKDOWN_RE = /(^|\n)#{1,6}\s|\*\*|__|(^|\n)\s*[-*+]\s|\[[^\]]+\]\([^)]+\)|```/

interface DetailData {
  software: SoftwareWithCategory
  requestStatus?: 'none' | 'pending' | 'approved' | 'rejected'
  canDownload?: boolean
}

export function SoftwareDetailPage({ idOrSlug }: { idOrSlug: string }) {
  const { settings } = useSettings()
  const { user } = useSession()
  const detail = useAsync(() => api.software.get(idOrSlug), `software-detail:${idOrSlug}`)
  const [requestOpen, setRequestOpen] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const triggerDownload = async (kind: 'file' | 'guide') => {
    if (!detail.data) return
    if (!user) {
      toast.info('Please sign in to download this software.')
      navigateTo('/login')
      return
    }
    setDownloading(true)
    try {
      const url = kind === 'guide' ? await api.download.guide(detail.data.software.id) : await api.download.file(detail.data.software.id)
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
      setDownloading(false)
    }
  }

  if (detail.loading) return <PageLoader />

  if (detail.status === 404) {
    return (
      <div className="container-x section-y">
        <EmptyState
          icon="Package"
          title="Software not found"
          description="This product may have been unpublished or the link is incorrect."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" className="rounded-full" onClick={() => navigateTo('/software')}>
                <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                Back to store
              </Button>
              <Button className="rounded-full" onClick={() => navigateTo('/')}>
                Back to Home
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  if (detail.error || !detail.data) {
    return (
      <div className="container-x section-y">
        <LoadError message={detail.error ?? undefined} onRetry={detail.retry} />
      </div>
    )
  }

  const data: DetailData = detail.data
  const software = data.software
  const requestStatus = data.requestStatus ?? 'none'
  const canDownload = Boolean(data.canDownload)
  const hasFile = Boolean(software.fileUrl)
  const hasGuide = Boolean(software.guideUrl)

  const discount =
    software.comparePrice && software.comparePrice > software.price && software.price > 0
      ? Math.round(((software.comparePrice - software.price) / software.comparePrice) * 100)
      : null

  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-72 w-96 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="container-x relative py-10 sm:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <button type="button" className="rounded-full px-2 py-1 transition hover:bg-muted hover:text-foreground" onClick={() => navigateTo('/')}>
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <button type="button" className="rounded-full px-2 py-1 transition hover:bg-muted hover:text-foreground" onClick={() => navigateTo('/software')}>
            Software
          </button>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="max-w-[12rem] truncate px-1 font-medium text-foreground sm:max-w-sm" aria-current="page">
            {software.name}
          </span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ── Left: main content ── */}
          <div className="min-w-0">
            <div className="relative flex aspect-[16/8] items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/20 via-primary/8 to-transparent shadow-lg shadow-primary/10">
              {software.image ? (
                <img src={software.image} alt={software.name} className="absolute inset-0 h-full w-full object-cover" />
              ) : software.icon ? (
                <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-primary/10 text-primary">
                  <Icon name={software.icon} className="h-12 w-12" />
                </span>
              ) : (
                <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-primary/10 text-primary">
                  <Download className="h-12 w-12" aria-hidden="true" />
                </span>
              )}
            </div>

            <Reveal className="mt-6">
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{software.name}</h1>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {software.category ? <Badge variant="secondary">{software.category.name}</Badge> : null}
                {software.version ? <Badge variant="outline">Version {software.version}</Badge> : null}
                {software.type === 'free' ? (
                  <Badge className="border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    Free
                  </Badge>
                ) : (
                  <Badge>{formatPrice(software.price, software.currency)}</Badge>
                )}
                {software.featured ? (
                  <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                    Featured
                  </Badge>
                ) : null}
              </div>

              <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
                {software.shortDescription}
              </p>
            </Reveal>

            {/* What's included */}
            {software.features.length > 0 ? (
              <Reveal className="mt-8 rounded-2xl border bg-card p-6 sm:p-8">
                <h2 className="font-heading text-xl font-bold tracking-tight">What is included</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {software.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ) : null}

            {/* Requirements */}
            {software.requirements.length > 0 ? (
              <Reveal className="mt-6 rounded-2xl border bg-card p-6 sm:p-8">
                <h2 className="font-heading text-xl font-bold tracking-tight">Requirements</h2>
                <ul className="mt-5 space-y-2.5">
                  {software.requirements.map((req) => (
                    <li key={req} className="flex items-start gap-2.5 text-sm">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" aria-hidden="true" />
                      <span className="text-muted-foreground">{req}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ) : null}

            {/* Description */}
            {software.description ? (
              <Reveal className="mt-6 rounded-2xl border bg-card p-6 sm:p-8">
                <h2 className="font-heading text-xl font-bold tracking-tight">About this software</h2>
                <div className="mt-4 text-sm leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_h2]:mt-5 [&_h2]:font-heading [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-4 [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_p]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-foreground">
                  {MARKDOWN_RE.test(software.description) ? (
                    <ReactMarkdown>{software.description}</ReactMarkdown>
                  ) : (
                    <p className="whitespace-pre-wrap">{software.description}</p>
                  )}
                </div>
              </Reveal>
            ) : null}

            {/* Installation guide */}
            {hasGuide ? (
              <Reveal className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-6 sm:p-8">
                <div className="flex items-center gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-heading text-base font-bold tracking-tight">Installation guide</h2>
                    <p className="text-sm text-muted-foreground">
                      {software.guideName || 'Step-by-step setup instructions for this product.'}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => void triggerDownload('guide')}
                  disabled={downloading}
                >
                  <FileText className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Open guide
                </Button>
              </Reveal>
            ) : null}
          </div>

          {/* ── Right: sticky purchase card ── */}
          <aside className="h-fit lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border bg-card shadow-lg shadow-primary/10">
              <div className="border-b bg-muted/40 p-6">
                {software.type === 'free' ? (
                  <>
                    <p className="font-heading text-4xl font-bold tracking-tight">Free</p>
                    <p className="mt-1 text-sm text-muted-foreground">Instant download after sign-in</p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="font-heading text-4xl font-bold tracking-tight">
                        {formatPrice(software.price, software.currency)}
                      </p>
                      {software.comparePrice && software.comparePrice > software.price ? (
                        <p className="text-base text-muted-foreground line-through">
                          {formatPrice(software.comparePrice, software.currency)}
                        </p>
                      ) : null}
                      {discount ? (
                        <Badge className="border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          Save {discount}%
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">One-time payment · lifetime access</p>
                  </>
                )}
              </div>

              <div className="p-6">
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Download className="h-4 w-4 text-primary" />
                      Downloads
                    </span>
                    <span className="font-semibold">{software.downloads ?? 0}</span>
                  </li>
                  {software.version ? (
                    <li className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-muted-foreground">
                        <Icon name="Sparkles" className="h-4 w-4 text-primary" />
                        Version
                      </span>
                      <span className="font-semibold">{software.version}</span>
                    </li>
                  ) : null}
                  {software.fileName ? (
                    <li className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-muted-foreground">
                        <FileText className="h-4 w-4 text-primary" />
                        File
                      </span>
                      <span className="max-w-[10rem] truncate font-semibold">{software.fileName}</span>
                    </li>
                  ) : null}
                </ul>

                {software.type === 'paid' && requestStatus === 'pending' ? (
                  <Alert className="mt-5 border-amber-500/40 bg-amber-500/10">
                    <TriangleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <AlertTitle>Request under review</AlertTitle>
                    <AlertDescription>
                      Your purchase request is being reviewed — the download unlocks as soon as it is approved.
                    </AlertDescription>
                  </Alert>
                ) : null}

                {software.type === 'paid' && requestStatus === 'rejected' ? (
                  <Alert className="mt-5 border-destructive/40 bg-destructive/10">
                    <TriangleAlert className="h-4 w-4 text-destructive" />
                    <AlertTitle>Request declined</AlertTitle>
                    <AlertDescription>
                      You can submit a new purchase request, or contact us for help.
                    </AlertDescription>
                  </Alert>
                ) : null}

                <div className="mt-6 space-y-3">
                  {software.type === 'free' ? (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      disabled={!hasFile || downloading}
                      onClick={() => void triggerDownload('file')}
                    >
                      <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      {downloading ? 'Preparing download...' : 'Download now — Free'}
                    </Button>
                  ) : canDownload ? (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      disabled={!hasFile || downloading}
                      onClick={() => void triggerDownload('file')}
                    >
                      <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      {downloading ? 'Preparing download...' : 'Download now'}
                    </Button>
                  ) : !user ? (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      onClick={() => navigateTo('/login')}
                    >
                      Sign in to request access
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      onClick={() => setRequestOpen(true)}
                      disabled={requestStatus === 'pending'}
                    >
                      {requestStatus === 'pending' ? 'Request under review' : 'Request access'}
                    </Button>
                  )}

                  {!hasFile ? (
                    <p className="text-center text-xs text-muted-foreground">
                      The download file for this product is being prepared.
                    </p>
                  ) : null}
                </div>

                {software.type === 'paid' && !canDownload ? (
                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    Unlock after admin approval of your purchase request — usually within 24 hours.
                  </p>
                ) : null}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Purchase dialog (paid software, signed-in users) */}
      {software.type === 'paid' && user && !canDownload ? (
        <SoftwareRequestDialog
          open={requestOpen}
          onOpenChange={setRequestOpen}
          software={software}
          methods={settings.payments.methods}
          instructions={settings.payments.instructions.replace('course', 'software')}
          onSubmitted={() => detail.retry()}
        />
      ) : null}
    </div>
  )
}

// Skeleton shown briefly when switching between software detail pages.
export function SoftwareDetailSkeleton() {
  return (
    <div className="container-x py-10 sm:py-12" aria-hidden="true">
      <Skeleton className="h-5 w-64" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Skeleton className="aspect-[16/8] w-full rounded-2xl" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    </div>
  )
}
