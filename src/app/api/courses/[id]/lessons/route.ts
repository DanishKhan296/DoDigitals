import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Lesson, Module } from '@/lib/types'

const schema = z.object({
  moduleId: z.string().min(1, 'Module is required'),
  title: z.string().trim().min(2, 'Lesson title is required').max(160),
  contentType: z.enum(['video', 'text']).default('video'),
  videoUrl: z.string().trim().max(600).optional(),
  content: z.string().trim().max(20000).optional(),
  duration: z.number().int().min(0).max(6000).optional(),
  freePreview: z.boolean().default(false),
  resourceName: z.string().trim().max(120).optional(),
  resourceUrl: z.string().trim().max(600).optional(),
})

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id: courseId } = await params
    const body = await parseBody(req, schema)
    const store = getStore()
    const modules = await store.list<Module>('modules')
    if (!modules.some((m) => m.id === body.moduleId && m.courseId === courseId)) {
      return ok({ error: 'Module does not belong to this course.' }, 400)
    }
    const existing = await store.list<Lesson>('lessons')
    const order = existing.filter((l) => l.moduleId === body.moduleId).length
    const lesson = await store.create<Lesson>('lessons', {
      courseId,
      moduleId: body.moduleId,
      title: body.title,
      contentType: body.contentType,
      videoUrl: body.contentType === 'video' ? body.videoUrl ?? undefined : undefined,
      content: body.contentType === 'text' ? body.content ?? '' : undefined,
      duration: body.duration ?? (body.contentType === 'video' ? 600 : 300),
      order,
      freePreview: body.freePreview,
      resourceName: body.resourceName ?? undefined,
      resourceUrl: body.resourceUrl ?? undefined,
    })
    return ok({ lesson }, 201)
  })
}
