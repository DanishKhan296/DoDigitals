
import { z } from 'zod'
import {
  ApiError,
  handle,
  ok,
  parseBody,
  requireAdmin,
  slugify,
} from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Tool } from '@/lib/types'

export const dynamic = 'force-dynamic'

const updateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().max(120).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().min(2).max(2000).optional(),
  icon: z.string().trim().max(100).optional(),
  published: z.boolean().optional(),
  order: z.number().int().optional(),

  html: z.string().max(100000).optional(),
  css: z.string().max(50000).optional(),
  javascript: z.string().max(300000).optional(),
})

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    await requireAdmin()

    const { id } = await params
    const body = await parseBody(req, updateSchema)
    const store = getStore()

    const existing = await store.get<Tool>('tools', id)
    if (!existing) throw new ApiError(404, 'Tool not found.')

    if (body.slug && body.slug !== existing.slug) {
      const all = await store.list<Tool>('tools')
      const slug = slugify(body.slug)

      if (all.some((tool) => tool.slug === slug && tool.id !== id)) {
        throw new ApiError(409, 'A tool with this slug already exists.')
      }

      body.slug = slug
    }

    const updated = await store.update<Tool>('tools', id, {
      ...body,
      updatedAt: new Date().toISOString(),
    })

    return ok({ tool: updated })
  })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    await requireAdmin()

    const { id } = await params
    const store = getStore()
    const removed = await store.remove('tools', id)

    if (!removed) throw new ApiError(404, 'Tool not found.')

    return ok({ success: true })
  })
}
