'use client'

// Admin overview dashboard: stats, recent payments, recent messages, quick actions.

import { useEffect, useState } from 'react'
import {
  Award,
  Bot,
  CircleDollarSign,
  CreditCard,
  GraduationCap,
  ImageIcon,
  Mail,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { api, ApiError } from '@/lib/client/api'
import type { AdminStats } from '@/lib/types'
import { navigateTo } from '@/hooks/use-hash-route'
import { AdminHeader, StatusBadge, TagBadge, toastError } from './bits'
import { EmptyState, PageLoader, formatDate, formatPrice } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface StatCard {
  label: string
  value: string
  icon: LucideIcon
  href: string
}

function statCards(stats: AdminStats): StatCard[] {
  return [
    { label: 'Students', value: String(stats.students), icon: Users, href: '/admin/users' },
    { label: 'Courses', value: String(stats.courses), icon: GraduationCap, href: '/admin/courses' },
    { label: 'Software Products', value: String(stats.software ?? 0), icon: ShoppingBag, href: '/admin/software' },
    { label: 'Active Enrollments', value: String(stats.enrollments), icon: UsersRound, href: '/admin/enrollments' },
    {
      label: 'Pending Payments',
      value: String(stats.pendingPayments),
      icon: CreditCard,
      href: '/admin/payments',
    },
    {
      label: 'Pending Software Requests',
      value: String(stats.pendingSoftwareRequests ?? 0),
      icon: ShoppingBag,
      href: '/admin/software-requests',
    },
    {
      label: 'New AI Inquiries',
      value: String(stats.newAiInquiries ?? 0),
      icon: Bot,
      href: '/admin/ai-inquiries',
    },
    {
      label: 'Pending Certificates',
      value: String(stats.pendingCertificates ?? 0),
      icon: Award,
      href: '/admin/certificates',
    },
    { label: 'Revenue', value: formatPrice(stats.revenue), icon: CircleDollarSign, href: '/admin/payments' },
    { label: 'Unread Messages', value: String(stats.unreadMessages), icon: Mail, href: '/admin/messages' },
    { label: 'Media Files', value: String(stats.media), icon: ImageIcon, href: '/admin/media' },
  ]
}

const QUICK_ACTIONS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: 'New service', href: '/admin/services', icon: Sparkles },
  { label: 'Manage courses', href: '/admin/courses', icon: GraduationCap },
  { label: 'Software Store', href: '/admin/software', icon: ShoppingBag },
  { label: 'Review payments', href: '/admin/payments', icon: CreditCard },
  { label: 'AI inquiries', href: '/admin/ai-inquiries', icon: Bot },
  { label: 'Certificates', href: '/admin/certificates', icon: Award },
  { label: 'Media library', href: '/admin/media', icon: ImageIcon },
  { label: 'Site settings', href: '/admin/settings', icon: Settings },
  { label: 'Inbox', href: '/admin/messages', icon: Mail },
]

export default function OverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.admin
      .stats()
      .then((data) => {
        if (!cancelled) setStats(data)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toastError(err, 'Failed to load dashboard stats')
        setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) return <PageLoader />

  if (!stats) {
    return (
      <div>
        <AdminHeader title="Overview" description="Agency and academy metrics at a glance." />
        <EmptyState
          icon="BarChart3"
          title={failed ? 'Could not load stats' : 'No stats yet'}
          description={
            failed
              ? 'Something went wrong while loading the dashboard. Try refreshing the page.'
              : 'Data will appear here as soon as your site has activity.'
          }
          action={
            <Button className="rounded-full" onClick={() => window.location.reload()}>
              Retry
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div>
      <AdminHeader
        title="Overview"
        description="Agency and academy metrics at a glance. Review payments, reply to messages and keep content fresh."
      >
        {QUICK_ACTIONS.map((action) => (
          <Button
            key={action.href}
            variant={action.label === 'Review payments' ? 'default' : 'outline'}
            size="sm"
            className="rounded-full"
            onClick={() => navigateTo(action.href)}
          >
            <action.icon className="mr-1 h-4 w-4" />
            {action.label}
          </Button>
        ))}
      </AdminHeader>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {statCards(stats).map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => navigateTo(card.href)}
            className="rounded-2xl border bg-card p-4 text-left transition hover:border-primary/40 hover:shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <card.icon className="h-4 w-4 text-primary" />
              </span>
            </div>
            <p className="mt-3 font-heading text-2xl font-bold tracking-tight">{card.value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{card.label}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Recent payments */}
        <Card className="rounded-2xl border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="font-heading text-base font-bold tracking-tight">Recent payments</CardTitle>
            <Button variant="ghost" size="sm" className="rounded-full" onClick={() => navigateTo('/admin/payments')}>
              View all
            </Button>
          </CardHeader>
          <CardContent>
            {stats.recentPayments.length === 0 ? (
              <EmptyState icon="CreditCard" title="No payments yet" description="Payment requests will show up here." />
            ) : (
              <div className="max-h-72 overflow-y-auto scrollbar-thin">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Course</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentPayments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="max-w-32 truncate font-medium">{p.userName ?? '—'}</TableCell>
                        <TableCell className="max-w-40 truncate text-muted-foreground">{p.courseTitle ?? '—'}</TableCell>
                        <TableCell className="font-medium">{formatPrice(p.amount, p.currency)}</TableCell>
                        <TableCell>
                          <StatusBadge status={p.status} />
                        </TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">{formatDate(p.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent messages */}
        <Card className="rounded-2xl border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="font-heading text-base font-bold tracking-tight">Recent messages</CardTitle>
            <Button variant="ghost" size="sm" className="rounded-full" onClick={() => navigateTo('/admin/messages')}>
              View all
            </Button>
          </CardHeader>
          <CardContent>
            {stats.recentMessages.length === 0 ? (
              <EmptyState icon="Mail" title="Inbox is empty" description="Contact form submissions will appear here." />
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto scrollbar-thin pr-1">
                {stats.recentMessages.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => navigateTo('/admin/messages')}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition hover:border-primary/40 ${
                        m.read ? 'bg-card' : 'border-primary/30 bg-primary/5'
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${m.read ? 'bg-muted-foreground/30' : 'bg-primary'}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className={`truncate text-sm ${m.read ? 'font-normal' : 'font-semibold'}`}>{m.name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{formatDate(m.createdAt)}</span>
                        </span>
                        <span className={`mt-0.5 block truncate text-sm ${m.read ? 'text-muted-foreground' : 'font-medium'}`}>
                          {m.subject || '(no subject)'}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{m.message}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick summary strip */}
      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-4">
        <TagBadge>{stats.publishedCourses} published courses</TagBadge>
        <TagBadge>{stats.publishedSoftware ?? 0} published software</TagBadge>
        <TagBadge>{stats.softwareDownloads ?? 0} software downloads</TagBadge>
        <TagBadge>{stats.users} total users</TagBadge>
        <TagBadge>{stats.approvedPayments} approved payments</TagBadge>
        <span className="ml-auto text-xs text-muted-foreground">Numbers update live as data changes.</span>
      </div>
    </div>
  )
}
