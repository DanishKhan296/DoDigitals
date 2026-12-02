import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Module } from '@/lib/types'

const schema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(500).optional(),
  order: z.number().int().min(0).optional(),
})

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const updated = await getStore().update<Module>('modules', id, {
      ...body,
      description: body.description !== undefined ? body.description ?? undefined : undefined,
    })
    if (!updated) throw new ApiError(404, 'Module not found.')
    return ok({ module: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    await store.removeWhere('lessons', (r) => r.moduleId === id)
    const success = await store.remove('modules', id)
    if (!success) throw new ApiError(404, 'Module not found.')
    return ok({ success: true })
  })
}
