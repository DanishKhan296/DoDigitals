import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Faq } from '@/lib/types'

export const dynamic = 'force-dynamic'

const schema = z.object({
  question: z.string().trim().min(5, 'Question is required').max(300),
  answer: z.string().trim().min(5, 'Answer is required').max(2000),
  order: z.number().int().min(0).default(0),
  visible: z.boolean().default(true),
})

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url)
    const wantsAll = url.searchParams.get('all') === '1'
    if (wantsAll) await requireAdmin()
    const faqs = await getStore().list<Faq>('faqs')
    faqs.sort((a, b) => a.order - b.order)
    return ok({ faqs: wantsAll ? faqs : faqs.filter((f) => f.visible) })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()
    const body = await parseBody(req, schema)
    const faq = await getStore().create<Faq>('faqs', body)
    return ok({ faq }, 201)
  })
}
