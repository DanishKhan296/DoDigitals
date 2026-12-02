import { z } from 'zod'
import { getSessionUser } from '@/lib/auth'
import { handle, ok, parseBody, requireAdmin, slugify } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Category, Course, CourseContentType, Enrollment, Lesson } from '@/lib/types'

export const dynamic = 'force-dynamic'

const baseSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(160),
  categoryId: z.string().trim().max(80).optional(),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced', 'All Levels']).default('Beginner'),
  type: z.enum(['free', 'paid']).default('free'),
  price: z.number().min(0).default(0),
  comparePrice: z.number().min(0).optional(),
  currency: z.string().trim().max(8).default('USD'),
  thumbnail: z.string().trim().max(600).optional(),
  shortDescription: z.string().trim().min(2, 'Short description is required').max(300),
  description: z.string().trim().max(8000).default(''),
  outcomes: z.array(z.string().trim().max(200)).max(12).default([]),
  requirements: z.array(z.string().trim().max(200)).max(12).default([]),
  language: z.string().trim().max(40).default('English'),
  durationHours: z.number().min(0).max(1000).default(0),
  contentType: z.enum(['standard', 'pdf', 'video']).default('standard'),
  contentFileUrl: z.string().trim().max(600).nullish(),
  contentFileName: z.string().trim().max(200).nullish(),
  contentFileSize: z.number().min(0).nullish(),
  contentLink: z.string().trim().max(600).nullish(),
  published: z.boolean().default(true),
  featured: z.boolean().default(false),
  order: z.number().int().min(0).default(0),
})

/**
 * Strips private course material (uploaded file paths / external video links)
 * from course payloads for users who are not entitled to access them. This
 * prevents paid-course content from leaking through public list endpoints.
 */
function sanitizeCourse(course: Course, entitled: boolean): Course {
  if (entitled) return course
  const { contentFileUrl: _f, contentFileName: _n, contentFileSize: _s, contentLink: _l, ...safe } = course
  return safe
}

function isEntitled(courseId: string, userId: string | undefined, role: string | undefined, enrollments: Enrollment[]): boolean {
  if (role === 'admin') return true
  if (!userId) return false
  return enrollments.some((e) => e.userId === userId && e.courseId === courseId && e.status === 'active')
}

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url)
    const wantsAll = url.searchParams.get('all') === '1'
    const user = await getSessionUser()
    const store = getStore()

    const [courses, categories, lessons, enrollments] = await Promise.all([
      store.list<Course>('courses'),
      store.list<Category>('categories'),
      store.list<Lesson>('lessons'),
      store.list<Enrollment>('enrollments'),
    ])
    courses.sort((a, b) => a.order - b.order || (a.createdAt < b.createdAt ? 1 : -1))

    const visible = wantsAll && user?.role === 'admin'
      ? courses
      : courses.filter((c) => c.published)

    const result = visible.map((c) => {
      const category = categories.find((cat) => cat.id === c.categoryId)
      return {
        ...sanitizeCourse(c, isEntitled(c.id, user?.id, user?.role, enrollments)),
        category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
        lessonCount: lessons.filter((l) => l.courseId === c.id).length,
        students: enrollments.filter((e) => e.courseId === c.id && e.status === 'active').length,
      }
    })

    return ok({ courses: result })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()
    const body = await parseBody(req, baseSchema)
    const store = getStore()
    const existing = await store.list<Course>('courses')
    let slug = slugify(body.title)
    if (existing.some((c) => c.slug === slug)) slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    const course = await store.create<Course>('courses', {
      ...body,
      contentType: body.contentType as CourseContentType,
      slug,
      thumbnail: body.thumbnail ?? undefined,
      comparePrice: body.comparePrice && body.comparePrice > 0 ? body.comparePrice : undefined,
      contentFileUrl: body.contentFileUrl ?? undefined,
      contentFileName: body.contentFileName ?? undefined,
      contentFileSize: body.contentFileSize ?? undefined,
      contentLink: body.contentLink ?? undefined,
    })
    return ok({ course }, 201)
  })
}
