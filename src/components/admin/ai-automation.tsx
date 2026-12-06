
'use client'

import { useState } from 'react'
import { Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useSettings } from '@/lib/client/settings'
import type {
  AiAutomationItem,
  AiAutomationProcessStep,
  AiAutomationSettings,
} from '@/lib/types'

function createId() {
  return `ai_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export default function AiAutomationAdminPage() {
  const { settings, update } = useSettings()

  const [form, setForm] = useState<AiAutomationSettings>(() => ({
    ...settings.aiAutomation,
    items: [...(settings.aiAutomation.items ?? [])],
    process: [...(settings.aiAutomation.process ?? [])],
  }))

  const [saving, setSaving] = useState(false)

  function updateSection<K extends keyof AiAutomationSettings>(
    key: K,
    value: AiAutomationSettings[K],
  ) {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  function updateItem(
    index: number,
    key: keyof AiAutomationItem,
    value: string | string[],
  ) {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    }))
  }

  function addItem() {
    const item: AiAutomationItem = {
      id: createId(),
      title: 'New Automation Service',
      slug: `automation-${Date.now()}`,
      icon: 'Bot',
      tagline: 'Your service tagline',
      description: 'Describe this automation service.',
      features: [],
    }

    setForm((previous) => ({
      ...previous,
      items: [...previous.items, item],
    }))
  }

  function removeItem(index: number) {
    setForm((previous) => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== index),
    }))
  }

  function updateProcess(
    index: number,
    key: keyof AiAutomationProcessStep,
    value: string,
  ) {
    setForm((previous) => ({
      ...previous,
      process: previous.process.map((step, i) =>
        i === index ? { ...step, [key]: value } : step,
      ),
    }))
  }

  function addProcessStep() {
    const step: AiAutomationProcessStep = {
      id: createId(),
      title: 'New Process Step',
      description: 'Describe this step.',
    }

    setForm((previous) => ({
      ...previous,
      process: [...previous.process, step],
    }))
  }

  function removeProcessStep(index: number) {
    setForm((previous) => ({
      ...previous,
      process: previous.process.filter((_, i) => i !== index),
    }))
  }

  async function saveChanges() {
    setSaving(true)

    try {
      await update([{ key: 'aiAutomation', value: form }])
      toast.success('AI Automation settings saved successfully!')
    } catch (error) {
      console.error(error)
      toast.error('Failed to save AI Automation settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">AI Automation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the content displayed on your public AI Automation page.
          </p>
        </div>

        <button
          type="button"
          onClick={saveChanges}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <section className="space-y-4 rounded-xl border p-5">
        <h2 className="text-lg font-semibold">Page Settings</h2>

        <label className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium">Show AI Automation page hero</span>
          <input
            type="checkbox"
            checked={form.visible}
            onChange={(e) => updateSection('visible', e.target.checked)}
            className="h-4 w-4"
          />
        </label>

        <div className="space-y-2">
          <label className="text-sm font-medium">Eyebrow</label>
          <input
            value={form.eyebrow ?? ''}
            onChange={(e) => updateSection('eyebrow', e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2"
            placeholder="AI AUTOMATION"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Page Title</label>
          <input
            value={form.title}
            onChange={(e) => updateSection('title', e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2"
            placeholder="AI Automation"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Subtitle</label>
          <textarea
            value={form.subtitle ?? ''}
            onChange={(e) => updateSection('subtitle', e.target.value)}
            rows={3}
            className="w-full rounded-lg border bg-background px-3 py-2"
            placeholder="Page description..."
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Automation Services</h2>
            <p className="text-sm text-muted-foreground">
              Edit existing services or add new ones.
            </p>
          </div>

          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Add Service
          </button>
        </div>

        {form.items.map((item, index) => (
          <div key={item.id} className="space-y-4 rounded-xl border p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">
                Service {index + 1}: {item.title}
              </h3>
              <button
                type="button"
                onClick={() => removeItem(index)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-500"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Service Title</label>
                <input
                  value={item.title}
                  onChange={(e) => updateItem(index, 'title', e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Slug</label>
                <input
                  value={item.slug}
                  onChange={(e) => updateItem(index, 'slug', e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Icon Name</label>
                <input
                  value={item.icon}
                  onChange={(e) => updateItem(index, 'icon', e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2"
                  placeholder="Bot"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Tagline</label>
                <input
                  value={item.tagline}
                  onChange={(e) => updateItem(index, 'tagline', e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <textarea
                value={item.description}
                onChange={(e) => updateItem(index, 'description', e.target.value)}
                rows={3}
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Features (one feature per line)
              </label>
              <textarea
                value={item.features.join('\n')}
                onChange={(e) =>
                  updateItem(
                    index,
                    'features',
                    e.target.value.split('\n'),
                  )
                }
                rows={5}
                className="w-full rounded-lg border bg-background px-3 py-2"
                placeholder={'Feature one\nFeature two\nFeature three'}
              />
            </div>
          </div>
        ))}

        {form.items.length === 0 && (
          <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
            No services added yet. Click Add Service to create one.
          </p>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Process Steps</h2>
            <p className="text-sm text-muted-foreground">
              Manage the steps shown in your process section.
            </p>
          </div>

          <button
            type="button"
            onClick={addProcessStep}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Add Step
          </button>
        </div>

        {form.process.map((step, index) => (
          <div key={step.id} className="space-y-3 rounded-xl border p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">Step {index + 1}</h3>
              <button
                type="button"
                onClick={() => removeProcessStep(index)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-500"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Step Title</label>
              <input
                value={step.title}
                onChange={(e) => updateProcess(index, 'title', e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Step Description</label>
              <textarea
                value={step.description}
                onChange={(e) =>
                  updateProcess(index, 'description', e.target.value)
                }
                rows={3}
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </div>
          </div>
        ))}

        {form.process.length === 0 && (
          <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
            No process steps added yet.
          </p>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={saveChanges}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}
