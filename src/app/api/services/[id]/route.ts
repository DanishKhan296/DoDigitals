import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Service } from '@/lib/types'

const schema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  shortDescription: z.string().trim().min(2).max(300).optional(),
  description: z.string().trim().max(4000).optional(),
  icon: z.string().trim().max(60).optional(),
  image: z.string().trim().max(600).optional(),
  features: z.array(z.string().trim().max(120)).max(12).optional(),
  order: z.number().int().min(0).optional(),
  visible: z.boolean().optional(),
  featured: z.boolean().optional(),
})

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const updated = await getStore().update<Service>('services', id, body)
    if (!updated) throw new ApiError(404, 'Service not found.')
    return ok({ service: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const success = await getStore().remove('services', id)
    if (!success) throw new ApiError(404, 'Service not found.')
    return ok({ success: true })
  })
}
