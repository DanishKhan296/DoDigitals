
import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, slugify } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { PortfolioCategory, PortfolioProject } from '@/lib/types'

const updateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().max(120).optional(),
  categoryId: z.string().min(1).optional(),
  description: z.string().trim().max(4000).optional(),
  image: z.string().trim().min(1).max(100000).optional(),
  projectUrl: z.string().trim().max(2000).optional(),
  order: z.number().int().min(0).optional(),
  visible: z.boolean().optional(),
  featured: z.boolean().optional(),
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

    const existing = await store.get<PortfolioProject>(
      'portfolio_projects',
      id
    )

    if (!existing) {
      throw new ApiError(404, 'Portfolio project not found.')
    }

    if (body.categoryId) {
      const categories = await store.list<PortfolioCategory>(
        'portfolio_categories'
      )

      if (!categories.some((category) => category.id === body.categoryId)) {
        throw new ApiError(400, 'Please select a valid portfolio category.')
      }
    }

    const patch: Partial<PortfolioProject> = {
      ...body,
      projectUrl: body.projectUrl || undefined,
    }

    if (body.title || body.slug) {
      const slug = slugify(body.slug || body.title || existing.title)
      const projects = await store.list<PortfolioProject>('portfolio_projects')

      if (projects.some((project) => project.id !== id && project.slug === slug)) {
        throw new ApiError(409, 'A project with this slug already exists.')
      }

      patch.slug = slug
    }

    const project = await store.update<PortfolioProject>(
      'portfolio_projects',
      id,
      patch
    )

    if (!project) {
      throw new ApiError(404, 'Portfolio project not found.')
    }

    return ok({ project })
  })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    await requireAdmin()

    const { id } = await params
    const success = await getStore().remove('portfolio_projects', id)

    if (!success) {
      throw new ApiError(404, 'Portfolio project not found.')
    }

    return ok({ success: true })
  })
}
