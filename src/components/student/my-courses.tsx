'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Award, Clock, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api, ApiError } from '@/lib/client/api'
import { navigateTo } from '@/hooks/use-hash-route'
import { EmptyState, PageLoader, formatPrice } from '@/components/shared/ui-bits'
import type { CertificateApplicationWithRefs, Course, Enrollment } from '@/lib/types'
import CourseThumb from './course-thumb'

type MyEnrollment = Enrollment & {
  course?: Course | null
  completedLessons?: number
  totalLessons?: number
}

export default function MyCourses() {
  const [enrollments, setEnrollments] = useState<MyEnrollment[] | null>(null)
  const [certApps, setCertApps] = useState<CertificateApplicationWithRefs[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const [applyTarget, setApplyTarget] = useState<MyEnrollment | null>(null)
  const [applyNote, setApplyNote] = useState('')
  const [applying, setApplying] = useState(false)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const [{ enrollments: list }, certs] = await Promise.all([
          api.enrollments.list(),
          api.certificates.mine().catch(() => ({ applications: [] as CertificateApplicationWithRefs[] })),
        ])
        if (!cancelled) {
          setEnrollments(list)
          setCertApps(certs.applications)
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Something went wrong')
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [tick])

  async function submitApplication() {
    if (!applyTarget) return
    setApplying(true)
    try {
      await api.certificates.apply(applyTarget.courseId, applyNote.trim() || undefined)
      toast.success('Certificate request submitted — we will review it shortly.')
      setApplyTarget(null)
      setApplyNote('')
      setTick((t) => t + 1)
    } catch (err) {
      toast.error(err instanceof ApiError && err.message ? err.message : 'Failed to submit the request.')
    } finally {
      setApplying(false)
    }
  }

  function retry() {
    setError(null)
    setTick((t) => t + 1)
  }

  if (!enrollments && !error) return <PageLoader />

  if (error) {
    return (
      <EmptyState
        icon="GraduationCap"
        title="We could not load your courses"
        description={error}
        action={
          <Button className="rounded-full" onClick={retry}>
            Try again
          </Button>
        }
      />
    )
  }

  const list = enrollments ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">My Courses</h1>
        <p className="mt-1 text-muted-foreground">
          {list.length === 0
            ? 'Everything you enroll in will show up here.'
            : `You are enrolled in ${list.length} course${list.length > 1 ? 's' : ''}.`}
        </p>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon="GraduationCap"
          title="No courses yet"
          description="Explore free and premium courses and start building skills that pay."
          action={
            <Button className="rounded-full" onClick={() => navigateTo('/courses')}>
              Browse courses <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {list.map((enrollment, index) => {
            const course = enrollment.course
            const isPdfVideo = course?.contentType === 'pdf' || course?.contentType === 'video'
            const percent =
              enrollment.totalLessons && enrollment.totalLessons > 0
                ? Math.round(((enrollment.completedLessons ?? 0) / enrollment.totalLessons) * 100)
                : 0
            const pending = enrollment.status === 'pending'
            const certApp = certApps?.find((a) => a.courseId === enrollment.courseId)
            const certEligible =
              !pending && (isPdfVideo || ((enrollment.totalLessons ?? 0) > 0 && percent >= 100))
            return (
              <motion.div
                key={enrollment.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.05 * index }}
              >
                <Card className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg hover:shadow-primary/10">
                  <div className="relative">
                    <CourseThumb
                      src={course?.thumbnail}
                      alt={course?.title ?? 'Course thumbnail'}
                      className="aspect-video w-full"
                    />
                    <Badge
                      variant={course?.type === 'free' ? 'secondary' : 'default'}
                      className="absolute left-3 top-3"
                    >
                      {course?.type === 'free' ? 'FREE' : formatPrice(course?.price ?? 0, course?.currency)}
                    </Badge>
                  </div>

                  <CardContent className="flex flex-1 flex-col gap-3 p-4">
                    <h3 className="line-clamp-1 font-semibold" title={course?.title}>
                      {course?.title ?? 'Course'}
                    </h3>

                    {pending ? (
                      <div className="flex flex-1 flex-col justify-end gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Payment pending — awaiting review
                        </span>
                        <Button
                          variant="outline"
                          className="w-full rounded-full"
                          onClick={() => navigateTo('/dashboard/payments')}
                        >
                          View payments
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-1 flex-col justify-end gap-3">
                        <div className="space-y-1.5">
                          <Progress value={percent} aria-label={`${percent}% complete`} />
                          <p className="text-xs text-muted-foreground">
                            {percent}% complete · {enrollment.completedLessons ?? 0}/
                            {enrollment.totalLessons ?? 0} lessons
                          </p>
                        </div>

                        {/* Certificate status / apply */}
                        {certApp?.status === 'approved' ? (
                          <Button
                            variant="outline"
                            className="w-full rounded-full border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300"
                            onClick={() => navigateTo('/dashboard/certificates')}
                          >
                            <Award className="h-4 w-4" aria-hidden="true" /> View certificate
                          </Button>
                        ) : certApp?.status === 'pending' ? (
                          <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            Certificate under review
                          </span>
                        ) : certEligible ? (
                          <Button
                            variant="outline"
                            className="w-full rounded-full"
                            onClick={() => {
                              setApplyNote('')
                              setApplyTarget(enrollment)
                            }}
                          >
                            <Award className="h-4 w-4" aria-hidden="true" />
                            {certApp?.status === 'rejected' ? 'Re-apply for certificate' : 'Apply for certificate'}
                          </Button>
                        ) : null}

                        <Button
                          className="w-full rounded-full"
                          onClick={() => navigateTo(`/learn/${enrollment.courseId}`)}
                        >
                          Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Certificate application dialog */}
      <Dialog open={applyTarget !== null} onOpenChange={(open) => !open && setApplyTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">Apply for a certificate</DialogTitle>
            <DialogDescription>
              {applyTarget?.course?.title
                ? `Request your completion certificate for “${applyTarget.course.title}”. Our team reviews every request personally.`
                : 'Request your completion certificate.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="cert-note">Message to the team (optional)</Label>
            <Textarea
              id="cert-note"
              rows={3}
              value={applyNote}
              onChange={(e) => setApplyNote(e.target.value)}
              placeholder="Anything we should know while reviewing your request."
              maxLength={1000}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" disabled={applying} onClick={() => setApplyTarget(null)}>
              <X className="mr-1 h-4 w-4" aria-hidden="true" /> Cancel
            </Button>
            <Button className="rounded-full" disabled={applying} onClick={() => void submitApplication()}>
              {applying ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : <Award className="mr-1 h-4 w-4" aria-hidden="true" />}
              Submit request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
