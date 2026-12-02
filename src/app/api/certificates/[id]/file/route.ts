// ─────────────────────────────────────────────────────────────────────────────
// Certificate file upload (admin) + entitlement-checked access (owner/admin)
//
// POST /api/certificates/:id/file — admin uploads the issued certificate
//        (PDF or image) into the PRIVATE `certificates` bucket.
// GET  /api/certificates/:id/file — the owning student (or an admin) receives a
//        short-lived signed URL for the certificate. External URLs redirect.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server'
import { ApiError, handle, ok, requireAdmin, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { CertificateApplication, Media } from '@/lib/types'

export const dynamic = 'force-dynamic'

const MAX_CERTIFICATE_BYTES = 25 * 1024 * 1024 // 25 MB

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin()
    const { id } = await params
    const formData = await req.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) throw new ApiError(400, 'No file provided.')
    if (file.size > MAX_CERTIFICATE_BYTES) {
      throw new ApiError(400, 'Certificate file is too large (maximum 25 MB).')
    }
    const isPdf = file.type === 'application/pdf'
    const isImage = file.type.startsWith('image/')
    if (!isPdf && !isImage) {
      throw new ApiError(400, 'Certificates must be a PDF or an image file.')
    }

    const store = getStore()
    const application = await store.get<CertificateApplication>('certificate_applications', id)
    if (!application) throw new ApiError(404, 'Certificate application not found.')

    const saved = await store.saveUpload(file, 'certificates', 'certificates')

    // Replace: remove the previous file from the private bucket (best effort).
    if (
      application.certificateUrl &&
      !/^https?:\/\//i.test(application.certificateUrl) &&
      application.certificateUrl !== saved.path
    ) {
      await store.deleteUpload('certificates', application.certificateUrl).catch(() => null)
    }

    const updated = await store.update<CertificateApplication>(
      'certificate_applications',
      id,
      {
        certificateUrl: saved.path,
        certificateName: file.name.slice(0, 160) || 'certificate',
      }
    )

    // Track the upload in the media library for auditing.
    await store
      .create<Media>('media', {
        name: file.name.slice(0, 120) || 'certificate',
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        storage: saved.storage,
        bucket: saved.bucket,
        url: saved.url,
        path: saved.path,
        folder: 'certificates',
        uploadedBy: admin.id,
      })
      .catch(() => null)

    return ok({ application: updated }, 201)
  })
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser()
    const { id } = await params
    const store = getStore()
    const application = await store.get<CertificateApplication>('certificate_applications', id)
    if (!application) throw new ApiError(404, 'Certificate application not found.')

    const isOwner = application.userId === user.id
    const isAdmin = user.role === 'admin'
    if (!isOwner && !isAdmin) {
      throw new ApiError(403, 'You can only access your own certificates.')
    }
    if (!application.certificateUrl) {
      throw new ApiError(404, 'The certificate file has not been uploaded yet.')
    }

    // External URL (http/https) → redirect; otherwise sign a private-bucket URL.
    if (/^https?:\/\//i.test(application.certificateUrl)) {
      return NextResponse.redirect(application.certificateUrl, 302)
    }
    const signed = await store.getSignedUrl('certificates', application.certificateUrl, 600)
    return ok({ url: signed, fileName: application.certificateName ?? 'certificate' })
  })
}

// Keep DELETE unsupported here — file removal happens through DELETE /api/certificates/:id
export async function DELETE() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
}
