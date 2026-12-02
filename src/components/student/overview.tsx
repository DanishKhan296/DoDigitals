'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, BookOpen, CheckCircle2, Clock, Wallet, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { api, ApiError } from '@/lib/client/api'
import { useSession } from '@/lib/client/session'
import { navigateTo } from '@/hooks/use-hash-route'
import { EmptyState, PageLoader, formatPrice } from '@/components/shared/ui-bits'
import type { Course, Enrollment, PaymentRequest } from '@/lib/types'
import { cn } from '@/lib/utils'
import CourseThumb from './course-thumb'

type MyEnrollment = Enrollment & {
  course?: Course | null
  completedLessons?: number
  totalLessons?: number
}

type MyPayment = PaymentRequest & { course?: Course | null }

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: number
  tone: 'primary' | 'emerald' | 'amber'
}) {
  return (
    <Card className="rounded-2xl border bg-card shadow-lg shadow-primary/10">
      <CardContent className="flex items-center gap-4 p-6">
        <span
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
            tone === 'primary' && 'bg-primary/10 text-primary',
            tone === 'emerald' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
            tone === 'amber' && 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-heading text-2xl font-bold tracking-tight">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Overview() {
  const { user } = useSession()
  const [enrollments, setEnrollments] = useState<MyEnrollment[] | null>(null)
  const [payments, setPayments] = useState<MyPayment[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const [enr, pay] = await Promise.all([api.enrollments.list(), api.payments.list()])
        if (cancelled) return
        setEnrollments(enr.enrollments)
        setPayments(pay.payments)
        setError(null)
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Something went wrong')
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [tick])

  function retry() {
    setError(null)
    setTick((t) => t + 1)
  }

  if (!user) return <PageLoader />

  const firstName = user.name.trim().split(/\s+/)[0] ?? 'there'
  const active = (enrollments ?? []).filter((e) => e.status === 'active')
  const lessonsDone = active.reduce((sum, e) => sum + (e.completedLessons ?? 0), 0)
  const pendingPayments = (payments ?? []).filter((p) => p.status === 'pending').length
  const continueList = active.filter((e) => e.course).slice(0, 3)

  if (!enrollments && !error) return <PageLoader />

  if (error) {
    return (
      <EmptyState
        icon="Sparkles"
        title="We could not load your dashboard"
        description={error}
        action={
          <Button className="rounded-full" onClick={retry}>
            Try again
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Here is where you left off — keep the momentum going.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={BookOpen} label="Enrolled courses" value={active.length} tone="primary" />
        <StatCard icon={CheckCircle2} label="Lessons completed" value={lessonsDone} tone="emerald" />
        <StatCard icon={Wallet} label="Pending payments" value={pendingPayments} tone={pendingPayments > 0 ? 'amber' : 'primary'} />
      </div>

      {/* Continue learning */}
      <section aria-labelledby="continue-learning">
        <h2 id="continue-learning" className="font-heading text-lg font-bold tracking-tight">
          Continue learning
        </h2>

        {continueList.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="Sparkles"
              title="No active courses yet"
              description="Browse the academy and enroll in your first course — free ones unlock instantly."
              action={
                <Button className="rounded-full" onClick={() => navigateTo('/courses')}>
                  Browse courses <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {continueList.map((enrollment, index) => {
              const course = enrollment.course
              const percent =
                enrollment.totalLessons && enrollment.totalLessons > 0
                  ? Math.round(((enrollment.completedLessons ?? 0) / enrollment.totalLessons) * 100)
                  : 0
              return (
                <motion.div
                  key={enrollment.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.06 * index }}
                >
                  <Card className="group overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg hover:shadow-primary/10">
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
                        {course?.type === 'free' ? 'Free' : formatPrice(course?.price ?? 0, course?.currency)}
                      </Badge>
                    </div>
                    <CardContent className="space-y-3 p-4">
                      <h3 className="line-clamp-1 font-semibold" title={course?.title}>
                        {course?.title ?? 'Course'}
                      </h3>
                      <div className="space-y-1.5">
                        <Progress value={percent} aria-label={`${percent}% complete`} />
                        <p className="text-xs text-muted-foreground">
                          {percent}% complete · {enrollment.completedLessons ?? 0}/
                          {enrollment.totalLessons ?? 0} lessons
                        </p>
                      </div>
                      <Button
                        className="w-full rounded-full"
                        onClick={() => navigateTo(`/learn/${enrollment.courseId}`)}
                      >
                        Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        )}
      </section>

      {pendingPayments > 0 ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <p className="text-sm text-amber-700 dark:text-amber-400">
            You have {pendingPayments} payment request{pendingPayments > 1 ? 's' : ''} awaiting review.
            Paid courses unlock automatically once approved.
          </p>
        </div>
      ) : null}
    </div>
  )
}
