import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Module } from '@/lib/types'

const schema = z.object({
  title: z.string().trim().min(2, 'Module title is required').max(160),
  description: z.string().trim().max(500).optional(),
})

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id: courseId } = await params
    const body = await parseBody(req, schema)
    const store = getStore()
    const existing = await store.list<Module>('modules')
    const order = existing.filter((m) => m.courseId === courseId).length
    const created = await store.create<Module>('modules', {
      courseId,
      title: body.title,
      description: body.description ?? undefined,
      order,
    })
    return ok({ module: created }, 201)
  })
}
