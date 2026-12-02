// ─────────────────────────────────────────────────────────────────────────────
// Course material access (PDF / video content-type courses)
// GET /api/courses/:id/content
//
// Entitlement rules:
//   • admin: always allowed
//   • students: an ACTIVE enrollment in the course is required (free courses
//     after enrolling, paid courses after their payment request is approved)
//   • everyone else: 403 — uploaded files live in the PRIVATE `course-files`
//     bucket and are only ever served through short-lived signed URLs;
//     external video links are revealed through this endpoint only, so they
//     never leak in the public course payloads.
// ─────────────────────────────────────────────────────────────────────────────

import { ApiError, handle, ok, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Course, Enrollment } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params
    const user = await requireUser()
    const store = getStore()

    const courses = await store.list<Course>('courses')
    const course = courses.find((c) => c.id === id || c.slug === id)
    if (!course || (!course.published && user.role !== 'admin')) {
      throw new ApiError(404, 'Course not found.')
    }

    if (user.role !== 'admin') {
      const enrollments = await store.list<Enrollment>('enrollments')
      const enrolled = enrollments.some(
        (e) => e.userId === user.id && e.courseId === course.id && e.status === 'active'
      )
      if (!enrolled) {
        throw new ApiError(403, 'Enroll in this course to access its content.')
      }
    }

    // External video link (YouTube / Vimeo / direct URL)
    if (course.contentLink) {
      return ok({ kind: 'link' as const, url: course.contentLink, fileName: undefined })
    }

    // Uploaded file in the private course-files bucket
    if (course.contentFileUrl && !/^https?:\/\//i.test(course.contentFileUrl)) {
      const signed = await store.getSignedUrl('course-files', course.contentFileUrl, 600)
      return ok({
        kind: 'file' as const,
        url: signed,
        fileName: course.contentFileName ?? 'course-file',
      })
    }

    // Uploaded file stored as a full external URL (e.g. public CDN)
    if (course.contentFileUrl && /^https?:\/\//i.test(course.contentFileUrl)) {
      return ok({ kind: 'file' as const, url: course.contentFileUrl, fileName: course.contentFileName })
    }

    throw new ApiError(404, 'No course file or link has been added yet.')
  })
}

export async function POST() {
  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: { 'Content-Type': 'application/json' },
  })
}
