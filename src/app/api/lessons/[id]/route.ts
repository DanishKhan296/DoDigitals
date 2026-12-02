import { z } from 'zod'
import { getSessionUser } from '@/lib/auth'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Course, Enrollment, Lesson } from '@/lib/types'

// ─── GET: full lesson content (authorization enforced server-side) ──────────
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params
    const store = getStore()
    const lesson = await store.get<Lesson>('lessons', id)
    if (!lesson) throw new ApiError(404, 'Lesson not found.')
    const course = await store.get<Course>('courses', lesson.courseId)
    if (!course) throw new ApiError(404, 'Course not found.')

    const user = await getSessionUser()
    const isAdmin = user?.role === 'admin'

    if (course.published || isAdmin) {
      if (isAdmin) return ok({ lesson, courseTitle: course.title })
      if (lesson.freePreview) return ok({ lesson, courseTitle: course.title })
      if (user) {
        const enrollments = await store.list<Enrollment>('enrollments')
        const enrolled = enrollments.some(
          (e) => e.userId === user.id && e.courseId === course.id && e.status === 'active'
        )
        if (enrolled) return ok({ lesson, courseTitle: course.title })
      }
    }
    throw new ApiError(403, 'This lesson is locked. Enroll in the course to access it.')
  })
}

// ─── PUT: admin edit ─────────────────────────────────────────────────────────
const schema = z.object({
  moduleId: z.string().trim().max(80).optional(),
  title: z.string().trim().min(2).max(160).optional(),
  contentType: z.enum(['video', 'text']).optional(),
  videoUrl: z.string().trim().max(600).optional(),
  content: z.string().trim().max(20000).optional(),
  duration: z.number().int().min(0).max(6000).optional(),
  freePreview: z.boolean().optional(),
  resourceName: z.string().trim().max(120).optional(),
  resourceUrl: z.string().trim().max(600).optional(),
  order: z.number().int().min(0).optional(),
})

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const updated = await getStore().update<Lesson>('lessons', id, {
      ...body,
      videoUrl: body.videoUrl !== undefined ? body.videoUrl ?? undefined : undefined,
      resourceName: body.resourceName !== undefined ? body.resourceName ?? undefined : undefined,
      resourceUrl: body.resourceUrl !== undefined ? body.resourceUrl ?? undefined : undefined,
    })
    if (!updated) throw new ApiError(404, 'Lesson not found.')
    return ok({ lesson: updated })
  })
}

// ─── DELETE: admin ───────────────────────────────────────────────────────────
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    await store.removeWhere('progress', (r) => r.lessonId === id)
    const success = await store.remove('lessons', id)
    if (!success) throw new ApiError(404, 'Lesson not found.')
    return ok({ success: true })
  })
}
