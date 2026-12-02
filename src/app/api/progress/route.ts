import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Enrollment, Lesson, LessonProgress } from '@/lib/types'

export const dynamic = 'force-dynamic'

const setSchema = z.object({
  lessonId: z.string().min(1, 'Lesson is required'),
  completed: z.boolean(),
})

export async function GET(req: Request) {
  return handle(async () => {
    const user = await requireUser()
    const url = new URL(req.url)
    const courseId = url.searchParams.get('courseId')
    const store = getStore()
    const all = await store.list<LessonProgress>('progress')
    const mine = all.filter((p) => p.userId === user.id && (!courseId || p.courseId === courseId))
    return ok({ progress: mine })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser()
    const body = await parseBody(req, setSchema)
    const store = getStore()
    const lesson = await store.get<Lesson>('lessons', body.lessonId)
    if (!lesson) throw new ApiError(404, 'Lesson not found.')

    // Must be actively enrolled (or admin)
    if (user.role !== 'admin') {
      const enrollments = await store.list<Enrollment>('enrollments')
      const enrolled = enrollments.some(
        (e) => e.userId === user.id && e.courseId === lesson.courseId && e.status === 'active'
      )
      if (!enrolled) throw new ApiError(403, 'Enroll in this course to track progress.')
    }

    const existing = await store.list<LessonProgress>('progress')
    const row = existing.find((p) => p.userId === user.id && p.lessonId === lesson.id)
    if (row) {
      const updated = await store.update<LessonProgress>('progress', row.id, {
        completed: body.completed,
        completedAt: body.completed ? new Date().toISOString() : undefined,
      })
      return ok({ progress: updated })
    }
    const created = await store.create<LessonProgress>('progress', {
      userId: user.id,
      lessonId: lesson.id,
      courseId: lesson.courseId,
      completed: body.completed,
      completedAt: body.completed ? new Date().toISOString() : undefined,
    })
    return ok({ progress: created }, 201)
  })
}
