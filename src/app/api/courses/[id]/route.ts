import { z } from 'zod'
import { getSessionUser } from '@/lib/auth'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type {
  Category,
  Course,
  CourseDetail,
  Enrollment,
  Lesson,
  LessonMeta,
  Module,
  ModuleWithLessons,
  LessonProgress,
} from '@/lib/types'

const schema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  categoryId: z.string().trim().max(80).optional(),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced', 'All Levels']).optional(),
  type: z.enum(['free', 'paid']).optional(),
  price: z.number().min(0).optional(),
  comparePrice: z.number().min(0).optional(),
  currency: z.string().trim().max(8).optional(),
  thumbnail: z.string().trim().max(600).optional(),
  shortDescription: z.string().trim().min(2).max(300).optional(),
  description: z.string().trim().max(8000).optional(),
  outcomes: z.array(z.string().trim().max(200)).max(12).optional(),
  requirements: z.array(z.string().trim().max(200)).max(12).optional(),
  language: z.string().trim().max(40).optional(),
  durationHours: z.number().min(0).max(1000).optional(),
  contentType: z.enum(['standard', 'pdf', 'video']).optional(),
  contentFileUrl: z.string().trim().max(600).nullish(),
  contentFileName: z.string().trim().max(200).nullish(),
  contentFileSize: z.number().min(0).nullish(),
  contentLink: z.string().trim().max(600).nullish(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
})

/** Content fields cleared explicitly with `null` by the admin form. */
const NULLABLE_CONTENT_FIELDS = ['contentFileUrl', 'contentFileName', 'contentFileSize', 'contentLink'] as const

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params
    const store = getStore()
    const courses = await store.list<Course>('courses')
    const course = courses.find((c) => c.id === id || c.slug === id)
    if (!course) throw new ApiError(404, 'Course not found.')

    const user = await getSessionUser()
    if (!course.published && user?.role !== 'admin') throw new ApiError(404, 'Course not found.')

    const [categories, modules, lessons, enrollments, progress] = await Promise.all([
      store.list<Category>('categories'),
      store.list<Module>('modules'),
      store.list<Lesson>('lessons'),
      store.list<Enrollment>('enrollments'),
      store.list<LessonProgress>('progress'),
    ])
    modules.sort((a, b) => a.order - b.order)
    lessons.sort((a, b) => a.order - b.order)

    const isAdmin = user?.role === 'admin'
    const enrollment = user
      ? enrollments.find((e) => e.userId === user.id && e.courseId === course.id && e.status === 'active') ?? null
      : null

    const moduleWithLessons: ModuleWithLessons[] = modules
      .filter((m) => m.courseId === course.id)
      .map((m) => ({
        ...m,
        lessons: lessons
          .filter((l) => l.moduleId === m.id)
          .map<LessonMeta>((l) => {
            const unlocked = isAdmin || Boolean(enrollment) || l.freePreview
            return {
              id: l.id,
              moduleId: l.moduleId,
              title: l.title,
              contentType: l.contentType,
              duration: l.duration,
              order: l.order,
              freePreview: l.freePreview,
              hasResource: Boolean(l.resourceUrl),
              locked: !unlocked,
            }
          }),
      }))

    const detail: CourseDetail = {
      course,
      category: categories.find((c) => c.id === course.categoryId),
      modules: moduleWithLessons,
      stats: {
        students: enrollments.filter((e) => e.courseId === course.id && e.status === 'active').length,
        lessons: lessons.filter((l) => l.courseId === course.id).length,
        modules: modules.filter((m) => m.courseId === course.id).length,
      },
      enrollment,
    }

    if (enrollment) {
      detail.completedLessonIds = progress
        .filter((p) => p.userId === user!.id && p.courseId === course.id && p.completed)
        .map((p) => p.lessonId)
    }

    // Privacy: paid course material (file paths, video links) must never leak
    // through the public detail payload — only admins and enrolled students
    // receive it.
    const entitled = isAdmin || Boolean(enrollment)
    if (!entitled) {
      detail.course = {
        ...detail.course,
        contentFileUrl: undefined,
        contentFileName: undefined,
        contentFileSize: undefined,
        contentLink: undefined,
      }
    }

    return ok(detail)
  })
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const store = getStore()

    // Fields explicitly cleared with `null` must be REMOVED from the stored
    // document (the generic update merges — undefined values are no-ops).
    const bodyRecord = body as Record<string, unknown>
    const toClear = NULLABLE_CONTENT_FIELDS.filter((k) => bodyRecord[k] === null)
    const patch: Record<string, unknown> = { ...body }
    for (const key of toClear) delete patch[key]
    for (const key of NULLABLE_CONTENT_FIELDS) {
      if (bodyRecord[key] === null) continue
      if (bodyRecord[key] === undefined) delete patch[key]
    }

    let updated = await store.update<Course>('courses', id, {
      ...(patch as Partial<Course>),
      comparePrice:
        body.comparePrice !== undefined && body.comparePrice > 0 ? body.comparePrice : undefined,
    })
    if (!updated) throw new ApiError(404, 'Course not found.')

    // Switching back to a standard course (or explicit nulls) removes the
    // stored material fields entirely.
    if (toClear.length > 0 || body.contentType === 'standard') {
      const clean = { ...(updated as unknown as Record<string, unknown>) }
      for (const key of NULLABLE_CONTENT_FIELDS) delete clean[key]
      updated = (await store.update<Course>('courses', id, clean as Partial<Course>)) ?? updated
    }

    return ok({ course: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    const course = await store.get<Course>('courses', id)
    if (!course) throw new ApiError(404, 'Course not found.')
    // Cascade: lessons, modules, progress, enrollments, payments
    await store.removeWhere('lessons', (r) => r.courseId === id)
    await store.removeWhere('modules', (r) => r.courseId === id)
    await store.removeWhere('progress', (r) => r.courseId === id)
    await store.removeWhere('enrollments', (r) => r.courseId === id)
    await store.removeWhere('payments', (r) => r.courseId === id)
    await store.remove('courses', id)
    return ok({ success: true })
  })
}
