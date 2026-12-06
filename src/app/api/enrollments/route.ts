
import { handle, ok, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Course, Enrollment } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return handle(async () => {
    const user = await requireUser()
    const store = getStore()

    const [allEnrollments, courses] = await Promise.all([
      store.list<Enrollment>('enrollments'),
      store.list<Course>('courses'),
    ])

    const mine = allEnrollments
      .filter((enrollment) =>
        user.role === 'admin' || enrollment.userId === user.id
      )
      .map((enrollment) => ({
        ...enrollment,
        course: courses.find((course) => course.id === enrollment.courseId) ?? null,
      }))
      .sort((a, b) =>
        a.createdAt < b.createdAt ? 1 : -1
      )

    return ok({ enrollments: mine })
  })
}
