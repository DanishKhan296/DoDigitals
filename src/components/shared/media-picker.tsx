'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/client/api'
import type { Media } from '@/lib/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

// Admin media picker: pick from library or upload on the fly.
// value = media URL (string). onChange(url) when picked.
export function MediaPicker({
  value,
  onChange,
  label = 'Select media',
  folder = 'uploads',
  className,
}: {
  value?: string
  onChange: (url: string) => void
  label?: string
  folder?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [media, setMedia] = useState<Media[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { media: list } = await api.media.list()
      setMedia(list)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load media library')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) void load()
  }, [open, load])

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const { media: created } = await api.media.upload(file, folder)
      setMedia((prev) => [created, ...prev])
      onChange(created.url)
      toast.success('Uploaded successfully')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const filtered = media.filter((m) => m.name.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {value ? (
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border bg-muted">
          <img src={value} alt="Selected media" className="h-full w-full object-cover" />
        </div>
      ) : (
        <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg border border-dashed bg-muted/40 text-muted-foreground">
          <ImagePlus className="h-5 w-5" />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="rounded-full">
              <ImagePlus className="h-4 w-4" /> {label}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Media Library</DialogTitle>
              <DialogDescription>Upload a new file or pick an existing one.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Search files..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-9 max-w-56"
              />
              <input
                ref={inputRef}
                type="file"
                accept="image/*,video/*,application/pdf,.zip,.doc,.docx,.ppt,.pptx,audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void handleUpload(f)
                  e.target.value = ''
                }}
              />
              <Button type="button" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading} className="rounded-full">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                Upload new
              </Button>
            </div>
            <ScrollArea className="h-72 rounded-lg border">
              {loading ? (
                <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading library...
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex h-72 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  <ImagePlus className="h-8 w-8 opacity-50" />
                  No media yet — upload your first file.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 p-3 sm:grid-cols-4">
                  {filtered.map((m) => {
                    const isImage = m.mimeType.startsWith('image/')
                    const selected = value === m.url
                    return (
                      <div key={m.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => {
                            onChange(m.url)
                            setOpen(false)
                          }}
                          className={cn(
                            'block w-full overflow-hidden rounded-lg border-2 transition',
                            selected ? 'border-primary' : 'border-transparent hover:border-primary/40'
                          )}
                          title={m.name}
                        >
                          {isImage ? (
                            <img src={m.url} alt={m.name} className="aspect-square w-full object-cover" />
                          ) : (
                            <div className="flex aspect-square w-full flex-col items-center justify-center gap-1 bg-muted text-muted-foreground">
                              <span className="text-2xl">{m.mimeType.startsWith('video/') ? '🎬' : '📄'}</span>
                              <span className="max-w-full truncate px-1 text-[10px]">{m.name}</span>
                            </div>
                          )}
                        </button>
                        {selected ? (
                          <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="h-3 w-3" />
                          </span>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </DialogContent>
        </Dialog>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 rounded-full text-muted-foreground"
            onClick={() => onChange('')}
          >
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  )
}

// Standalone admin media manager grid (used in Admin → Media)
export function MediaManager() {
  const [media, setMedia] = useState<Media[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { media: list } = await api.media.list()
      setMedia(list)
    } catch {
      toast.error('Failed to load media library')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleUpload = async (files: FileList) => {
    setUploading(true)
    try {
      for (const file of Array.from(files).slice(0, 8)) {
        const { media: created } = await api.media.upload(file, 'uploads')
        setMedia((prev) => [created, ...prev])
      }
      toast.success('Upload complete')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (m: Media) => {
    try {
      await api.media.remove(m.id)
      setMedia((prev) => prev.filter((x) => x.id !== m.id))
      toast.success('Media deleted')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Delete failed')
    }
  }

  const filtered = media.filter((m) => m.name.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search media..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-9 max-w-64"
        />
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*,application/pdf,.zip,.doc,.docx,.ppt,.pptx,audio/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) void handleUpload(e.target.files)
            e.target.value = ''
          }}
        />
        <Button size="sm" onClick={() => inputRef.current?.click()} disabled={uploading} className="rounded-full">
          {uploading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-1 h-4 w-4" />}
          Upload media
        </Button>
        <span className="text-xs text-muted-foreground">{media.length} files</span>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading...
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground">
          <ImagePlus className="h-8 w-8 opacity-50" /> No media files yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((m) => (
            <div key={m.id} className="group relative overflow-hidden rounded-xl border bg-card">
              {m.mimeType.startsWith('image/') ? (
                <img src={m.url} alt={m.name} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 bg-muted text-muted-foreground">
                  <span className="text-3xl">{m.mimeType.startsWith('video/') ? '🎬' : '📄'}</span>
                  <span className="text-xs font-medium">{m.mimeType.split('/')[1] ?? 'file'}</span>
                </div>
              )}
              <div className="p-2">
                <p className="truncate text-xs font-medium" title={m.name}>
                  {m.name}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {(m.size / 1024).toFixed(0)} KB · {m.folder}
                </p>
              </div>
              <div className="absolute inset-x-0 top-0 flex justify-end gap-1 p-1.5 opacity-0 transition group-hover:opacity-100">
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  className="h-7 w-7 rounded-full"
                  onClick={() => void handleDelete(m)}
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
