'use client'

// Course editor: course info + inline category manager + curriculum builder (modules/lessons).

import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  FileText,
  FolderPlus,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  Video as VideoIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Category, CourseDetail, LessonContentType, LessonMeta, ModuleWithLessons } from '@/lib/types'
import { navigateTo } from '@/hooks/use-hash-route'
import { AdminHeader, ConfirmDialog, Field, ReorderButtons, TagBadge, toastError } from './bits'
import { CourseFormFields, courseToForm, formToCoursePayload, type CourseFormValues } from './course-form'
import { PageLoader } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { MediaPicker } from '@/components/shared/media-picker'

// ─── Small sub-dialogs ───────────────────────────────────────────────────────

interface CategoryDialogState {
  open: boolean
  editing: Category | null
  name: string
  description: string
  order: number
}

// ─── Lesson dialog ───────────────────────────────────────────────────────────

interface LessonForm {
  moduleId: string
  title: string
  contentType: LessonContentType
  videoUrl: string
  content: string
  duration: number
  freePreview: boolean
  resourceName: string
  resourceUrl: string
}

function emptyLessonForm(moduleId: string): LessonForm {
  return {
    moduleId,
    title: '',
    contentType: 'video',
    videoUrl: '',
    content: '',
    duration: 10,
    freePreview: false,
    resourceName: '',
    resourceUrl: '',
  }
}

interface LessonDialogState {
  open: boolean
  mode: 'create' | 'edit'
  defaultModuleId: string
  lessonId?: string
}

function LessonDialog({
  state,
  modules,
  courseId,
  onClose,
  onSaved,
}: {
  state: LessonDialogState
  modules: ModuleWithLessons[]
  courseId: string
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [form, setForm] = useState<LessonForm>(() => emptyLessonForm(state.defaultModuleId))
  const [loadingLesson, setLoadingLesson] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!state.open) return
    if (state.mode === 'create') {
      setForm(emptyLessonForm(state.defaultModuleId))
      return
    }
    let cancelled = false
    setLoadingLesson(true)
    api.lessons
      .get(state.lessonId ?? '')
      .then(({ lesson }) => {
        if (cancelled) return
        setForm({
          moduleId: lesson.moduleId,
          title: lesson.title,
          contentType: lesson.contentType,
          videoUrl: lesson.videoUrl ?? '',
          content: lesson.content ?? '',
          duration: lesson.duration ?? 0,
          freePreview: lesson.freePreview,
          resourceName: lesson.resourceName ?? '',
          resourceUrl: lesson.resourceUrl ?? '',
        })
      })
      .catch((err: unknown) => {
        if (!cancelled) toastError(err, 'Failed to load lesson')
      })
      .finally(() => {
        if (!cancelled) setLoadingLesson(false)
      })
    return () => {
      cancelled = true
    }
  }, [state.open, state.mode, state.defaultModuleId, state.lessonId])

  const save = async () => {
    if (!form.title.trim()) {
      toast.error('Lesson title is required')
      return
    }
    if (!form.moduleId) {
      toast.error('Choose a module for this lesson')
      return
    }
    setSaving(true)
    const base = {
      moduleId: form.moduleId,
      title: form.title.trim(),
      contentType: form.contentType,
      videoUrl: form.contentType === 'video' ? form.videoUrl.trim() || undefined : undefined,
      content: form.contentType === 'text' ? form.content : undefined,
      duration: form.duration > 0 ? form.duration : undefined,
      freePreview: form.freePreview,
      resourceName: form.resourceName.trim() || undefined,
      resourceUrl: form.resourceUrl.trim() || undefined,
    }
    try {
      if (state.mode === 'create') {
        const target = modules.find((m) => m.id === form.moduleId)
        const nextOrder = target ? Math.max(0, ...target.lessons.map((l) => l.order)) + 1 : 1
        await api.courses.createLesson(courseId, { ...base, order: nextOrder })
        toast.success('Lesson added')
      } else {
        await api.courses.updateLesson(state.lessonId ?? '', base)
        toast.success('Lesson updated')
      }
      await onSaved()
      onClose()
    } catch (err) {
      toastError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={state.open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto scrollbar-thin rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading">{state.mode === 'create' ? 'Add lesson' : 'Edit lesson'}</DialogTitle>
          <DialogDescription>
            Video lessons accept any mp4 URL or a video picked from the media library. Text lessons use the content field.
          </DialogDescription>
        </DialogHeader>

        {loadingLesson ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading lesson...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Module">
                <Select value={form.moduleId} onValueChange={(moduleId) => setForm((f) => ({ ...f, moduleId }))}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select module" />
                  </SelectTrigger>
                  <SelectContent>
                    {modules.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Content type">
                <Select
                  value={form.contentType}
                  onValueChange={(ct) => setForm((f) => ({ ...f, contentType: ct as LessonContentType }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="text">Text / Article</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Title">
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Setting up your environment"
              />
            </Field>

            {form.contentType === 'video' ? (
              <>
                <Field
                  label="Video URL"
                  hint="Any direct mp4 URL works — or pick an uploaded video from the library below."
                >
                  <Input
                    value={form.videoUrl}
                    onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                    placeholder="https://example.com/lesson-01.mp4"
                  />
                </Field>
                <MediaPicker
                  value={form.videoUrl}
                  onChange={(videoUrl) => setForm((f) => ({ ...f, videoUrl }))}
                  label="Pick uploaded video"
                  folder="videos"
                />
              </>
            ) : (
              <Field label="Lesson content" hint="Supports plain text and line breaks.">
                <Textarea
                  rows={7}
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Write the lesson content here..."
                />
              </Field>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Duration (minutes)">
                <Input
                  type="number"
                  min={0}
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: e.target.valueAsNumber }))}
                />
              </Field>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={form.freePreview} onCheckedChange={(freePreview) => setForm((f) => ({ ...f, freePreview }))} aria-label="Free preview" />
                  Free preview
                </label>
              </div>
            </div>

            <Separator />
            <p className="text-xs text-muted-foreground">
              Optional downloadable resource (PDF, zip, source files...).
            </p>
            <Field label="Resource name">
              <Input
                value={form.resourceName}
                onChange={(e) => setForm((f) => ({ ...f, resourceName: e.target.value }))}
                placeholder="e.g. Starter files.zip"
              />
            </Field>
            <Field label="Resource file">
              <MediaPicker
                value={form.resourceUrl}
                onChange={(resourceUrl) => setForm((f) => ({ ...f, resourceUrl }))}
                label="Pick resource file"
                folder="resources"
              />
            </Field>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button className="rounded-full" onClick={() => void save()} disabled={saving || loadingLesson || !form.title.trim()}>
            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
            {state.mode === 'create' ? 'Add lesson' : 'Save changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main page ───────────────────────────────────────────────────────────────

export default function CourseEditorPage({ courseId }: { courseId: string }) {
  const [detail, setDetail] = useState<CourseDetail | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const [infoForm, setInfoForm] = useState<CourseFormValues | null>(null)
  const [savingInfo, setSavingInfo] = useState(false)

  const [categoryDialog, setCategoryDialog] = useState<CategoryDialogState>({
    open: false,
    editing: null,
    name: '',
    description: '',
    order: 0,
  })
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null)
  const [deletingCategory, setDeletingCategory] = useState(false)

  const [moduleDialog, setModuleDialog] = useState<{ open: boolean; editing: ModuleWithLessons | null; title: string; description: string }>({
    open: false,
    editing: null,
    title: '',
    description: '',
  })
  const [savingModule, setSavingModule] = useState(false)
  const [deleteModule, setDeleteModule] = useState<ModuleWithLessons | null>(null)
  const [deletingModule, setDeletingModule] = useState(false)
  const [movingModuleId, setMovingModuleId] = useState<string | null>(null)
  const [movingLessonId, setMovingLessonId] = useState<string | null>(null)

  const [lessonDialog, setLessonDialog] = useState<LessonDialogState>({ open: false, mode: 'create', defaultModuleId: '' })
  const [deleteLesson, setDeleteLesson] = useState<LessonMeta | null>(null)
  const [deletingLesson, setDeletingLesson] = useState(false)

  const load = useCallback(async () => {
    try {
      const [d, cats] = await Promise.all([api.courses.get(courseId), api.categories.list()])
      setDetail(d)
      setCategories(cats.categories)
      setInfoForm(courseToForm(d.course))
      setLoadError(false)
    } catch (err) {
      toastError(err, 'Failed to load course')
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    void load()
  }, [load])

  const saveInfo = async () => {
    if (!detail || !infoForm) return
    if (!infoForm.title.trim()) {
      toast.error('Title is required')
      return
    }
    if (infoForm.contentType === 'pdf' && !infoForm.contentFileUrl) {
      toast.error('Upload the course PDF before saving a PDF course')
      return
    }
    if (infoForm.contentType === 'video' && !infoForm.contentFileUrl && !infoForm.contentLink.trim()) {
      toast.error('Upload a video file or add a video link before saving a video course')
      return
    }
    setSavingInfo(true)
    try {
      await api.courses.update(detail.course.id, formToCoursePayload(infoForm))
      toast.success('Course info saved')
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setSavingInfo(false)
    }
  }

  // ── Categories ──
  const saveCategory = async () => {
    if (!categoryDialog.name.trim()) {
      toast.error('Category name is required')
      return
    }
    try {
      const payload = {
        name: categoryDialog.name.trim(),
        description: categoryDialog.description.trim() || undefined,
        order: categoryDialog.order,
      }
      if (categoryDialog.editing) {
        await api.categories.update(categoryDialog.editing.id, payload)
        toast.success('Category updated')
      } else {
        await api.categories.create(payload)
        toast.success('Category created')
      }
      setCategoryDialog({ ...categoryDialog, open: false })
      await load()
    } catch (err) {
      toastError(err)
    }
  }

  const removeCategory = async () => {
    if (!deleteCategory) return
    setDeletingCategory(true)
    try {
      await api.categories.remove(deleteCategory.id)
      toast.success('Category deleted')
      setDeleteCategory(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeletingCategory(false)
    }
  }

  // ── Modules ──
  const saveModule = async () => {
    if (!moduleDialog.title.trim()) {
      toast.error('Module title is required')
      return
    }
    setSavingModule(true)
    try {
      if (moduleDialog.editing) {
        await api.courses.updateModule(moduleDialog.editing.id, {
          title: moduleDialog.title.trim(),
          description: moduleDialog.description.trim() || undefined,
        })
        toast.success('Module updated')
      } else {
        const modules = detail?.modules ?? []
        const nextOrder = Math.max(0, ...modules.map((m) => m.order)) + 1
        await api.courses.createModule(detail?.course.id ?? courseId, {
          title: moduleDialog.title.trim(),
          description: moduleDialog.description.trim() || undefined,
          order: nextOrder,
        })
        toast.success('Module added')
      }
      setModuleDialog({ open: false, editing: null, title: '', description: '' })
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setSavingModule(false)
    }
  }

  const removeModule = async () => {
    if (!deleteModule) return
    setDeletingModule(true)
    try {
      await api.courses.deleteModule(deleteModule.id)
      toast.success('Module deleted')
      setDeleteModule(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeletingModule(false)
    }
  }

  const moveModule = async (index: number, dir: -1 | 1) => {
    const modules = detail?.modules ?? []
    const a = modules[index]
    const b = modules[index + dir]
    if (!a || !b || !detail) return
    setMovingModuleId(a.id)
    const aOrder = a.order
    const bOrder = b.order === a.order ? a.order + dir : b.order
    try {
      await Promise.all([api.courses.updateModule(a.id, { order: bOrder }), api.courses.updateModule(b.id, { order: aOrder })])
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setMovingModuleId(null)
    }
  }

  // ── Lessons ──
  const moveLesson = async (module: ModuleWithLessons, lessonIndex: number, dir: -1 | 1) => {
    const a = module.lessons[lessonIndex]
    const b = module.lessons[lessonIndex + dir]
    if (!a || !b) return
    setMovingLessonId(a.id)
    const aOrder = a.order
    const bOrder = b.order === a.order ? a.order + dir : b.order
    try {
      await Promise.all([api.courses.updateLesson(a.id, { order: bOrder }), api.courses.updateLesson(b.id, { order: aOrder })])
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setMovingLessonId(null)
    }
  }

  const removeLesson = async () => {
    if (!deleteLesson) return
    setDeletingLesson(true)
    try {
      await api.courses.deleteLesson(deleteLesson.id)
      toast.success('Lesson deleted')
      setDeleteLesson(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeletingLesson(false)
    }
  }

  if (loading) return <PageLoader />

  if (!detail || loadError || !infoForm) {
    return (
      <div>
        <Button variant="ghost" className="mb-4 rounded-full" onClick={() => navigateTo('/admin/courses')}>
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to courses
        </Button>
        <Card className="rounded-2xl border bg-card">
          <CardContent className="p-6 text-sm text-muted-foreground">
            This course could not be loaded. It may have been deleted.
          </CardContent>
        </Card>
      </div>
    )
  }

  const course = detail.course
  const modules = detail.modules
  const liveContentType = infoForm?.contentType ?? course.contentType ?? 'standard'

  return (
    <div>
      <Button variant="ghost" className="mb-3 rounded-full" onClick={() => navigateTo('/admin/courses')}>
        <ArrowLeft className="mr-1 h-4 w-4" /> Back to courses
      </Button>

      <AdminHeader
        title={course.title}
        description={`Course editor — update course info, manage categories and build the curriculum.`}
        icon="GraduationCap"
      >
        <div className="flex flex-wrap items-center gap-2">
          {course.published ? (
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">Published</span>
          ) : (
            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-600">Draft</span>
          )}
          <TagBadge>{detail.stats.students} students</TagBadge>
          {liveContentType === 'standard' ? (
            <>
              <TagBadge>{detail.stats.modules} modules</TagBadge>
              <TagBadge>{detail.stats.lessons} lessons</TagBadge>
            </>
          ) : (
            <TagBadge>{liveContentType === 'pdf' ? 'PDF course' : 'Video course'}</TagBadge>
          )}
        </div>
      </AdminHeader>

      <div className="space-y-6">
        {/* Course info */}
        <Card className="rounded-2xl border bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="font-heading text-lg font-bold tracking-tight">Course information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <CourseFormFields
              values={infoForm}
              onChange={(patch) => setInfoForm((f) => (f ? { ...f, ...patch } : f))}
              categories={categories}
            />
            <div className="flex justify-end">
              <Button className="rounded-full" onClick={() => void saveInfo()} disabled={savingInfo}>
                {savingInfo ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                Save course info
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Category manager */}
        <Card className="rounded-2xl border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <CardTitle className="font-heading text-lg font-bold tracking-tight">Categories</CardTitle>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setCategoryDialog({ open: true, editing: null, name: '', description: '', order: categories.length })}
            >
              <FolderPlus className="mr-1 h-4 w-4" /> New category
            </Button>
          </CardHeader>
          <CardContent>
            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No categories yet — create one to organize your courses.</p>
            ) : (
              <ul className="max-h-56 space-y-2 overflow-y-auto scrollbar-thin pr-1">
                {categories.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl border px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      {c.description ? <p className="truncate text-xs text-muted-foreground">{c.description}</p> : null}
                    </div>
                    <TagBadge>Order {c.order}</TagBadge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                      onClick={() => setCategoryDialog({ open: true, editing: c, name: c.name, description: c.description ?? '', order: c.order })}
                      aria-label={`Edit ${c.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-red-600"
                      onClick={() => setDeleteCategory(c)}
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Curriculum builder — standard courses only */}
        {liveContentType === 'standard' ? (
        <Card className="rounded-2xl border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="font-heading text-lg font-bold tracking-tight">Curriculum</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Organize lessons into modules. Reorder with the arrows.</p>
            </div>
            <Button
              className="rounded-full"
              onClick={() => setModuleDialog({ open: true, editing: null, title: '', description: '' })}
            >
              <Plus className="mr-1 h-4 w-4" /> Add module
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {modules.length === 0 ? (
              <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-10 text-center text-sm text-muted-foreground">
                No modules yet. Add your first module, then add lessons to it.
              </div>
            ) : (
              modules.map((m, mi) => (
                <div key={m.id} className="rounded-2xl border">
                  <div className="flex flex-col gap-3 border-b bg-muted/40 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading font-bold tracking-tight">{m.title}</h3>
                        <TagBadge>Module {mi + 1}</TagBadge>
                        <TagBadge>
                          {m.lessons.length} {m.lessons.length === 1 ? 'lesson' : 'lessons'}
                        </TagBadge>
                      </div>
                      {m.description ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.description}</p> : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ReorderButtons
                        onUp={() => void moveModule(mi, -1)}
                        onDown={() => void moveModule(mi, 1)}
                        canUp={mi > 0}
                        canDown={mi < modules.length - 1}
                        disabled={movingModuleId !== null}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => setModuleDialog({ open: true, editing: m, title: m.title, description: m.description ?? '' })}
                      >
                        <Pencil className="mr-1 h-4 w-4" /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-full text-muted-foreground hover:text-red-600"
                        onClick={() => setDeleteModule(m)}
                        aria-label={`Delete module ${m.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="p-3">
                    {m.lessons.length === 0 ? (
                      <p className="px-2 py-3 text-sm text-muted-foreground">No lessons in this module yet.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {m.lessons.map((l, li) => (
                          <li
                            key={l.id}
                            className="flex flex-col gap-2 rounded-xl border px-3 py-2 sm:flex-row sm:items-center"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                              {li + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-sm font-medium">{l.title}</span>
                                {l.contentType === 'video' ? (
                                  <VideoIcon className="h-3.5 w-3.5 text-muted-foreground" aria-label="Video lesson" />
                                ) : (
                                  <FileText className="h-3.5 w-3.5 text-muted-foreground" aria-label="Text lesson" />
                                )}
                                {l.freePreview ? (
                                  <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600">
                                    Free preview
                                  </span>
                                ) : null}
                                {l.hasResource ? (
                                  <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">Resource</span>
                                ) : null}
                              </div>
                            </div>
                            <span className="shrink-0 text-xs text-muted-foreground">{l.duration ? `${l.duration} min` : ''}</span>
                            <div className="flex items-center gap-1 sm:justify-end">
                              <ReorderButtons
                                onUp={() => void moveLesson(m, li, -1)}
                                onDown={() => void moveLesson(m, li, 1)}
                                canUp={li > 0}
                                canDown={li < m.lessons.length - 1}
                                disabled={movingLessonId !== null}
                                className="hidden sm:flex"
                              />
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                                onClick={() => setLessonDialog({ open: true, mode: 'edit', defaultModuleId: m.id, lessonId: l.id })}
                                aria-label={`Edit lesson ${l.title}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-full text-muted-foreground hover:text-red-600"
                                onClick={() => setDeleteLesson(l)}
                                aria-label={`Delete lesson ${l.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => setLessonDialog({ open: true, mode: 'create', defaultModuleId: m.id })}
                      >
                        <Plus className="mr-1 h-4 w-4" /> Add lesson
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        ) : (
          <Card className="rounded-2xl border bg-card">
            <CardHeader className="pb-4">
              <CardTitle className="font-heading text-lg font-bold tracking-tight">
                {liveContentType === 'pdf' ? 'PDF course material' : 'Video course material'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                {liveContentType === 'pdf'
                  ? 'This course delivers a single PDF document. Upload or replace the file in the Course information section above.'
                  : 'This course delivers a video — upload a file or set a video link in the Course information section above. The link or file is only accessible to enrolled students.'}
              </p>
              <p>
                The curriculum builder (modules and lessons) is only available for standard courses. Switch the
                content type back to <span className="font-medium text-foreground">Standard — modules &amp; lessons</span> to build a full curriculum.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Category dialog */}
      <Dialog
        open={categoryDialog.open}
        onOpenChange={(open) => !open && setCategoryDialog({ ...categoryDialog, open: false })}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{categoryDialog.editing ? 'Edit category' : 'New category'}</DialogTitle>
            <DialogDescription>Group related courses together.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Name">
              <Input
                value={categoryDialog.name}
                onChange={(e) => setCategoryDialog((s) => ({ ...s, name: e.target.value }))}
                placeholder="e.g. Web Development"
              />
            </Field>
            <Field label="Description">
              <Input
                value={categoryDialog.description}
                onChange={(e) => setCategoryDialog((s) => ({ ...s, description: e.target.value }))}
                placeholder="Optional short description"
              />
            </Field>
            <Field label="Order">
              <Input
                type="number"
                value={categoryDialog.order}
                onChange={(e) => setCategoryDialog((s) => ({ ...s, order: e.target.valueAsNumber }))}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setCategoryDialog({ ...categoryDialog, open: false })}
            >
              Cancel
            </Button>
            <Button
              className="rounded-full"
              onClick={() => void saveCategory()}
              disabled={!categoryDialog.name.trim()}
            >
              {categoryDialog.editing ? 'Save' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Module dialog */}
      <Dialog
        open={moduleDialog.open}
        onOpenChange={(open) => !open && setModuleDialog({ open: false, editing: null, title: '', description: '' })}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{moduleDialog.editing ? 'Edit module' : 'Add module'}</DialogTitle>
            <DialogDescription>Modules group related lessons inside the course.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Title">
              <Input
                value={moduleDialog.title}
                onChange={(e) => setModuleDialog((s) => ({ ...s, title: e.target.value }))}
                placeholder="e.g. Getting Started"
              />
            </Field>
            <Field label="Description">
              <Textarea
                rows={2}
                value={moduleDialog.description}
                onChange={(e) => setModuleDialog((s) => ({ ...s, description: e.target.value }))}
                placeholder="What this module covers (optional)"
              />
            </Field>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setModuleDialog({ open: false, editing: null, title: '', description: '' })}
              disabled={savingModule}
            >
              Cancel
            </Button>
            <Button className="rounded-full" onClick={() => void saveModule()} disabled={savingModule || !moduleDialog.title.trim()}>
              {savingModule ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              {moduleDialog.editing ? 'Save changes' : 'Add module'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lesson dialog */}
      <LessonDialog
        state={lessonDialog}
        modules={modules}
        courseId={course.id}
        onClose={() => setLessonDialog({ open: false, mode: 'create', defaultModuleId: '' })}
        onSaved={load}
      />

      {/* Delete confirms */}
      <ConfirmDialog
        open={deleteCategory !== null}
        onOpenChange={(open) => !open && setDeleteCategory(null)}
        title={`Delete category "${deleteCategory?.name ?? ''}"?`}
        description="Courses using this category will keep working but show no category."
        loading={deletingCategory}
        onConfirm={() => removeCategory()}
      />
      <ConfirmDialog
        open={deleteModule !== null}
        onOpenChange={(open) => !open && setDeleteModule(null)}
        title={`Delete module "${deleteModule?.title ?? ''}"?`}
        description="This also permanently deletes all lessons inside the module. This action cannot be undone."
        loading={deletingModule}
        onConfirm={() => removeModule()}
      />
      <ConfirmDialog
        open={deleteLesson !== null}
        onOpenChange={(open) => !open && setDeleteLesson(null)}
        title={`Delete lesson "${deleteLesson?.title ?? ''}"?`}
        description="Student progress for this lesson will be removed as well."
        loading={deletingLesson}
        onConfirm={() => removeLesson()}
      />
    </div>
  )
}
