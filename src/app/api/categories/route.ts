import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin, slugify } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Category } from '@/lib/types'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  description: z.string().trim().max(300).optional(),
  kind: z.enum(['course', 'software']).optional(),
  order: z.number().int().min(0).default(0),
})

export async function GET() {
  return handle(async () => {
    const categories = await getStore().list<Category>('categories')
    categories.sort((a, b) => a.order - b.order)
    return ok({ categories })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()
    const body = await parseBody(req, schema)
    const store = getStore()
    const existing = await store.list<Category>('categories')
    let slug = slugify(body.name)
    if (existing.some((c) => c.slug === slug)) slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    const category = await store.create<Category>('categories', { ...body, slug })
    return ok({ category }, 201)
  })
}
