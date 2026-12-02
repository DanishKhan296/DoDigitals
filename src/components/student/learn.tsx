'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  List,
  Loader2,
  Lock,
  Users,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { api, ApiError } from '@/lib/client/api'
import { navigateTo } from '@/hooks/use-hash-route'
import { EmptyState, PageLoader, formatDuration, formatPrice } from '@/components/shared/ui-bits'
import type { CourseDetail, Lesson, LessonMeta, ModuleWithLessons } from '@/lib/types'
import { cn } from '@/lib/utils'
import CourseThumb from './course-thumb'

// ─── Helpers ─────────────────────────────────────────────────────────────────

interface FlatLesson {
  meta: LessonMeta
  moduleTitle: string
}

function flatten(detail: CourseDetail): FlatLesson[] {
  const out: FlatLesson[] = []
  for (const mod of [...detail.modules].sort((a, b) => a.order - b.order)) {
    for (const meta of [...mod.lessons].sort((a, b) => a.order - b.order)) {
      out.push({ meta, moduleTitle: mod.title })
    }
  }
  return out
}

const MARKDOWN_CLASSES = [
  'max-w-none text-[15px] leading-7',
  '[&_h1]:mb-3 [&_h1]:mt-8 [&_h1]:font-heading [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:tracking-tight',
  '[&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight',
  '[&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold',
  '[&_h4]:mt-5 [&_h4]:font-semibold',
  '[&_p]:my-3 [&_p]:text-muted-foreground',
  '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5',
  '[&_li]:my-1 [&_li]:text-muted-foreground [&_li]:marker:text-primary',
  '[&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 [&_a:hover]:underline',
  '[&_strong]:font-semibold [&_strong]:text-foreground',
  '[&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px]',
  '[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-[13px]',
  '[&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground',
  '[&_img]:my-4 [&_img]:rounded-xl [&_img]:border',
  '[&_hr]:my-6 [&_hr]:border-border',
].join(' ')

// ─── Curriculum (shared by desktop sidebar and mobile Sheet) ─────────────────

function CurriculumList({
  modules,
  selectedLessonId,
  completedIds,
  openModules,
  onOpenChange,
  onSelect,
  className,
}: {
  modules: ModuleWithLessons[]
  selectedLessonId: string | null
  completedIds: Set<string>
  openModules: string[]
  onOpenChange: (open: string[]) => void
  onSelect: (lessonId: string) => void
  className?: string
}) {
  return (
    <div className={cn('scrollbar-thin overflow-y-auto', className)}>
      <Accordion
        type="multiple"
        value={openModules}
        onValueChange={onOpenChange}
        className="px-2 pb-3"
      >
        {modules.map((mod) => (
          <AccordionItem key={mod.id} value={mod.id} className="border-none">
            <AccordionTrigger className="rounded-lg px-2.5 py-3 text-left text-sm font-semibold hover:no-underline">
              <span className="min-w-0">
                <span className="block truncate">{mod.title}</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {mod.lessons.length} lesson{mod.lessons.length === 1 ? '' : 's'}
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="pt-0">
              <div className="space-y-0.5">
                {[...mod.lessons]
                  .sort((a, b) => a.order - b.order)
                  .map((meta) => {
                    const selected = meta.id === selectedLessonId
                    const completed = completedIds.has(meta.id)
                    return (
                      <button
                        key={meta.id}
                        type="button"
                        disabled={meta.locked}
                        onClick={() => onSelect(meta.id)}
                        aria-current={selected ? 'true' : undefined}
                        aria-label={meta.locked ? `${meta.title} (locked)` : `Open lesson ${meta.title}`}
                        className={cn(
                          'flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                          selected ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-muted',
                          meta.locked && 'cursor-not-allowed opacity-60'
                        )}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                        )}
                        <span className="min-w-0 flex-1 truncate">{meta.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {formatDuration(meta.duration)}
                        </span>
                        {meta.locked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        ) : null}
                      </button>
                    )
                  })}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}

// ─── Locked lesson overlay ───────────────────────────────────────────────────

function LockedNotice() {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/30 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Lock className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-heading text-lg font-bold">This lesson is locked</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        You do not have access to this lesson yet. If you recently requested access, give the team a
        moment to review it.
      </p>
    </div>
  )
}

// ─── Access gate (not enrolled / payment pending) ────────────────────────────

function AccessGate({
  detail,
  enrolling,
  onEnroll,
}: {
  detail: CourseDetail
  enrolling: boolean
  onEnroll: () => void
}) {
  const { course, category, stats } = detail
  const pending = detail.enrollment?.status === 'pending'

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card className="overflow-hidden rounded-2xl border bg-card shadow-lg shadow-primary/10">
          <CourseThumb src={course.thumbnail} alt={course.title} className="aspect-video w-full" />
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={course.type === 'free' ? 'secondary' : 'default'}>
                {course.type === 'free' ? 'FREE' : formatPrice(course.price, course.currency)}
              </Badge>
              <Badge variant="outline">{course.level}</Badge>
              {category ? <Badge variant="outline">{category.name}</Badge> : null}
            </div>

            <h1 className="font-heading text-2xl font-bold tracking-tight">{course.title}</h1>
            <p className="text-muted-foreground">{course.shortDescription}</p>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" aria-hidden="true" /> {stats.students} students
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" aria-hidden="true" /> {stats.lessons} lessons
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-4 w-4" aria-hidden="true" /> {stats.modules} modules
              </span>
            </div>

            <Separator />

            {pending ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <div className="text-sm">
                    <p className="font-medium text-amber-700 dark:text-amber-400">
                      Payment pending — awaiting review
                    </p>
                    <p className="mt-1 text-amber-700/80 dark:text-amber-400/80">
                      Your access request has been received. We usually review payments within 24 hours.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="w-full rounded-full"
                  onClick={() => navigateTo('/dashboard/payments')}
                >
                  View payment status
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <Alert>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <AlertTitle>You are not enrolled yet</AlertTitle>
                  <AlertDescription>
                    {course.type === 'free'
                      ? 'Enroll for free to unlock every lesson of this course instantly.'
                      : 'Request access from the course page — your payment is reviewed within 24 hours.'}
                  </AlertDescription>
                </Alert>

                {course.type === 'free' ? (
                  <Button
                    size="lg"
                    className="h-11 w-full rounded-full"
                    onClick={onEnroll}
                    disabled={enrolling}
                  >
                    {enrolling ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    )}
                    Enroll now — Free
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-11 w-full rounded-full"
                    onClick={() => navigateTo(`/courses/${course.id}`)}
                  >
                    Go to course page to request access
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

// ─── Course player ───────────────────────────────────────────────────────────

export default function LearnView({ courseId }: { courseId: string }) {
  const [detail, setDetail] = useState<CourseDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [tick, setTick] = useState(0)

  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set())
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [lessonError, setLessonError] = useState<{ id: string; error: ApiError } | null>(null)
  const [lessonTick, setLessonTick] = useState(0)

  const [marking, setMarking] = useState(false)
  const [enrolling, setEnrolling] = useState(false)
  const [openModules, setOpenModules] = useState<string[]>([])
  const [sheetOpen, setSheetOpen] = useState(false)

  // Derived curriculum data
  const flat = useMemo(() => (detail ? flatten(detail) : []), [detail])
  const modules = useMemo(
    () => (detail ? [...detail.modules].sort((a, b) => a.order - b.order) : []),
    [detail]
  )
  const navigable = useMemo(() => flat.filter((f) => !f.meta.locked), [flat])
  const selectedFlat = useMemo(
    () => flat.find((f) => f.meta.id === selectedLessonId) ?? null,
    [flat, selectedLessonId]
  )

  const navIndex = navigable.findIndex((f) => f.meta.id === selectedLessonId)
  const prevLesson = navIndex > 0 ? navigable[navIndex - 1] : null
  const nextLesson = navIndex >= 0 && navIndex < navigable.length - 1 ? navigable[navIndex + 1] : null

  // Load the course detail; all state updates happen after the await boundary
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const d = await api.courses.get(courseId)
        if (cancelled) return
        setDetail(d)
        setCompletedIds(new Set(d.completedLessonIds ?? []))
        const flatList = flatten(d)
        const unlocked = flatList.filter((f) => !f.meta.locked)
        const firstIncomplete =
          unlocked.find((f) => !(d.completedLessonIds ?? []).includes(f.meta.id)) ??
          unlocked[0] ??
          flatList[0] ??
          null
        setSelectedLessonId(firstIncomplete ? firstIncomplete.meta.id : null)
        setOpenModules(firstIncomplete ? [firstIncomplete.meta.moduleId] : [])
        setError(null)
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err : new ApiError(0, 'Something went wrong'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [courseId, tick])

  // Fetch the full lesson whenever the selection changes
  useEffect(() => {
    if (!selectedLessonId) return
    let cancelled = false
    api.lessons
      .get(selectedLessonId)
      .then(({ lesson: full }) => {
        if (!cancelled) setLesson(full)
      })
      .catch((err) => {
        if (!cancelled) {
          setLessonError({
            id: selectedLessonId,
            error: err instanceof ApiError ? err : new ApiError(0, 'Something went wrong'),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [selectedLessonId, lessonTick])

  // Derived lesson view state (keeps effects free of synchronous setState)
  const currentLesson = lesson && lesson.id === selectedLessonId ? lesson : null
  const currentLessonError = lessonError && lessonError.id === selectedLessonId ? lessonError.error : null
  const lessonLoading = Boolean(selectedLessonId) && !currentLesson && !currentLessonError

  const totalCount = flat.length
  const doneCount = useMemo(
    () => flat.filter((f) => completedIds.has(f.meta.id)).length,
    [flat, completedIds]
  )
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0

  function reload() {
    setLoading(true)
    setTick((t) => t + 1)
  }

  const [certBusy, setCertBusy] = useState(false)
  const applyCertificate = useCallback(async () => {
    if (!detail) return
    setCertBusy(true)
    try {
      await api.certificates.apply(detail.course.id)
      toast.success('Certificate request submitted — track it in My Certificates.')
    } catch (err) {
      toast.error(err instanceof ApiError && err.message ? err.message : 'Could not submit the request.')
    } finally {
      setCertBusy(false)
    }
  }, [detail])

  const selectLesson = useCallback(
    (id: string) => {
      setSelectedLessonId(id)
      const target = flat.find((f) => f.meta.id === id)
      if (target) {
        const moduleId = target.meta.moduleId
        setOpenModules((open) => (open.includes(moduleId) ? open : [...open, moduleId]))
      }
      setSheetOpen(false)
    },
    [flat]
  )

  function retryLesson() {
    setLessonError(null)
    setLessonTick((t) => t + 1)
  }

  async function toggleComplete() {
    if (!currentLesson || marking) return
    const nextCompleted = !completedIds.has(currentLesson.id)
    setMarking(true)
    try {
      await api.progress.set(currentLesson.id, nextCompleted)
      setCompletedIds((prevSet) => {
        const next = new Set(prevSet)
        if (nextCompleted) next.add(currentLesson.id)
        else next.delete(currentLesson.id)
        return next
      })
      toast.success(nextCompleted ? 'Lesson completed' : 'Marked as incomplete', {
        description: currentLesson.title,
      })
      if (nextCompleted) {
        const idx = navigable.findIndex((f) => f.meta.id === currentLesson.id)
        const next = navigable[idx + 1]
        if (next) selectLesson(next.meta.id)
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong')
    } finally {
      setMarking(false)
    }
  }

  async function enroll() {
    if (!detail || enrolling) return
    setEnrolling(true)
    try {
      const { alreadyEnrolled } = await api.enrollments.enroll(detail.course.id)
      toast.success(
        alreadyEnrolled
          ? 'You are already enrolled in this course.'
          : 'Enrolled successfully — happy learning!'
      )
      reload()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong')
    } finally {
      setEnrolling(false)
    }
  }

  // ── Render ──

  if (loading) return <PageLoader />

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon="Sparkles"
          title="We could not load this course"
          description={error.message}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button className="rounded-full" onClick={reload}>
                Try again
              </Button>
              <Button variant="outline" className="rounded-full" onClick={() => navigateTo('/dashboard')}>
                Back to dashboard
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  if (!detail) return null

  if (detail.enrollment?.status !== 'active') {
    return <AccessGate detail={detail} enrolling={enrolling} onEnroll={() => void enroll()} />
  }

  // PDF / video courses deliver a single file or link instead of a lesson-based
  // curriculum — render the dedicated player.
  const contentType = detail.course.contentType ?? 'standard'
  if (contentType !== 'standard') {
    return <ContentPlayer course={detail.course} />
  }

  const isCompleted = currentLesson ? completedIds.has(currentLesson.id) : false

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:py-8">
      {/* Desktop curriculum sidebar */}
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-20 overflow-hidden rounded-2xl border bg-card shadow-lg shadow-primary/10">
          <div className="border-b p-4">
            <h2 className="line-clamp-2 font-heading text-base font-bold leading-snug tracking-tight">
              {detail.course.title}
            </h2>
            <div className="mt-3 space-y-1.5">
              <Progress value={percent} aria-label={`${percent}% course progress`} />
              <p className="text-xs text-muted-foreground">
                {doneCount} of {totalCount} lessons completed · {percent}%
              </p>
              {totalCount > 0 && percent >= 100 ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 w-full rounded-full border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300"
                  disabled={certBusy}
                  onClick={() => void applyCertificate()}
                >
                  {certBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Award className="h-4 w-4" aria-hidden="true" />
                  )}
                  Get your certificate
                </Button>
              ) : null}
            </div>
          </div>
          <CurriculumList
            modules={modules}
            selectedLessonId={selectedLessonId}
            completedIds={completedIds}
            openModules={openModules}
            onOpenChange={setOpenModules}
            onSelect={selectLesson}
            className="max-h-[calc(100vh-20rem)]"
          />
        </div>
      </aside>

      {/* Main area */}
      <div className="min-w-0 flex-1">
        {/* Mobile curriculum sheet */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="mb-4 min-h-11 rounded-full lg:hidden">
              <List className="h-4 w-4" aria-hidden="true" />
              Curriculum · {doneCount}/{totalCount}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 gap-0 p-0">
            <SheetHeader className="border-b p-4">
              <SheetTitle className="font-heading text-base font-bold tracking-tight">
                {detail.course.title}
              </SheetTitle>
              <div className="mt-2 space-y-1.5">
                <Progress value={percent} aria-label={`${percent}% course progress`} />
                <p className="text-xs text-muted-foreground">
                  {doneCount} of {totalCount} lessons completed · {percent}%
                </p>
              </div>
            </SheetHeader>
            <CurriculumList
              modules={modules}
              selectedLessonId={selectedLessonId}
              completedIds={completedIds}
              openModules={openModules}
              onOpenChange={setOpenModules}
              onSelect={selectLesson}
              className="max-h-[calc(100vh-12rem)]"
            />
          </SheetContent>
        </Sheet>

        {selectedFlat ? (
          <>
            {/* Lesson header */}
            <header className="mb-4">
              <p className="text-sm text-muted-foreground">{selectedFlat.moduleTitle}</p>
              <h1 className="mt-1 font-heading text-xl font-bold tracking-tight sm:text-2xl">
                {selectedFlat.meta.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="gap-1">
                  {selectedFlat.meta.contentType === 'video' ? (
                    <Video className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3 w-3" aria-hidden="true" />
                  )}
                  {selectedFlat.meta.contentType === 'video' ? 'Video lesson' : 'Reading'}
                </Badge>
                {typeof selectedFlat.meta.duration === 'number' && selectedFlat.meta.duration > 0 ? (
                  <Badge variant="outline" className="gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatDuration(selectedFlat.meta.duration)}
                  </Badge>
                ) : null}
                {selectedFlat.meta.freePreview ? <Badge variant="outline">Free preview</Badge> : null}
              </div>
            </header>

            {/* Lesson body */}
            <motion.div
              key={selectedFlat.meta.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {lessonLoading ? (
                <div
                  className="flex min-h-[280px] items-center justify-center rounded-2xl border bg-muted/30"
                  role="status"
                  aria-label="Loading lesson"
                >
                  <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
                </div>
              ) : currentLessonError ? (
                currentLessonError.status === 403 ? (
                  <LockedNotice />
                ) : (
                  <EmptyState
                    icon="Sparkles"
                    title="Could not load this lesson"
                    description={currentLessonError.message}
                    action={
                      <Button variant="outline" className="rounded-full" onClick={retryLesson}>
                        Try again
                      </Button>
                    }
                  />
                )
              ) : currentLesson ? (
                <>
                  {currentLesson.contentType === 'video' ? (
                    currentLesson.videoUrl ? (
                      <video
                        key={currentLesson.id}
                        controls
                        controlsList="nodownload"
                        preload="metadata"
                        poster={detail.course.thumbnail || undefined}
                        src={currentLesson.videoUrl}
                        className="aspect-video w-full rounded-2xl bg-black shadow-lg shadow-primary/10"
                      >
                        Your browser does not support HTML5 video.
                      </video>
                    ) : (
                      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/30 px-6 text-center">
                        <Video className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                        <p className="mt-3 text-sm text-muted-foreground">
                          The video for this lesson will appear here soon.
                        </p>
                      </div>
                    )
                  ) : (
                    <div className={MARKDOWN_CLASSES}>
                      {currentLesson.content ? (
                        <ReactMarkdown>{currentLesson.content}</ReactMarkdown>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          This lesson has no written content yet.
                        </p>
                      )}
                    </div>
                  )}

                  {currentLesson.resourceName && currentLesson.resourceUrl ? (
                    <div className="mt-6">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Lesson resource
                      </p>
                      <Button asChild variant="outline" className="rounded-full">
                        <a
                          href={currentLesson.resourceUrl}
                          download
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Download resource: ${currentLesson.resourceName}`}
                        >
                          <FileText className="h-4 w-4" aria-hidden="true" />
                          {currentLesson.resourceName}
                        </a>
                      </Button>
                    </div>
                  ) : null}
                </>
              ) : (
                <EmptyState
                  icon="GraduationCap"
                  title="Select a lesson to start learning"
                  description="Pick any unlocked lesson from the curriculum."
                />
              )}
            </motion.div>

            {/* Mark complete + navigation */}
            <div className="mt-6 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                variant="outline"
                className="rounded-full"
                disabled={!prevLesson}
                onClick={() => prevLesson && selectLesson(prevLesson.meta.id)}
                aria-label="Previous lesson"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
              </Button>

              <Button
                variant={isCompleted ? 'outline' : 'default'}
                className="rounded-full"
                onClick={() => void toggleComplete()}
                disabled={marking || lessonLoading || Boolean(currentLessonError) || !currentLesson}
                aria-label={isCompleted ? 'Mark lesson as incomplete' : 'Mark lesson as complete'}
              >
                {marking ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2
                    className={cn('h-4 w-4', isCompleted && 'text-emerald-500')}
                    aria-hidden="true"
                  />
                )}
                {isCompleted ? 'Completed' : 'Mark as complete'}
              </Button>

              <Button
                variant="outline"
                className="rounded-full"
                disabled={!nextLesson}
                onClick={() => nextLesson && selectLesson(nextLesson.meta.id)}
                aria-label="Next lesson"
              >
                Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </>
        ) : (
          <EmptyState
            icon="GraduationCap"
            title="No lessons available yet"
            description="This course has no published lessons. Check back soon."
          />
        )}
      </div>
    </div>
  )
}

// ─── PDF / Video course player ────────────────────────────────────────────────

/** Converts a YouTube/Vimeo watch URL into an embeddable player URL. */
function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`
  return null
}

function ContentPlayer({ course }: { course: CourseDetail['course'] }) {
  const isPdf = (course.contentType ?? 'standard') === 'pdf'
  const [linkUrl, setLinkUrl] = useState<string | null>(null)
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.courses
      .contentUrl(course.id)
      .then((res) => {
        if (cancelled) return
        if (res.kind === 'link') setLinkUrl(res.url)
        else setFileUrl(res.url)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [course.id])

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
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Button variant="outline" className="rounded-full" onClick={() => navigateTo('/dashboard/courses')}>
          <ArrowRight className="mr-1 h-4 w-4 rotate-180" aria-hidden="true" /> My Courses
        </Button>
        <Badge variant="outline" className="gap-1">
          {isPdf ? <FileText className="h-3 w-3" aria-hidden="true" /> : <Video className="h-3 w-3" aria-hidden="true" />}
          {isPdf ? 'PDF course' : 'Video course'}
        </Badge>
      </div>

      <Card className="overflow-hidden rounded-2xl border bg-card">
        <CardContent className="p-0">
          <div className="border-b bg-muted/40 p-5">
            <h1 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">{course.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {isPdf ? 'Your complete course is available as a PDF below.' : 'Watch your course video below.'}
            </p>
          </div>

          <div className="p-5">
            {failed ? (
              <EmptyState
                icon="Sparkles"
                title="Course material is not ready yet"
                description="The instructor has not attached the course file yet. Please check back soon."
              />
            ) : isPdf ? (
              <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed bg-muted/30 px-6 py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <FileText className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="font-medium">{course.contentFileName ?? 'Course PDF document'}</p>
                <Button className="rounded-full" disabled={opening} onClick={() => void openPdf()}>
                  {opening ? (
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText className="mr-1 h-4 w-4" aria-hidden="true" />
                  )}
                  Open PDF
                </Button>
              </div>
            ) : linkUrl ? (
              embed ? (
                <div className="overflow-hidden rounded-xl bg-black">
                  <iframe
                    src={embed}
                    title="Course video"
                    className="aspect-video w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-12 text-center">
                  <p className="text-sm text-muted-foreground">Your video is available here:</p>
                  <a
                    href={linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block font-medium text-primary underline"
                  >
                    {linkUrl}
                  </a>
                </div>
              )
            ) : fileUrl ? (
              <div className="overflow-hidden rounded-xl bg-black">
                <video src={fileUrl} controls className="aspect-video w-full" preload="metadata">
                  <track kind="captions" />
                </video>
              </div>
            ) : (
              <div className="flex min-h-[240px] items-center justify-center" role="status" aria-label="Loading course material">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
