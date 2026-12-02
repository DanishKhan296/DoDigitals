import { handle, ok, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type {
  AiInquiry,
  CertificateApplication,
  Course,
  Enrollment,
  Media,
  Message,
  PaymentRequest,
  Software,
  SoftwareRequest,
  User,
} from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return handle(async () => {
    await requireAdmin()
    const store = getStore()
    const [users, courses, enrollments, payments, messages, media, software, softwareRequests, aiInquiries, certificateApps] =
      await Promise.all([
        store.list<User>('users'),
        store.list<Course>('courses'),
        store.list<Enrollment>('enrollments'),
        store.list<PaymentRequest>('payments'),
        store.list<Message>('messages'),
        store.list<Media>('media'),
        store.list<Software>('software'),
        store.list<SoftwareRequest>('software_requests'),
        store.list<AiInquiry>('ai_inquiries'),
        store.list<CertificateApplication>('certificate_applications'),
      ])

    const approvedPayments = payments.filter((p) => p.status === 'approved')
    const approvedSoftwareRequests = softwareRequests.filter((r) => r.status === 'approved')
    const revenue =
      approvedPayments.reduce((sum, p) => sum + (p.amount || 0), 0) +
      approvedSoftwareRequests.reduce((sum, r) => sum + (r.amount || 0), 0)
    const nameOf = (id: string) => users.find((u) => u.id === id)?.name ?? 'Unknown user'
    const titleOf = (id: string) => courses.find((c) => c.id === id)?.title ?? 'Deleted course'

    return ok({
      users: users.length,
      students: users.filter((u) => u.role === 'student').length,
      courses: courses.length,
      publishedCourses: courses.filter((c) => c.published).length,
      enrollments: enrollments.filter((e) => e.status === 'active').length,
      pendingPayments: payments.filter((p) => p.status === 'pending').length,
      approvedPayments: approvedPayments.length,
      unreadMessages: messages.filter((m) => !m.read && !m.archived).length,
      media: media.length,
      software: software.length,
      publishedSoftware: software.filter((s) => s.published).length,
      pendingSoftwareRequests: softwareRequests.filter((r) => r.status === 'pending').length,
      softwareDownloads: software.reduce((sum, s) => sum + (s.downloads || 0), 0),
      aiInquiries: aiInquiries.length,
      newAiInquiries: aiInquiries.filter((r) => r.status === 'new').length,
      pendingCertificates: certificateApps.filter((r) => r.status === 'pending').length,
      revenue,
      recentPayments: [...payments]
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
        .slice(0, 5)
        .map((p) => ({ ...p, userName: nameOf(p.userId), courseTitle: titleOf(p.courseId) })),
      recentMessages: [...messages]
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
        .slice(0, 5),
    })
  })
}
