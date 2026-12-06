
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

const toolSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(120).optional(),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(2000),
  icon: z.string().trim().max(100).default('Wrench'),
  published: z.boolean().default(false),
  order: z.number().int().default(0),

  html: z.string().max(100000).default(''),
  css: z.string().max(50000).default(''),
  javascript: z.string().max(300000).default(''),
})

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url)
    const showAll = url.searchParams.get('all') === '1'

    if (showAll) {
      await requireAdmin()
    }

    const store = getStore()
    let tools = await store.list<Tool>('tools')

    if (!showAll) {
      tools = tools.filter((tool) => tool.published)
    }

    const q = url.searchParams.get('q')?.toLowerCase().trim()
    const category = url.searchParams.get('category')

    if (q) {
      tools = tools.filter((tool) =>
        `${tool.title} ${tool.description} ${tool.category}`
          .toLowerCase()
          .includes(q),
      )
    }

    if (category && category !== 'All') {
      tools = tools.filter((tool) => tool.category === category)
    }

    tools.sort((a, b) => a.order - b.order)

    return ok({ tools })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()

    const body = await parseBody(req, toolSchema)
    const store = getStore()
    const slug = slugify(body.slug || body.title)

    const existing = await store.list<Tool>('tools')

    if (existing.some((tool) => tool.slug === slug)) {
      throw new ApiError(409, 'A tool with this slug already exists.')
    }

    const now = new Date().toISOString()

    const tool = await store.create<Tool>('tools', {
      title: body.title,
      slug,
      category: body.category,
      description: body.description,
      icon: body.icon,
      published: body.published,
      order: body.order,
      html: body.html,
      css: body.css,
      javascript: body.javascript,
      createdAt: now,
      updatedAt: now,
    })

    return ok({ tool }, 201)
  })
}
