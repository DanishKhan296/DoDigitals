// ─────────────────────────────────────────────────────────────────────────────
// Software Store — single item
// GET    /api/software/:idOrSlug   public detail (published; admin sees all)
// PUT    /api/software/:id         admin update
// DELETE /api/software/:id         admin delete (also removes related requests)
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, slugify, withCategory } from '@/lib/api-utils'
import { getSessionUser } from '@/lib/auth'
import { getStore } from '@/lib/store'
import type { Category, Software, SoftwareRequest, User } from '@/lib/types'

export const dynamic = 'force-dynamic'

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z.string().max(120).optional(),
  categoryId: z.string().nullable().optional(),
  type: z.enum(['free', 'paid']).optional(),
  price: z.number().min(0).max(1_000_000).optional(),
  comparePrice: z.number().min(0).max(1_000_000).nullable().optional(),
  currency: z.string().min(1).max(6).optional(),
  icon: z.string().max(400).nullable().optional(),
  image: z.string().max(100_000).nullable().optional(),
  shortDescription: z.string().min(2).max(300).optional(),
  description: z.string().max(20_000).optional(),
  features: z.array(z.string().max(300)).max(30).optional(),
  requirements: z.array(z.string().max(300)).max(20).optional(),
  version: z.string().max(40).nullable().optional(),
  fileUrl: z.string().max(400).nullable().optional(),
  fileName: z.string().max(200).nullable().optional(),
  fileSize: z.number().min(0).nullable().optional(),
  guideUrl: z.string().max(400).nullable().optional(),
  guideName: z.string().max(200).nullable().optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
})

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params
    const store = getStore()
    const items = await store.list<Software>('software')
    const decoded = decodeURIComponent(id)
    const item = items.find((s) => s.id === decoded || s.slug === decoded)
    if (!item) throw new ApiError(404, 'Software not found.')

    const user: User | null = await getSessionUser()
    const isAdmin = user?.role === 'admin'
    if (!item.published && !isAdmin) throw new ApiError(404, 'Software not found.')

    const categories = await store.list<Category>('categories')

    // Per-user access state for the storefront.
    let requestStatus: 'none' | 'pending' | 'approved' | 'rejected' = 'none'
    if (user) {
      const requests = await store.list<SoftwareRequest>('software_requests')
      const mine = requests
        .filter((r) => r.userId === user.id && r.softwareId === item.id)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      if (mine.length > 0) requestStatus = mine[0].status === 'approved' ? 'approved' : mine[0].status
    }

    return ok({
      software: withCategory(item, categories),
      requestStatus,
      canDownload: isAdmin || item.type === 'free' || requestStatus === 'approved',
    })
  })
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, updateSchema)

    const store = getStore()
    const existing = await store.get<Software>('software', id)
    if (!existing) throw new ApiError(404, 'Software not found.')

    if (body.slug && body.slug !== existing.slug) {
      const all = await store.list<Software>('software')
      const slug = slugify(body.slug)
      if (all.some((s) => s.slug === slug && s.id !== id)) {
        throw new ApiError(409, 'A software item with this slug already exists.')
      }
      body.slug = slug
    }

    const patch = { ...body } as Partial<Software>
    if (patch.type === 'free') {
      patch.price = 0
    }

    const updated = await store.update<Software>('software', id, patch)
    return ok({ software: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    const removed = await store.remove('software', id)
    if (!removed) throw new ApiError(404, 'Software not found.')
    // Clean up related requests so no dangling records remain.
    await store.removeWhere('software_requests', (r) => r.softwareId === id)
    return ok({ success: true })
  })
}
