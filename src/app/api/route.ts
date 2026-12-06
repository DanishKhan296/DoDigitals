
import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, slugify } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { PortfolioCategory } from '@/lib/types'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(300).optional(),
  order: z.number().int().min(0).default(0),
  visible: z.boolean().default(true),
})

export async function GET(req: Request) {
  return handle(async () => {
    const all = new URL(req.url).searchParams.get('all') === '1'

    if (all) await requireAdmin()

    const categories = await getStore().list<PortfolioCategory>(
      'portfolio_categories'
    )

    const result = categories
      .filter((category) => all || category.visible)
      .sort((a, b) => a.order - b.order)

    return ok({ categories: result })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()

    const body = await parseBody(req, schema)
    const store = getStore()
    const existing = await store.list<PortfolioCategory>(
      'portfolio_categories'
    )

    let slug = slugify(body.slug || body.name)

    if (existing.some((category) => category.slug === slug)) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    }

    const category = await store.create<PortfolioCategory>(
      'portfolio_categories',
      { ...body, slug }
    )

    return ok({ category }, 201)
  })
}
