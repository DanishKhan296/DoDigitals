
import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, slugify } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { PortfolioCategory, PortfolioProject } from '@/lib/types'

export const dynamic = 'force-dynamic'

const createSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(120).optional(),
  categoryId: z.string().min(1),
  description: z.string().trim().max(4000).default(''),
  image: z.string().trim().min(1).max(100000),
  projectUrl: z.string().trim().max(2000).optional(),
  order: z.number().int().min(0).default(0),
  visible: z.boolean().default(true),
  featured: z.boolean().default(false),
})

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url)
    const all = url.searchParams.get('all') === '1'

    if (all) await requireAdmin()

    const store = getStore()
    const projects = await store.list<PortfolioProject>('portfolio_projects')

    const rows = projects
      .filter((project) => all || project.visible)
      .sort((a, b) => a.order - b.order)

    return ok({ projects: rows })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin()

    const body = await parseBody(req, createSchema)
    const store = getStore()

    const [existing, categories] = await Promise.all([
      store.list<PortfolioProject>('portfolio_projects'),
      store.list<PortfolioCategory>('portfolio_categories'),
    ])

    if (!categories.some((category) => category.id === body.categoryId)) {
      throw new ApiError(400, 'Please select a valid portfolio category.')
    }

    let slug = slugify(body.slug || body.title)

    if (existing.some((project) => project.slug === slug)) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    }

    const project = await store.create<PortfolioProject>(
      'portfolio_projects',
      {
        ...body,
        slug,
        projectUrl: body.projectUrl || undefined,
      }
    )

    return ok({ project }, 201)
  })
}
