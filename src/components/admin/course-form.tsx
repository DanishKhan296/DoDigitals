'use client'

// Shared course form values + field renderer used by Courses manager and Course editor.
// Includes the content-type selector: standard (modules & lessons), PDF course
// (uploaded file in the private course-files bucket) or video course (uploaded
// file or external video link).

import { useRef, useState } from 'react'
import { FileText, Loader2, UploadCloud, X } from 'lucide-react'
import { toast } from 'sonner'
import type { Course, CourseContentType, CourseLevel, CourseType } from '@/lib/types'
import type { Category } from '@/lib/types'
import type { CourseInput } from '@/lib/client/api'
import { api, ApiError } from '@/lib/client/api'
import { Field, SwitchField } from './bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { MediaPicker } from '@/components/shared/media-picker'

export interface CourseFormValues {
  title: string
  categoryId: string
  level: CourseLevel
  type: CourseType
  price: number
  comparePrice: number
  currency: string
  thumbnail: string
  shortDescription: string
  description: string
  outcomesText: string
  requirementsText: string
  language: string
  durationHours: number
  contentType: CourseContentType
  contentFileUrl: string
  contentFileName: string
  contentFileSize: number
  contentLink: string
  published: boolean
  featured: boolean
  order: number
}

export const COURSE_LEVELS: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'All Levels']

export function emptyCourseForm(): CourseFormValues {
  return {
    title: '',
    categoryId: '',
    level: 'Beginner',
    type: 'paid',
    price: 0,
    comparePrice: 0,
    currency: 'USD',
    thumbnail: '',
    shortDescription: '',
    description: '',
    outcomesText: '',
    requirementsText: '',
    language: 'English',
    durationHours: 0,
    contentType: 'standard',
    contentFileUrl: '',
    contentFileName: '',
    contentFileSize: 0,
    contentLink: '',
    published: true,
    featured: false,
    order: 0,
  }
}

export function courseToForm(course: Course): CourseFormValues {
  return {
    title: course.title,
    categoryId: course.categoryId ?? '',
    level: course.level,
    type: course.type,
    price: course.price,
    comparePrice: course.comparePrice ?? 0,
    currency: course.currency,
    thumbnail: course.thumbnail ?? '',
    shortDescription: course.shortDescription,
    description: course.description,
    outcomesText: course.outcomes.join('\n'),
    requirementsText: course.requirements.join('\n'),
    language: course.language,
    durationHours: course.durationHours,
    contentType: course.contentType ?? 'standard',
    contentFileUrl: course.contentFileUrl ?? '',
    contentFileName: course.contentFileName ?? '',
    contentFileSize: course.contentFileSize ?? 0,
    contentLink: course.contentLink ?? '',
    published: course.published,
    featured: course.featured,
    order: course.order,
  }
}

export function formToCoursePayload(form: CourseFormValues): CourseInput {
  const standard = form.contentType === 'standard'
  const isPdf = form.contentType === 'pdf'
  const isVideo = form.contentType === 'video'
  return {
    title: form.title.trim(),
    categoryId: form.categoryId || undefined,
    level: form.level,
    type: form.type,
    price: form.type === 'free' ? 0 : Number.isFinite(form.price) ? form.price : 0,
    comparePrice:
      form.type === 'free' || !form.comparePrice || !Number.isFinite(form.comparePrice) ? undefined : form.comparePrice,
    currency: form.currency.trim() || 'USD',
    thumbnail: form.thumbnail || undefined,
    shortDescription: form.shortDescription.trim(),
    description: form.description,
    outcomes: form.outcomesText.split('\n').map((s) => s.trim()).filter(Boolean),
    requirements: form.requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
    language: form.language.trim() || 'English',
    durationHours: Number.isFinite(form.durationHours) ? form.durationHours : 0,
    contentType: form.contentType,
    // null explicitly CLEARS a stored value server-side; undefined leaves it untouched.
    contentFileUrl: standard ? null : form.contentFileUrl || null,
    contentFileName: !standard && form.contentFileUrl ? form.contentFileName || null : null,
    contentFileSize: !standard && form.contentFileUrl && form.contentFileSize ? form.contentFileSize : null,
    contentLink: isVideo ? form.contentLink.trim() || null : null,
    published: form.published,
    featured: form.featured,
    order: Number.isFinite(form.order) ? form.order : 0,
  }
}

/** Uploads a PDF / video into the PRIVATE `course-files` bucket and stores its path. */
function PrivateFileField({
  fileUrl,
  fileName,
  fileSize,
  accept,
  onPicked,
  onClear,
  label,
}: {
  fileUrl: string
  fileName?: string
  fileSize?: number
  accept: string
  onPicked: (path: string, name: string, size: number) => void
  onClear: () => void
  label: string
}) {
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const { media } = await api.media.upload(file, 'course-files', 'course-files')
      onPicked(media.path, file.name, file.size)
      toast.success('File uploaded securely')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleUpload(f)
          e.target.value = ''
        }}
      />
      {fileUrl ? (
        <div className="flex min-w-0 items-center gap-3 rounded-xl border bg-muted/30 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="max-w-56 truncate text-sm font-medium" title={fileName}>
              {fileName || 'Uploaded file'}
            </p>
            {fileSize ? (
              <p className="text-xs text-muted-foreground">{(fileSize / (1024 * 1024)).toFixed(2)} MB</p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-3 py-2.5 text-muted-foreground">
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span className="text-sm">No file uploaded yet</span>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UploadCloud className="h-4 w-4" aria-hidden="true" />}
          {fileUrl ? 'Replace file' : label}
        </Button>
        {fileUrl ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 rounded-full text-muted-foreground hover:text-red-600"
            onClick={onClear}
          >
            <X className="h-4 w-4" aria-hidden="true" /> Remove
          </Button>
        ) : null}
      </div>
      <p className="w-full text-xs text-muted-foreground">
        Files are stored in a private bucket — only enrolled students and admins can access them.
      </p>
    </div>
  )
}

export function CourseFormFields({
  values,
  onChange,
  categories,
}: {
  values: CourseFormValues
  onChange: (patch: Partial<CourseFormValues>) => void
  categories: Category[]
}) {
  const free = values.type === 'free'
  const isPdf = values.contentType === 'pdf'
  const isVideo = values.contentType === 'video'
  return (
    <div className="space-y-4">
      <Field label="Title">
        <Input value={values.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="e.g. Full-Stack Web Development" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <Select value={values.categoryId || 'none'} onValueChange={(v) => onChange({ categoryId: v === 'none' ? '' : v })}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No category</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Level">
          <Select value={values.level} onValueChange={(v) => onChange({ level: v as CourseLevel })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COURSE_LEVELS.map((l) => (
                <SelectItem key={l} value={l}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type">
          <Select value={values.type} onValueChange={(v) => onChange({ type: v as CourseType })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Language">
          <Input value={values.language} onChange={(e) => onChange({ language: e.target.value })} placeholder="English" />
        </Field>
      </div>

      <Field
        label="Course content"
        hint="Standard courses build a curriculum from modules and lessons. PDF and video courses deliver a single file or link instead."
      >
        <Select
          value={values.contentType}
          onValueChange={(v) => onChange({ contentType: v as CourseContentType })}
        >
          <SelectTrigger className="w-full sm:max-w-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="standard">Standard — modules & lessons</SelectItem>
            <SelectItem value="pdf">PDF course — upload PDF files</SelectItem>
            <SelectItem value="video">Video course — video file or link</SelectItem>
          </SelectContent>
        </Select>
      </Field>

      {isPdf ? (
        <Field label="Course PDF" hint="The PDF your students download after enrolling. Maximum 100 MB.">
          <PrivateFileField
            fileUrl={values.contentFileUrl}
            fileName={values.contentFileName}
            fileSize={values.contentFileSize}
            accept="application/pdf"
            label="Upload PDF"
            onPicked={(path, name, size) =>
              onChange({ contentFileUrl: path, contentFileName: name, contentFileSize: size })
            }
            onClear={() => onChange({ contentFileUrl: '', contentFileName: '', contentFileSize: 0 })}
          />
        </Field>
      ) : null}

      {isVideo ? (
        <div className="space-y-4 rounded-xl border bg-muted/30 p-4">
          <Field label="Upload video file" hint="MP4, WebM or MOV — stored securely and streamed to enrolled students.">
            <PrivateFileField
              fileUrl={values.contentFileUrl}
              fileName={values.contentFileName}
              fileSize={values.contentFileSize}
              accept="video/*"
              label="Upload video"
              onPicked={(path, name, size) =>
                onChange({ contentFileUrl: path, contentFileName: name, contentFileSize: size })
              }
              onClear={() => onChange({ contentFileUrl: '', contentFileName: '', contentFileSize: 0 })}
            />
          </Field>
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">or</span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>
          <Field
            label="Video link"
            hint="YouTube, Vimeo or a direct video URL. Used when no file is uploaded; the link is only revealed to enrolled students."
          >
            <Input
              value={values.contentLink}
              onChange={(e) => onChange({ contentLink: e.target.value })}
              placeholder="https://youtube.com/watch?v=..."
              inputMode="url"
            />
          </Field>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={`Price (${values.currency || 'USD'})`}>
          <Input
            type="number"
            min={0}
            value={values.price}
            disabled={free}
            onChange={(e) => onChange({ price: e.target.valueAsNumber })}
          />
        </Field>
        <Field label="Compare-at price" hint="Optional strike-through price.">
          <Input
            type="number"
            min={0}
            value={values.comparePrice}
            disabled={free}
            onChange={(e) => onChange({ comparePrice: e.target.valueAsNumber })}
          />
        </Field>
        <Field label="Currency">
          <Input
            value={values.currency}
            onChange={(e) => onChange({ currency: e.target.value.toUpperCase() })}
            placeholder="USD"
            maxLength={3}
          />
        </Field>
      </div>

      <Field label="Thumbnail">
        <MediaPicker
          value={values.thumbnail}
          onChange={(thumbnail) => onChange({ thumbnail })}
          label="Pick thumbnail"
          folder="courses"
        />
      </Field>

      <Field label="Short description" hint="Shown on course cards.">
        <Textarea
          rows={2}
          value={values.shortDescription}
          onChange={(e) => onChange({ shortDescription: e.target.value })}
          placeholder="One or two sentences describing the course."
        />
      </Field>

      <Field label="Full description">
        <Textarea
          rows={4}
          value={values.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Detailed course description."
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Outcomes" hint="One per line.">
          <Textarea
            rows={4}
            value={values.outcomesText}
            onChange={(e) => onChange({ outcomesText: e.target.value })}
            placeholder={'Build a full website\nDeploy to production'}
          />
        </Field>
        <Field label="Requirements" hint="One per line.">
          <Textarea
            rows={4}
            value={values.requirementsText}
            onChange={(e) => onChange({ requirementsText: e.target.value })}
            placeholder={'A laptop\nBasic computer skills'}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Duration (hours)">
          <Input
            type="number"
            min={0}
            step={0.5}
            value={values.durationHours}
            onChange={(e) => onChange({ durationHours: e.target.valueAsNumber })}
          />
        </Field>
        <Field label="Order" hint="Lower numbers appear first in lists.">
          <Input
            type="number"
            value={values.order}
            onChange={(e) => onChange({ order: e.target.valueAsNumber })}
          />
        </Field>
      </div>

      <SwitchField
        label="Published"
        description="Visible to students on the public site."
        checked={values.published}
        onChange={(published) => onChange({ published })}
      />
      <SwitchField
        label="Featured"
        description="Highlighted on the courses page."
        checked={values.featured}
        onChange={(featured) => onChange({ featured })}
      />
    </div>
  )
}
