// ─────────────────────────────────────────────────────────────────────────────
// My certificate applications (student)
// GET /api/certificates/mine — the signed-in student's applications with the
// course reference, newest first. The certificate file itself is only served
// through /api/certificates/:id/file after an entitlement check.
// ─────────────────────────────────────────────────────────────────────────────

import { handle, ok, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type {
  CertificateApplication,
  CertificateApplicationWithRefs,
  Course,
} from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return handle(async () => {
    const user = await requireUser()
    const store = getStore()
    const [applications, courses] = await Promise.all([
      store.list<CertificateApplication>('certificate_applications'),
      store.list<Course>('courses'),
    ])
    const mine: CertificateApplicationWithRefs[] = applications
      .filter((a) => a.userId === user.id)
      .map((a) => {
        const course = courses.find((c) => c.id === a.courseId)
        return {
          ...a,
          course: course
            ? {
                id: course.id,
                title: course.title,
                slug: course.slug,
                thumbnail: course.thumbnail,
                contentType: course.contentType,
              }
            : null,
        }
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return ok({ applications: mine })
  })
}
