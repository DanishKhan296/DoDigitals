import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'

export const dynamic = 'force-dynamic'

// Public: returns the full CMS settings map (it only contains public content)
export async function GET() {
  return handle(async () => {
    const settings = await getStore().getSettings()
    return ok({ settings })
  })
}

const schema = z.object({
  items: z.array(z.object({ key: z.string().min(1), value: z.unknown() })).min(1, 'Provide at least one setting'),
})

// Admin: bulk upsert settings
export async function PUT(req: Request) {
  return handle(async () => {
    await requireAdmin()
    const body = await parseBody(req, schema)
    const store = getStore()
    for (const item of body.items) {
      await store.setSetting(item.key, item.value)
    }
    const settings = await store.getSettings()
    return ok({ settings })
  })
}
