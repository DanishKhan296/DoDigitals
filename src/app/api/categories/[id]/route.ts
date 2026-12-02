import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Category, Course, Software } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional(),
  kind: z.enum(['course', 'software']).optional(),
  order: z.number().int().min(0).optional(),
})

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const updated = await getStore().update<Category>('categories', id, body)
    if (!updated) throw new ApiError(404, 'Category not found.')
    return ok({ category: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    const [courses, software] = await Promise.all([
      store.list<Course>('courses'),
      store.list<Software>('software'),
    ])
    if (courses.some((c) => c.categoryId === id)) {
      throw new ApiError(400, 'Cannot delete a category that still has courses. Move its courses first.')
    }
    if (software.some((s) => s.categoryId === id)) {
      throw new ApiError(400, 'Cannot delete a category that still has software. Reassign those products first.')
    }
    const success = await store.remove('categories', id)
    if (!success) throw new ApiError(404, 'Category not found.')
    return ok({ success: true })
  })
}
