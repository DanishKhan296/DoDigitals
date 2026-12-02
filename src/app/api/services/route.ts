import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin, slugify } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Service } from '@/lib/types'

export const dynamic = 'force-dynamic'

const baseSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(120),
  shortDescription: z.string().trim().min(2, 'Short description is required').max(300),
  description: z.string().trim().max(4000).default(''),
  icon: z.string().trim().max(60).default('Sparkles'),
  image: z.string().trim().max(600).optional(),
  features: z.array(z.string().trim().max(120)).max(12).default([]),
  order: z.number().int().min(0).default(0),
  visible: z.boolean().default(true),
  featured: z.boolean().default(false),
})

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url)
    const wantsAll = url.searchParams.get('all') === '1'
    if (wantsAll) await requireAdmin()
    const services = await getStore().list<Service>('services')
    services.sort((a, b) => a.order - b.order)
    return ok({ services: wantsAll ? services : services.filter((s) => s.visible) })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()
    const body = await parseBody(req, baseSchema)
    const store = getStore()
    const existing = await store.list<Service>('services')
    let slug = slugify(body.title)
    if (existing.some((s) => s.slug === slug)) slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    const service = await store.create<Service>('services', { ...body, slug, image: body.image ?? undefined })
    return ok({ service }, 201)
  })
}
