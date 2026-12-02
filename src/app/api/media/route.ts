import { ApiError, handle, ok, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Media, MediaBucket } from '@/lib/types'

export const dynamic = 'force-dynamic'

const BUCKETS: MediaBucket[] = ['media', 'software-files', 'certificates', 'course-files']

export async function GET() {
  return handle(async () => {
    await requireAdmin()
    const media = await getStore().list<Media>('media')
    media.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return ok({ media })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin()
    const formData = await req.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      throw new ApiError(400, 'No file provided.')
    }
    const folder = String(formData.get('folder') ?? 'uploads').slice(0, 40) || 'uploads'
    const bucketRaw = String(formData.get('bucket') ?? 'media')
    const bucket: MediaBucket = (BUCKETS as string[]).includes(bucketRaw)
      ? (bucketRaw as MediaBucket)
      : 'media'

    const store = getStore()
    const saved = await store.saveUpload(file, folder, bucket)
    const record = await store.create<Media>('media', {
      name: file.name.slice(0, 120) || 'file',
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      storage: saved.storage,
      bucket: saved.bucket,
      url: saved.url,
      path: saved.path,
      folder,
      uploadedBy: admin.id,
    })
    return ok({ media: record }, 201)
  })
}
