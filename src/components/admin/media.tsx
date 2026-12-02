'use client'

// Admin media library page — delegates to the shared MediaManager.

import { AdminHeader } from './bits'
import { MediaManager } from '@/components/shared/media-picker'

export default function MediaPage() {
  return (
    <div>
      <AdminHeader
        title="Media library"
        description="Upload and manage images, videos and documents used across the site."
        icon="Image"
      />
      <MediaManager />
    </div>
  )
}
