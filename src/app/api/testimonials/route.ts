import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Testimonial } from '@/lib/types'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  role: z.string().trim().max(80).default(''),
  company: z.string().trim().max(80).optional(),
  avatar: z.string().trim().max(600).optional(),
  quote: z.string().trim().min(10, 'Quote is required').max(1000),
  rating: z.number().int().min(1).max(5).default(5),
  order: z.number().int().min(0).default(0),
  visible: z.boolean().default(true),
})

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url)
    const wantsAll = url.searchParams.get('all') === '1'
    if (wantsAll) await requireAdmin()
    const testimonials = await getStore().list<Testimonial>('testimonials')
    testimonials.sort((a, b) => a.order - b.order)
    return ok({ testimonials: wantsAll ? testimonials : testimonials.filter((t) => t.visible) })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()
    const body = await parseBody(req, schema)
    const testimonial = await getStore().create<Testimonial>('testimonials', {
      ...body,
      avatar: body.avatar ?? undefined,
      company: body.company ?? undefined,
    })
    return ok({ testimonial }, 201)
  })
}
