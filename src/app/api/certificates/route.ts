// ─────────────────────────────────────────────────────────────────────────────
// Certificate applications
// GET  /api/certificates — admin: list every application (with user + course)
// POST /api/certificates — student: apply for a certificate of a completed course
//
// Application rules (enforced server-side):
//   • the course must exist
//   • the student must hold an ACTIVE enrollment
//   • every lesson of a standard course must be completed before applying
//     (PDF / video courses have no lessons — an active enrollment is enough)
//   • only one pending or approved application per course; after a rejection a
//     student may re-apply
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type {
  CertificateApplication,
  CertificateApplicationWithRefs,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  User,
} from '@/lib/types'

export const dynamic = 'force-dynamic'

const applySchema = z.object({
  courseId: z.string().min(1, 'Course is required'),
  note: z.string().trim().max(1000).optional(),
})

export async function GET() {
  return handle(async () => {
    await requireAdmin()
    const store = getStore()
    const [applications, users, courses] = await Promise.all([
      store.list<CertificateApplication>('certificate_applications'),
      store.list<User>('users'),
      store.list<Course>('courses'),
    ])
    const withRefs: CertificateApplicationWithRefs[] = applications
      .map((a) => ({
        ...a,
        user: users.find((u) => u.id === a.userId)
          ? {
              id: a.userId,
              name: users.find((u) => u.id === a.userId)!.name,
              email: users.find((u) => u.id === a.userId)!.email,
            }
          : null,
        course: courses.find((c) => c.id === a.courseId)
          ? {
              id: a.courseId,
              title: courses.find((c) => c.id === a.courseId)!.title,
              slug: courses.find((c) => c.id === a.courseId)!.slug,
              thumbnail: courses.find((c) => c.id === a.courseId)!.thumbnail,
              contentType: courses.find((c) => c.id === a.courseId)!.contentType,
            }
          : null,
      }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return ok({ applications: withRefs })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser()
    const body = await parseBody(req, applySchema)
    const store = getStore()

    const course = await store.get<Course>('courses', body.courseId)
    if (!course) throw new ApiError(404, 'Course not found.')

    const enrollments = await store.list<Enrollment>('enrollments')
    const enrolled = enrollments.some(
      (e) => e.userId === user.id && e.courseId === course.id && e.status === 'active'
    )
    if (!enrolled && user.role !== 'admin') {
      throw new ApiError(403, 'Enroll in this course before applying for its certificate.')
    }

    // Completion check — standard courses require every lesson completed.
    const lessons = (await store.list<Lesson>('lessons')).filter((l) => l.courseId === course.id)
    if (lessons.length > 0) {
      const progress = (await store.list<LessonProgress>('progress')).filter(
        (p) => p.userId === user.id && p.courseId === course.id && p.completed
      )
      const done = new Set(progress.map((p) => p.lessonId))
      const missing = lessons.filter((l) => !done.has(l.id))
      if (missing.length > 0) {
        throw new ApiError(
          400,
          `You need to complete all lessons first — ${missing.length} lesson${missing.length === 1 ? '' : 's'} remaining.`
        )
      }
    }

    const existing = (await store.list<CertificateApplication>('certificate_applications')).filter(
      (a) => a.userId === user.id && a.courseId === course.id
    )
    if (existing.some((a) => a.status === 'pending' || a.status === 'approved')) {
      throw new ApiError(409, 'You already have an active certificate request for this course.')
    }

    const application = await store.create<CertificateApplication>('certificate_applications', {
      userId: user.id,
      courseId: course.id,
      status: 'pending' as const,
      note: body.note,
    })
    return ok({ application }, existing.length === 0 ? 201 : 201)
  })
}
