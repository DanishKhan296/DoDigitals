
import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, slugify } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { PortfolioCategory, PortfolioProject } from '@/lib/types'

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(300).optional(),
  order: z.number().int().min(0).optional(),
  visible: z.boolean().optional(),
})

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    await requireAdmin()

    const { id } = await params
    const body = await parseBody(req, updateSchema)
    const store = getStore()

    const existing = await store.get<PortfolioCategory>(
      'portfolio_categories',
      id
    )

    if (!existing) {
      throw new ApiError(404, 'Portfolio category not found.')
    }

    const categories = await store.list<PortfolioCategory>(
      'portfolio_categories'
    )

    const slug = body.slug || (body.name ? slugify(body.name) : undefined)

    if (slug && categories.some((c) => c.id !== id && c.slug === slug)) {
      throw new ApiError(409, 'This category name already exists.')
    }

    const category = await store.update<PortfolioCategory>(
      'portfolio_categories',
      id,
      { ...body, ...(slug ? { slug } : {}) }
    )

    return ok({ category })
  })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    await requireAdmin()

    const { id } = await params
    const store = getStore()

    const projects = await store.list<PortfolioProject>(
      'portfolio_projects'
    )

    if (projects.some((project) => project.categoryId === id)) {
      throw new ApiError(
        400,
        'This category has projects. Move or delete those projects first.'
      )
    }

    const success = await store.remove('portfolio_categories', id)

    if (!success) {
      throw new ApiError(404, 'Portfolio category not found.')
    }

    return ok({ success: true })
  })
}
