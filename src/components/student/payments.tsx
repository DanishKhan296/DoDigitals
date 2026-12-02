'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Clock, Image as ImageIcon, MessageSquare, Wallet } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { api, ApiError } from '@/lib/client/api'
import { navigateTo } from '@/hooks/use-hash-route'
import { EmptyState, PageLoader, formatDate, formatPrice } from '@/components/shared/ui-bits'
import type { Course, PaymentRequest, PaymentStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

type MyPayment = PaymentRequest & { course?: Course | null }

const STATUS_STYLES: Record<PaymentStatus, string> = {
  pending: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400',
  approved: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  rejected: 'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400',
}

const STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
}

function StatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge variant="outline" className={cn('gap-1.5 border px-2.5 py-0.5', STATUS_STYLES[status])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </Badge>
  )
}

export default function Payments() {
  const [payments, setPayments] = useState<MyPayment[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const { payments: list } = await api.payments.list()
        if (!cancelled) setPayments(list)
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

  if (!payments && !error) return <PageLoader />

  if (error) {
    return (
      <EmptyState
        icon="CircleDollarSign"
        title="We could not load your payments"
        description={error}
        action={
          <Button className="rounded-full" onClick={retry}>
            Try again
          </Button>
        }
      />
    )
  }

  const list = payments ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Payments</h1>
        <p className="mt-1 text-muted-foreground">
          Track your payment requests and course access approvals.
        </p>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon="CircleDollarSign"
          title="No payment requests yet"
          description="Paid courses unlock after your payment is reviewed (usually within 24 hours). Start a request from any premium course page."
          action={
            <Button className="rounded-full" onClick={() => navigateTo('/courses')}>
              Browse premium courses
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {list.map((payment, index) => {
            const courseTitle = payment.course?.title ?? 'Course'
            return (
              <motion.div
                key={payment.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.04 * index }}
              >
                <Card className="rounded-2xl border bg-card p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    {payment.screenshotUrl ? (
                      <a
                        href={payment.screenshotUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open payment screenshot for ${courseTitle} in a new tab`}
                        className="block shrink-0 overflow-hidden rounded-xl border transition-opacity hover:opacity-90"
                      >
                        <img
                          src={payment.screenshotUrl}
                          alt={`Payment receipt for ${courseTitle}`}
                          loading="lazy"
                          className="h-20 w-32 object-cover"
                        />
                      </a>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-20 w-32 shrink-0 items-center justify-center rounded-xl border bg-muted"
                      >
                        <ImageIcon className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{courseTitle}</h3>
                        <StatusBadge status={payment.status} />
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="font-semibold text-primary">
                          {formatPrice(payment.amount, payment.currency)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> {payment.method}
                        </span>
                        {payment.reference ? (
                          <span className="font-mono text-xs">Ref: {payment.reference}</span>
                        ) : null}
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {formatDate(payment.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {payment.adminNote ? (
                    <Alert
                      variant={payment.status === 'rejected' ? 'destructive' : 'default'}
                      className="mt-4"
                    >
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      <AlertTitle>Note from the team</AlertTitle>
                      <AlertDescription>{payment.adminNote}</AlertDescription>
                    </Alert>
                  ) : null}
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
