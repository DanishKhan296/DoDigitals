'use client'

import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  Loader2,
  Lock,
  TriangleAlert,
  Users,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, formatDuration, formatPrice, PageLoader } from '@/components/shared/ui-bits'
import { navigateTo } from '@/hooks/use-hash-route'
import { api, ApiError } from '@/lib/client/api'
import { useSession } from '@/lib/client/session'
import { useSettings } from '@/lib/client/settings'
import type { CourseDetail, CourseWithCategory, LessonMeta, ModuleWithLessons } from '@/lib/types'
import { ImageOrThumb, LoadError, Reveal, useAsync } from './shared'
import { PaymentRequestDialog } from './payment-request-dialog'

// Loose check: render rich markdown only when the text actually uses markdown syntax.
const MARKDOWN_RE = /(^|\n)#{1,6}\s|\*\*|__|(^|\n)\s*[-*+]\s|\[[^\]]+\]\([^)]+\)|```/

export function CourseDetailPage({ idOrSlug }: { idOrSlug: string }) {
  const { settings } = useSettings()
  const { user } = useSession()
  const detail = useAsync(() => api.courses.get(idOrSlug), `course-detail:${idOrSlug}`)
  const related = useAsync(() => api.courses.list(), 'course-detail:related')
  const [payOpen, setPayOpen] = useState(false)

  const enrollFree = async (courseId: string) => {
    if (!user) {
      navigateTo('/login')
      return
    }
    try {
      await api.enrollments.enroll(courseId)
      toast.success('Enrolled! Starting your course...')
      navigateTo(`/learn/${courseId}`)
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.message ? err.message : 'Could not enroll right now. Please try again.'
      )
    }
  }

  if (detail.loading) return <PageLoader />

  if (detail.status === 404) {
    return (
      <div className="container-x section-y">
        <EmptyState
          icon="Search"
          title="Course not found"
          description="This course may have been unpublished or the link is incorrect."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" className="rounded-full" onClick={() => navigateTo('/courses')}>
                <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                Back to courses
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

  const data: CourseDetail = detail.data
  const { course, category, modules, stats } = data
  const enrollment = data.enrollment ?? null
  const hasAccess = enrollment?.status === 'active'
  const isPending = enrollment?.status === 'pending'
  const contentType = course.contentType ?? 'standard'

  const discount =
    course.comparePrice && course.comparePrice > course.price && course.price > 0
      ? Math.round(((course.comparePrice - course.price) / course.comparePrice) * 100)
      : null

  const relatedCourses: CourseWithCategory[] =
    course.categoryId && related.data
      ? related.data.courses
          .filter((c) => c.id !== course.id && c.categoryId === course.categoryId)
          .slice(0, 3)
      : []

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
          <button type="button" className="rounded-full px-2 py-1 transition hover:bg-muted hover:text-foreground" onClick={() => navigateTo('/courses')}>
            Courses
          </button>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="max-w-[12rem] truncate px-1 font-medium text-foreground sm:max-w-sm" aria-current="page">
            {course.title}
          </span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ── Left: main content ── */}
          <div className="min-w-0">
            <div className="overflow-hidden rounded-2xl border shadow-lg shadow-primary/10">
              <ImageOrThumb
                src={course.thumbnail}
                alt={course.title}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>

            <Reveal className="mt-6">
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{course.title}</h1>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {category ? <Badge variant="secondary">{category.name}</Badge> : null}
                <Badge variant="outline">{course.level}</Badge>
                <Badge variant="outline">{course.language}</Badge>
                {contentType === 'pdf' ? (
                  <Badge className="border border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300">PDF course</Badge>
                ) : contentType === 'video' ? (
                  <Badge className="border border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300">Video course</Badge>
                ) : null}
                {course.type === 'free' ? (
                  <Badge className="border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    Free
                  </Badge>
                ) : (
                  <Badge>{formatPrice(course.price, course.currency)}</Badge>
                )}
              </div>

              <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
                {course.shortDescription}
              </p>
            </Reveal>

            {/* What you'll learn */}
            {course.outcomes.length > 0 ? (
              <Reveal className="mt-8 rounded-2xl border bg-card p-6 sm:p-8">
                <h2 className="font-heading text-xl font-bold tracking-tight">{"What you'll learn"}</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="text-muted-foreground">{outcome}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ) : null}

            {/* Curriculum / course material */}
            {contentType !== 'standard' ? (
              <CourseMaterialCard course={course} hasAccess={hasAccess} />
            ) : (
            <Reveal className="mt-6 rounded-2xl border bg-card p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold tracking-tight">Curriculum</h2>
                <p className="text-sm text-muted-foreground">
                  {stats.modules} {stats.modules === 1 ? 'module' : 'modules'} · {stats.lessons}{' '}
                  {stats.lessons === 1 ? 'lesson' : 'lessons'}
                </p>
              </div>

              {modules.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                  The full curriculum will be published soon.
                </p>
              ) : (
                <Accordion
                  type="multiple"
                  defaultValue={modules.length > 0 ? [sortedModules(modules)[0].id] : []}
                  className="mt-4"
                >
                  {sortedModules(modules).map((module, mi) => (
                    <AccordionItem key={module.id} value={module.id}>
                      <AccordionTrigger className="rounded-lg px-2 text-left hover:no-underline">
                        <span className="flex items-baseline gap-3">
                          <span className="font-heading text-sm font-bold text-primary">
                            {String(mi + 1).padStart(2, '0')}
                          </span>
                          <span>
                            <span className="block text-sm font-semibold sm:text-base">{module.title}</span>
                            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                              {module.lessons.length} {module.lessons.length === 1 ? 'lesson' : 'lessons'}
                            </span>
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="px-2">
                        {module.description ? (
                          <p className="mb-2 text-sm text-muted-foreground">{module.description}</p>
                        ) : null}
                        <ul className="divide-y">
                          {sortedLessons(module).map((lesson) => (
                            <LessonRow key={lesson.id} lesson={lesson} />
                          ))}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </Reveal>
            )}

            {/* Requirements */}
            {course.requirements.length > 0 ? (
              <Reveal className="mt-6 rounded-2xl border bg-card p-6 sm:p-8">
                <h2 className="font-heading text-xl font-bold tracking-tight">Requirements</h2>
                <ul className="mt-5 space-y-2.5">
                  {course.requirements.map((req) => (
                    <li key={req} className="flex items-start gap-2.5 text-sm">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" aria-hidden="true" />
                      <span className="text-muted-foreground">{req}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ) : null}

            {/* Description */}
            {course.description ? (
              <Reveal className="mt-6 rounded-2xl border bg-card p-6 sm:p-8">
                <h2 className="font-heading text-xl font-bold tracking-tight">Course description</h2>
                <div className="mt-4 text-sm leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_h2]:mt-5 [&_h2]:font-heading [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-4 [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_p]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-foreground">
                  {MARKDOWN_RE.test(course.description) ? (
                    <ReactMarkdown>{course.description}</ReactMarkdown>
                  ) : (
                    <p className="whitespace-pre-wrap">{course.description}</p>
                  )}
                </div>
              </Reveal>
            ) : null}
          </div>

          {/* ── Right: sticky purchase card ── */}
          <aside className="h-fit lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border bg-card shadow-lg shadow-primary/10">
              <div className="border-b bg-muted/40 p-6">
                {course.type === 'free' ? (
                  <>
                    <p className="font-heading text-4xl font-bold tracking-tight">Free</p>
                    <p className="mt-1 text-sm text-muted-foreground">Full lifetime access</p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="font-heading text-4xl font-bold tracking-tight">
                        {formatPrice(course.price, course.currency)}
                      </p>
                      {course.comparePrice && course.comparePrice > course.price ? (
                        <p className="text-base text-muted-foreground line-through">
                          {formatPrice(course.comparePrice, course.currency)}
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
                  <StatRow icon={Users} label="Students enrolled" value={String(stats.students)} />
                  <StatRow icon={BookOpen} label="Lessons" value={String(stats.lessons)} />
                  <StatRow icon={Layers} label="Modules" value={String(stats.modules)} />
                  <StatRow icon={Clock} label="Duration" value={`${course.durationHours}h`} />
                </ul>

                {isPending ? (
                  <Alert className="mt-5 border-amber-500/40 bg-amber-500/10">
                    <TriangleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <AlertTitle>Request under review</AlertTitle>
                    <AlertDescription>
                      Your payment is being reviewed — the course unlocks as soon as it is approved.
                    </AlertDescription>
                  </Alert>
                ) : null}

                <div className="mt-6">
                  {hasAccess ? (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      onClick={() => navigateTo(`/learn/${course.id}`)}
                    >
                      Continue learning
                      <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : course.type === 'free' ? (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      onClick={() => void enrollFree(course.id)}
                    >
                      Enroll now — Free
                    </Button>
                  ) : !user ? (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      onClick={() => navigateTo('/login')}
                    >
                      Sign in to enroll
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-full"
                      onClick={() => setPayOpen(true)}
                      disabled={isPending}
                    >
                      {isPending ? 'Payment under review' : 'Request enrollment'}
                    </Button>
                  )}
                </div>

                {!hasAccess ? (
                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    {course.type === 'free'
                      ? 'Instant access — start learning right away.'
                      : 'Course unlocks after admin approval of your payment.'}
                  </p>
                ) : null}
              </div>
            </div>
          </aside>
        </div>

        {/* Related courses */}
        {relatedCourses.length > 0 ? (
          <section className="mt-14" aria-label="Related courses">
            <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">Related courses</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {relatedCourses.map((rc, i) => (
                <Reveal key={rc.id} delay={i * 0.05}>
                  <RelatedCard course={rc} />
                </Reveal>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* Payment dialog (paid courses, signed-in users) */}
      {course.type === 'paid' && user && !hasAccess ? (
        <PaymentRequestDialog
          open={payOpen}
          onOpenChange={setPayOpen}
          course={course}
          methods={settings.payments.methods}
          instructions={settings.payments.instructions}
          onSubmitted={() => navigateTo('/dashboard/payments')}
        />
      ) : null}
    </div>
  )
}

// ─── Helpers & sub-components ────────────────────────────────────────────────

/** Converts a YouTube/Vimeo watch URL into an embeddable player URL. */
function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`
  return null
}

/**
 * Course material card for PDF / video content-type courses. The material URL
 * is fetched through the entitlement-checked /api/courses/:id/content endpoint
 * at view time — public visitors only ever see a locked placeholder.
 */
function CourseMaterialCard({
  course,
  hasAccess,
}: {
  course: CourseDetail['course']
  hasAccess: boolean
}) {
  const isPdf = (course.contentType ?? 'standard') === 'pdf'
  const [opening, setOpening] = useState(false)
  const [linkUrl, setLinkUrl] = useState<string | null>(null)
  const [fileUrl, setFileUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!hasAccess) return
    let cancelled = false
    api.courses
      .contentUrl(course.id)
      .then((res) => {
        if (cancelled) return
        if (res.kind === 'link') setLinkUrl(res.url)
        else setFileUrl(res.url)
      })
      .catch(() => null)
    return () => {
      cancelled = true
    }
  }, [hasAccess, course.id])

  const openPdf = async () => {
    setOpening(true)
    try {
      const res = await api.courses.contentUrl(course.id)
      window.open(res.url, '_blank', 'noopener')
    } catch (err) {
      toast.error(err instanceof ApiError && err.message ? err.message : 'Could not open the course PDF.')
    } finally {
      setOpening(false)
    }
  }

  const embed = linkUrl ? embedUrl(linkUrl) : null

  return (
    <Reveal className="mt-6 rounded-2xl border bg-card p-6 sm:p-8">
      <h2 className="font-heading text-xl font-bold tracking-tight">
        {isPdf ? 'Course material' : 'Course video'}
      </h2>

      {isPdf ? (
        <div className="mt-5 flex flex-col gap-4 rounded-xl border bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-medium">{hasAccess && course.contentFileName ? course.contentFileName : 'Course PDF document'}</p>
              <p className="text-xs text-muted-foreground">
                {hasAccess ? 'Your complete course as a downloadable PDF.' : 'Enroll to download the complete course PDF.'}
              </p>
            </div>
          </div>
          {hasAccess ? (
            <Button className="rounded-full" disabled={opening} onClick={() => void openPdf()}>
              {opening ? <Loader2Spin /> : <FileText className="mr-1 h-4 w-4" aria-hidden="true" />}
              Open PDF
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Enroll to access
            </span>
          )}
        </div>
      ) : hasAccess ? (
        <div className="mt-5 overflow-hidden rounded-xl border bg-black">
          {linkUrl ? (
            embed ? (
              <div className="aspect-video w-full">
                <iframe
                  src={embed}
                  title="Course video"
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Your video is available here:{' '}
                <a href={linkUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                  open video link
                </a>
              </p>
            )
          ) : fileUrl ? (
            <video src={fileUrl} controls className="aspect-video w-full" preload="metadata">
              <track kind="captions" />
            </video>
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">Loading course video…</p>
          )}
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Video className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Enroll to watch the course video
          </p>
        </div>
      )}
    </Reveal>
  )
}

function Loader2Spin() {
  return <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
}

function sortedModules(modules: ModuleWithLessons[]): ModuleWithLessons[] {
  return [...modules].sort((a, b) => a.order - b.order)
}

function sortedLessons(module: ModuleWithLessons): LessonMeta[] {
  return [...module.lessons].sort((a, b) => a.order - b.order)
}

function StatRow({
  icon: IconCmp,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        <IconCmp className="h-4 w-4 text-primary" />
        {label}
      </span>
      <span className="font-semibold">{value}</span>
    </li>
  )
}

function LessonRow({ lesson }: { lesson: LessonMeta }) {
  const ContentIcon = lesson.contentType === 'video' ? Video : FileText
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <span className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ContentIcon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{lesson.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-2">
            {lesson.locked ? (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Locked
              </span>
            ) : null}
            {lesson.freePreview ? (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Free preview
              </span>
            ) : null}
          </span>
        </span>
      </span>
      <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatDuration(lesson.duration)}</span>
    </li>
  )
}

function RelatedCard({ course }: { course: CourseWithCategory }) {
  return (
    <button
      type="button"
      onClick={() => navigateTo(`/courses/${course.id}`)}
      className="group flex w-full items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
      aria-label={`View course: ${course.title}`}
    >
      <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
        <ImageOrThumb
          src={course.thumbnail}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          iconClassName="h-6 w-6"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block text-sm font-semibold leading-snug transition-colors group-hover:text-primary">
          {course.title}
        </span>
        <span className="mt-1.5 block text-xs text-muted-foreground">
          {course.level} · {course.type === 'free' ? 'Free' : formatPrice(course.price, course.currency)}
        </span>
      </span>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
        aria-hidden="true"
      />
    </button>
  )
}

// Skeleton shown briefly when switching between course detail pages.
export function CourseDetailSkeleton() {
  return (
    <div className="container-x py-10 sm:py-12" aria-hidden="true">
      <Skeleton className="h-5 w-64" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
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
