import { ApiError, handle, ok, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Media, MediaBucket } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    const media = await store.get<Media>('media', id)
    if (!media) throw new ApiError(404, 'Media not found.')
    return ok({ media })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    const media = await store.get<Media>('media', id)
    if (!media) throw new ApiError(404, 'Media not found.')
    if (media.path) {
      const bucket: MediaBucket = media.bucket === 'software-files' ? 'software-files' : 'media'
      await store.deleteUpload(bucket, media.path)
    }
    await store.remove('media', id)
    return ok({ success: true })
  })
}
