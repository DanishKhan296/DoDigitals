'use client'

// Courses manager: list, create, edit, delete courses + jump to curriculum editor.

import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api, type CourseInput } from '@/lib/client/api'
import type { Category, CourseWithCategory } from '@/lib/types'
import { navigateTo } from '@/hooks/use-hash-route'
import { AdminHeader, ConfirmDialog, TagBadge, toastError } from './bits'
import {
  CourseFormFields,
  courseToForm,
  emptyCourseForm,
  formToCoursePayload,
  type CourseFormValues,
} from './course-form'
import { EmptyState, PageLoader, formatDate, formatPrice } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseWithCategory[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CourseWithCategory | null>(null)
  const [form, setForm] = useState<CourseFormValues>(emptyCourseForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CourseWithCategory | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const [coursesRes, categoriesRes] = await Promise.all([
        api.courses.list({ all: true }),
        api.categories.list(),
      ])
      setCourses(coursesRes.courses)
      setCategories(categoriesRes.categories)
    } catch (err) {
      toastError(err, 'Failed to load courses')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyCourseForm())
    setDialogOpen(true)
  }

  const openEdit = (course: CourseWithCategory) => {
    setEditing(course)
    setForm(courseToForm(course))
    setDialogOpen(true)
  }

  const updateForm = (patch: Partial<CourseFormValues>) => setForm((f) => ({ ...f, ...patch }))

  const save = async () => {
    if (!form.title.trim()) {
      toast.error('Title is required')
      return
    }
    if (form.type === 'paid' && (!Number.isFinite(form.price) || form.price <= 0)) {
      toast.error('Enter a price greater than 0 for paid courses')
      return
    }
    if (form.contentType === 'pdf' && !form.contentFileUrl) {
      toast.error('Upload the course PDF before saving a PDF course')
      return
    }
    if (form.contentType === 'video' && !form.contentFileUrl && !form.contentLink.trim()) {
      toast.error('Upload a video file or add a video link before saving a video course')
      return
    }
    setSaving(true)
    try {
      const payload: CourseInput = formToCoursePayload(form)
      if (editing) {
        await api.courses.update(editing.id, payload)
        toast.success('Course updated')
      } else {
        await api.courses.create(payload)
        toast.success('Course created')
      }
      setDialogOpen(false)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.courses.remove(deleteTarget.id)
      toast.success('Course deleted')
      setDeleteTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <AdminHeader
        title="Courses"
        description="Create and manage academy courses, then build their curriculum module by module."
        icon="GraduationCap"
      >
        <Button className="rounded-full" onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" /> New course
        </Button>
      </AdminHeader>

      {loading ? (
        <PageLoader />
      ) : courses.length === 0 ? (
        <EmptyState
          icon="GraduationCap"
          title="No courses yet"
          description="Create your first course — free or paid — and start building its curriculum."
          action={
            <Button className="rounded-full" onClick={openCreate}>
              <Plus className="mr-1 h-4 w-4" /> New course
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden rounded-2xl border bg-card md:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Course</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Lessons</TableHead>
                    <TableHead>Students</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="max-w-72">
                        <div className="flex items-center gap-3">
                          {c.thumbnail ? (
                            <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border bg-muted">
                              <img src={c.thumbnail} alt={c.title} className="h-full w-full object-cover" />
                            </div>
                          ) : (
                            <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                              <BookOpen className="h-4 w-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium">{c.title}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {c.category?.name ?? 'No category'} · Updated {formatDate(c.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {c.type === 'free' ? (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">FREE</span>
                        ) : (
                          <span className="font-medium">{formatPrice(c.price, c.currency)}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{c.level}</TableCell>
                      <TableCell className="text-muted-foreground">{c.lessonCount ?? 0}</TableCell>
                      <TableCell className="text-muted-foreground">{c.students ?? 0}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {c.published ? (
                            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">Published</span>
                          ) : (
                            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-600">Draft</span>
                          )}
                          {c.featured ? (
                            <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Featured</span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full"
                            onClick={() => navigateTo(`/admin/courses/${c.id}`)}
                          >
                            Curriculum
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                            onClick={() => openEdit(c)}
                            aria-label={`Edit ${c.title}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full text-muted-foreground hover:text-red-600"
                            onClick={() => setDeleteTarget(c)}
                            aria-label={`Delete ${c.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {courses.map((c) => (
              <Card key={c.id} className="rounded-2xl border bg-card">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {c.thumbnail ? (
                      <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border bg-muted">
                        <img src={c.thumbnail} alt={c.title} className="h-full w-full object-cover" />
                      </div>
                    ) : (
                      <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                        <BookOpen className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-heading font-bold tracking-tight">{c.title}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">{c.category?.name ?? 'No category'}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {c.type === 'free' ? (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">FREE</span>
                        ) : (
                          <TagBadge>{formatPrice(c.price, c.currency)}</TagBadge>
                        )}
                        {c.published ? (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">Published</span>
                        ) : (
                          <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-600">Draft</span>
                        )}
                        {c.featured ? (
                          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Featured</span>
                        ) : null}
                        <TagBadge>{c.lessonCount ?? 0} lessons</TagBadge>
                        <TagBadge>{c.students ?? 0} students</TagBadge>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      size="sm"
                      className={cn('flex-1 rounded-full')}
                      onClick={() => navigateTo(`/admin/courses/${c.id}`)}
                    >
                      Curriculum
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-full" onClick={() => openEdit(c)}>
                      <Pencil className="mr-1 h-4 w-4" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-full text-muted-foreground hover:text-red-600"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Delete ${c.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto scrollbar-thin rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{editing ? 'Edit course' : 'New course'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Update the course details below.' : 'Fill in the course details — you can build the curriculum afterwards.'}
            </DialogDescription>
          </DialogHeader>
          <CourseFormFields values={form} onChange={updateForm} categories={categories} />
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={() => void save()} disabled={saving || !form.title.trim()}>
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              {editing ? 'Save changes' : 'Create course'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title ?? ''}"?`}
        description="This permanently deletes the course, its modules, lessons and enrollments. This action cannot be undone."
        loading={deleting}
        onConfirm={() => remove()}
      />
    </div>
  )
}
