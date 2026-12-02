// ─────────────────────────────────────────────────────────────────────────────
// Software Store — list & create
// GET  /api/software            public list (published only; ?all=1 for admin)
//      ?q=&category=&type=&featured=1
// POST /api/software            admin create
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, slugify, withCategory } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Category, Software } from '@/lib/types'

export const dynamic = 'force-dynamic'

const createSchema = z.object({
  name: z.string().min(2, 'Name is required').max(120),
  slug: z.string().max(120).optional(),
  categoryId: z.string().optional(),
  type: z.enum(['free', 'paid']),
  price: z.number().min(0).max(1_000_000).default(0),
  comparePrice: z.number().min(0).max(1_000_000).optional(),
  currency: z.string().min(1).max(6).default('USD'),
  icon: z.string().max(400).optional(),
  image: z.string().max(100_000).optional(),
  shortDescription: z.string().min(2, 'Short description is required').max(300),
  description: z.string().max(20_000).default(''),
  features: z.array(z.string().max(300)).max(30).default([]),
  requirements: z.array(z.string().max(300)).max(20).default([]),
  version: z.string().max(40).optional(),
  fileUrl: z.string().max(400).optional(),
  fileName: z.string().max(200).optional(),
  fileSize: z.number().min(0).optional(),
  guideUrl: z.string().max(400).optional(),
  guideName: z.string().max(200).optional(),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  order: z.number().int().min(0).default(0),
})

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url)
    const all = url.searchParams.get('all') === '1'
    const q = (url.searchParams.get('q') || '').trim().toLowerCase()
    const categoryId = url.searchParams.get('category') || ''
    const type = url.searchParams.get('type') || ''
    const featured = url.searchParams.get('featured') === '1'

    if (all) await requireAdmin()

    const store = getStore()
    const [items, categories] = await Promise.all([
      store.list<Software>('software'),
      store.list<Category>('categories'),
    ])

    let rows = items.filter((s) => (all ? true : s.published))
    if (q) {
      rows = rows.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.shortDescription.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      )
    }
    if (categoryId) rows = rows.filter((s) => s.categoryId === categoryId)
    if (type === 'free' || type === 'paid') rows = rows.filter((s) => s.type === type)
    if (featured) rows = rows.filter((s) => s.featured)

    rows.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt < b.createdAt ? -1 : 1))

    return ok({
      software: rows.map((s) => withCategory(s, categories)),
      categories: categories
        .filter((c) => c.kind === 'software')
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()
    const body = await parseBody(req, createSchema)

    const store = getStore()
    const existing = await store.list<Software>('software')
    const slug = slugify(body.slug || body.name)
    if (existing.some((s) => s.slug === slug)) {
      throw new ApiError(409, 'A software item with this slug already exists.')
    }

    const created = await store.create<Software>('software', {
      name: body.name,
      slug,
      categoryId: body.categoryId || undefined,
      type: body.type,
      price: body.type === 'free' ? 0 : body.price,
      comparePrice: body.comparePrice,
      currency: body.currency || 'USD',
      icon: body.icon,
      image: body.image,
      shortDescription: body.shortDescription,
      description: body.description,
      features: body.features,
      requirements: body.requirements,
      version: body.version,
      fileUrl: body.fileUrl,
      fileName: body.fileName,
      fileSize: body.fileSize,
      guideUrl: body.guideUrl,
      guideName: body.guideName,
      downloads: 0,
      published: body.published,
      featured: body.featured,
      order: body.order,
    })

    return ok({ software: created }, 201)
  })
}
