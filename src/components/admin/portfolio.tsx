
'use client'

import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2, ExternalLink, Layers } from 'lucide-react'
import { toast } from 'sonner'

import { api } from '@/lib/client/api'
import type { PortfolioCategory, PortfolioProject } from '@/lib/types'

import {
  AdminHeader,
  ConfirmDialog,
  Field,
  TagBadge,
  toastError,
} from './bits'

import { EmptyState, PageLoader } from '@/components/shared/ui-bits'
import { MediaPicker } from '@/components/shared/media-picker'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

interface CategoryForm {
  name: string
  description: string
  order: number
  visible: boolean
}

interface ProjectForm {
  title: string
  categoryId: string
  description: string
  image: string
  projectUrl: string
  order: number
  visible: boolean
  featured: boolean
}

const emptyCategory = (): CategoryForm => ({
  name: '',
  description: '',
  order: 0,
  visible: true,
})

const emptyProject = (categoryId = ''): ProjectForm => ({
  title: '',
  categoryId,
  description: '',
  image: '',
  projectUrl: '',
  order: 0,
  visible: true,
  featured: false,
})

export default function PortfolioAdminPage() {
  const [projects, setProjects] = useState<PortfolioProject[]>([])
  const [categories, setCategories] = useState<PortfolioCategory[]>([])
  const [loading, setLoading] = useState(true)

  const [categoryDialog, setCategoryDialog] = useState(false)
  const [editingCategory, setEditingCategory] = useState<PortfolioCategory | null>(null)
  const [categoryForm, setCategoryForm] = useState<CategoryForm>(emptyCategory())
  const [savingCategory, setSavingCategory] = useState(false)
  const [deleteCategory, setDeleteCategory] = useState<PortfolioCategory | null>(null)
  const [deletingCategory, setDeletingCategory] = useState(false)

  const [projectDialog, setProjectDialog] = useState(false)
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null)
  const [projectForm, setProjectForm] = useState<ProjectForm>(emptyProject())
  const [savingProject, setSavingProject] = useState(false)
  const [deleteProject, setDeleteProject] = useState<PortfolioProject | null>(null)
  const [deletingProject, setDeletingProject] = useState(false)

  const load = useCallback(async () => {
    try {
      const [projectResult, categoryResult] = await Promise.all([
        api.portfolio.list(true),
        api.portfolioCategories.list(true),
      ])

      setProjects(projectResult.projects)
      setCategories(categoryResult.categories)
    } catch (error) {
      toastError(error, 'Failed to load portfolio')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Categories
  const openNewCategory = () => {
    setEditingCategory(null)
    setCategoryForm(emptyCategory())
    setCategoryDialog(true)
  }

  const openEditCategory = (category: PortfolioCategory) => {
    setEditingCategory(category)
    setCategoryForm({
      name: category.name,
      description: category.description ?? '',
      order: category.order,
      visible: category.visible,
    })
    setCategoryDialog(true)
  }

  const saveCategory = async () => {
    if (!categoryForm.name.trim()) {
      toast.error('Category name is required')
      return
    }

    setSavingCategory(true)

    const payload = {
      name: categoryForm.name.trim(),
      description: categoryForm.description.trim() || undefined,
      order: categoryForm.order,
      visible: categoryForm.visible,
    }

    try {
      if (editingCategory) {
        await api.portfolioCategories.update(editingCategory.id, payload)
        toast.success('Category updated')
      } else {
        await api.portfolioCategories.create(payload)
        toast.success('Category created')
      }

      setCategoryDialog(false)
      await load()
    } catch (error) {
      toastError(error, 'Could not save category')
    } finally {
      setSavingCategory(false)
    }
  }

  const removeCategory = async () => {
    if (!deleteCategory) return

    setDeletingCategory(true)

    try {
      await api.portfolioCategories.remove(deleteCategory.id)
      toast.success('Category deleted')
      setDeleteCategory(null)
      await load()
    } catch (error) {
      toastError(error, 'Could not delete category')
    } finally {
      setDeletingCategory(false)
    }
  }

  // Projects
  const openNewProject = () => {
    if (!categories.length) {
      toast.error('Please create a category first.')
      return
    }

    setEditingProject(null)
    setProjectForm(emptyProject(categories[0].id))
    setProjectDialog(true)
  }

  const openEditProject = (project: PortfolioProject) => {
    setEditingProject(project)
    setProjectForm({
      title: project.title,
      categoryId: project.categoryId,
      description: project.description,
      image: project.image,
      projectUrl: project.projectUrl ?? '',
      order: project.order,
      visible: project.visible,
      featured: project.featured,
    })
    setProjectDialog(true)
  }

  const saveProject = async () => {
    if (!projectForm.title.trim()) {
      toast.error('Project title is required')
      return
    }

    if (!projectForm.categoryId) {
      toast.error('Please select a category')
      return
    }

    if (!projectForm.image) {
      toast.error('Please select a project image')
      return
    }

    setSavingProject(true)

    const payload = {
      title: projectForm.title.trim(),
      categoryId: projectForm.categoryId,
      description: projectForm.description.trim(),
      image: projectForm.image,
      projectUrl: projectForm.projectUrl.trim() || undefined,
      order: projectForm.order,
      visible: projectForm.visible,
      featured: projectForm.featured,
    }

    try {
      if (editingProject) {
        await api.portfolio.update(editingProject.id, payload)
        toast.success('Project updated')
      } else {
        await api.portfolio.create(payload)
        toast.success('Project created')
      }

      setProjectDialog(false)
      await load()
    } catch (error) {
      toastError(error, 'Could not save project')
    } finally {
      setSavingProject(false)
    }
  }

  const removeProject = async () => {
    if (!deleteProject) return

    setDeletingProject(true)

    try {
      await api.portfolio.remove(deleteProject.id)
      toast.success('Project deleted')
      setDeleteProject(null)
      await load()
    } catch (error) {
      toastError(error, 'Could not delete project')
    } finally {
      setDeletingProject(false)
    }
  }

  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name ?? 'Unknown category'

  if (loading) return <PageLoader />

  return (
    <div>
      <AdminHeader
        title="Portfolio"
        description="Manage portfolio categories and projects displayed on your website."
      >
        <Button variant="outline" className="rounded-full" onClick={openNewCategory}>
          <Layers className="mr-1 h-4 w-4" />
          New category
        </Button>

        <Button className="rounded-full" onClick={openNewProject}>
          <Plus className="mr-1 h-4 w-4" />
          New project
        </Button>
      </AdminHeader>

      {/* Categories */}
      <section className="mb-10">
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Portfolio Categories</h2>
          <p className="text-sm text-muted-foreground">
            Add, edit or remove your portfolio categories.
          </p>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center">
            <Layers className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 font-medium">No categories added yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a category before adding projects.
            </p>
            <Button className="mt-4 rounded-full" onClick={openNewCategory}>
              <Plus className="mr-1 h-4 w-4" />
              Add category
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Card key={category.id} className="rounded-2xl">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{category.name}</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <TagBadge>Order {category.order}</TagBadge>
                      {category.visible ? (
                        <TagBadge>Visible</TagBadge>
                      ) : (
                        <span className="text-xs text-red-600">Hidden</span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full"
                      onClick={() => openEditCategory(category)}
                      aria-label="Edit category"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full text-red-600"
                      onClick={() => setDeleteCategory(category)}
                      aria-label="Delete category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Projects */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Portfolio Projects</h2>
          <p className="text-sm text-muted-foreground">
            Add images, descriptions, categories and project links.
          </p>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            icon="Layers"
            title="No portfolio projects yet"
            description="Create your first project to display it on the public Portfolio page."
            action={
              <Button className="rounded-full" onClick={openNewProject} disabled={!categories.length}>
                <Plus className="mr-1 h-4 w-4" />
                New project
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <Card key={project.id} className="overflow-hidden rounded-2xl">
                <div className="relative aspect-[16/10] bg-muted">
                  <img
                    src={project.image}
                    alt={project.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <CardContent className="space-y-3 p-4">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <TagBadge>{categoryName(project.categoryId)}</TagBadge>
                      {project.featured ? <TagBadge>Featured</TagBadge> : null}
                      {project.visible ? (
                        <TagBadge>Visible</TagBadge>
                      ) : (
                        <span className="text-xs text-red-600">Hidden</span>
                      )}
                    </div>

                    <h3 className="font-semibold">{project.title}</h3>
                    <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">
                      {project.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t pt-3">
                    {project.projectUrl ? (
                      <a
                        href={project.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        View project <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">No external link</span>
                    )}

                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => openEditProject(project)}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Edit
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-full text-red-600"
                        onClick={() => setDeleteProject(project)}
                        aria-label="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Category Dialog */}
      <Dialog open={categoryDialog} onOpenChange={setCategoryDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? 'Edit category' : 'New category'}
            </DialogTitle>
            <DialogDescription>
              Manage a category for your portfolio projects.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Field label="Category name">
              <Input
                value={categoryForm.name}
                onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Website Development"
              />
            </Field>

            <Field label="Description">
              <Textarea
                value={categoryForm.description}
                onChange={(e) => setCategoryForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
                placeholder="Optional category description"
              />
            </Field>

            <Field label="Display order">
              <Input
                type="number"
                min="0"
                value={categoryForm.order}
                onChange={(e) => setCategoryForm((f) => ({ ...f, order: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </Field>

            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={categoryForm.visible}
                onCheckedChange={(visible) => setCategoryForm((f) => ({ ...f, visible }))}
              />
              Visible on website
            </label>
          </div>

          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setCategoryDialog(false)} disabled={savingCategory}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={() => void saveCategory()} disabled={savingCategory}>
              {savingCategory ? 'Saving...' : 'Save category'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Project Dialog */}
      <Dialog open={projectDialog} onOpenChange={setProjectDialog}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingProject ? 'Edit project' : 'New project'}
            </DialogTitle>
            <DialogDescription>
              Add the details and image for your portfolio project.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Field label="Project title">
              <Input
                value={projectForm.title}
                onChange={(e) => setProjectForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Business Website"
              />
            </Field>

            <Field label="Category">
              <select
                value={projectForm.categoryId}
                onChange={(e) => setProjectForm((f) => ({ ...f, categoryId: e.target.value }))}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Description">
              <Textarea
                value={projectForm.description}
                onChange={(e) => setProjectForm((f) => ({ ...f, description: e.target.value }))}
                rows={4}
                placeholder="Describe this project..."
              />
            </Field>

            <Field label="Project image">
              <MediaPicker
                value={projectForm.image}
                onChange={(image) => setProjectForm((f) => ({ ...f, image }))}
                label="Choose image"
                folder="portfolio"
              />
            </Field>

            <Field label="External project link" hint="Optional. Example: https://your-project.com">
              <Input
                type="url"
                value={projectForm.projectUrl}
                onChange={(e) => setProjectForm((f) => ({ ...f, projectUrl: e.target.value }))}
                placeholder="https://example.com"
              />
            </Field>

            <Field label="Display order">
              <Input
                type="number"
                min="0"
                value={projectForm.order}
                onChange={(e) => setProjectForm((f) => ({ ...f, order: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </Field>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={projectForm.visible}
                  onCheckedChange={(visible) => setProjectForm((f) => ({ ...f, visible }))}
                />
                Visible
              </label>

              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={projectForm.featured}
                  onCheckedChange={(featured) => setProjectForm((f) => ({ ...f, featured }))}
                />
                Featured
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setProjectDialog(false)} disabled={savingProject}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={() => void saveProject()} disabled={savingProject || !categories.length}>
              {savingProject ? 'Saving...' : editingProject ? 'Save changes' : 'Create project'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmations */}
      <ConfirmDialog
        open={deleteCategory !== null}
        onOpenChange={(open) => !open && !deletingCategory && setDeleteCategory(null)}
        title={`Delete "${deleteCategory?.name ?? ''}"?`}
        description="A category cannot be deleted while projects still use it."
        loading={deletingCategory}
        onConfirm={removeCategory}
      />

      <ConfirmDialog
        open={deleteProject !== null}
        onOpenChange={(open) => !open && !deletingProject && setDeleteProject(null)}
        title={`Delete "${deleteProject?.title ?? ''}"?`}
        description="This permanently removes the project from your portfolio."
        loading={deletingProject}
        onConfirm={removeProject}
      />
    </div>
  )
}
