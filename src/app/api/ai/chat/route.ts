// ─────────────────────────────────────────────────────────────────────────────
// Digital AI — server-side assistant for Do Digitals
// Provider resolution (server-side only, no keys or SDK in client code):
//   1. Any OpenAI-compatible API via AI_API_KEY / AI_BASE_URL / AI_MODEL
//      (works on any hosting provider: OpenAI, OpenRouter, Groq, DeepSeek…)
//   2. z-ai-web-dev-sdk (used inside z.ai environments)
// If no provider is available or reachable, the endpoint degrades gracefully
// with actionable setup guidance instead of a hard error.
// The system prompt is grounded in live site data (settings, services, courses,
// software store) so answers stay accurate as the admin updates content.
// The assistant name / welcome copy are admin-editable CMS settings.
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { handle, ok, parseBody } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { AiAssistantSettings, ChatMessage, Course, Service, Software } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const schema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(4000),
      })
    )
    .min(1, 'Message is required')
    .max(20, 'Conversation is too long'),
})

const DEFAULT_ASSISTANT: AiAssistantSettings = {
  name: 'Digital AI',
  welcome: 'Hi there! I am Digital AI, your assistant at Do Digitals.',
  quickQuestions: [],
  visible: true,
}

// ─── AI providers (deployment-portable) ────────────────────────────────────

const AI_API_KEY = (process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '').trim()
const AI_BASE_URL = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '')
const AI_MODEL = (process.env.AI_MODEL || 'gpt-4o-mini').trim()

type ProviderCall = (systemPrompt: string, history: ChatMessage[]) => Promise<string>

/** Any OpenAI-compatible chat completions endpoint. */
async function callOpenAiCompatible(systemPrompt: string, history: ChatMessage[]): Promise<string> {
  const res = await fetch(`${AI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        ...history.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.5,
      max_tokens: 700,
    }),
    signal: AbortSignal.timeout(50_000),
  })
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 200)
    throw new Error(`AI provider responded ${res.status}: ${detail}`)
  }
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
  const content = data.choices?.[0]?.message?.content
  if (!content || !content.trim()) throw new Error('Empty AI response')
  return content.trim()
}

/** z-ai-web-dev-sdk (z.ai environments). */
async function callZaiSdk(systemPrompt: string, history: ChatMessage[]): Promise<string> {
  const ZAI = (await import('z-ai-web-dev-sdk')).default
  const zai = await ZAI.create()
  const completion = await zai.chat.completions.create({
    messages: [
      { role: 'assistant', content: systemPrompt },
      ...history.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    ],
    thinking: { type: 'disabled' },
  })
  const content = completion.choices[0]?.message?.content
  if (!content || !content.trim()) throw new Error('Empty AI response')
  return content.trim()
}

function resolveProvider(): { name: string; call: ProviderCall } | null {
  if (AI_API_KEY) {
    return { name: 'openai-compatible', call: callOpenAiCompatible }
  }
  return { name: 'z-ai-sdk', call: callZaiSdk }
}

async function buildSiteContext(): Promise<{ context: string; assistant: AiAssistantSettings }> {
  const store = getStore()
  const [settings, services, courses, software] = await Promise.all([
    store.getSettings(),
    store.list<Service>('services'),
    store.list<Course>('courses'),
    store.list<Software>('software'),
  ])
  const contact = (settings.contact ?? {}) as Record<string, string>
  const assistantRaw = (settings.aiAssistant ?? {}) as Partial<AiAssistantSettings>
  const assistant: AiAssistantSettings = {
    ...DEFAULT_ASSISTANT,
    ...assistantRaw,
    name: (assistantRaw.name || DEFAULT_ASSISTANT.name).trim() || DEFAULT_ASSISTANT.name,
  }
  const visibleServices = services.filter((s) => s.visible)
  const publishedCourses = courses.filter((c) => c.published)
  const publishedSoftware = software.filter((s) => s.published)

  const serviceLines = visibleServices
    .map((s) => `- ${s.title}: ${s.shortDescription}`)
    .join('\n')
  const courseLines = publishedCourses
    .map(
      (c) =>
        `- ${c.title} (${c.type === 'free' ? 'FREE' : `$${c.price}`}, ${c.level}, ${c.durationHours}h): ${c.shortDescription}`
    )
    .join('\n')
  const softwareLines = publishedSoftware
    .map(
      (s) =>
        `- ${s.name} (${s.type === 'free' ? 'FREE' : `$${s.price}`}${s.version ? `, v${s.version}` : ''}): ${s.shortDescription}`
    )
    .join('\n')

  const context = [
    `Company: Do Digitals — a digital agency and learning academy.`,
    `Tagline: ${(settings.branding as Record<string, string>)?.tagline ?? ''}`,
    `Contact email: ${contact.email ?? 'hello@dodigitals.com'}`,
    `Phone/WhatsApp: ${contact.phone ?? ''}, ${contact.whatsapp ?? ''}`,
    `Address: ${contact.address ?? ''}`,
    `Business hours: ${contact.hours ?? ''}`,
    ``,
    `Services offered:`,
    serviceLines || '(none listed)',
    ``,
    `Courses:`,
    courseLines || '(none listed)',
    ``,
    `Software Store products:`,
    softwareLines || '(none listed)',
    ``,
    `Course payment process: paid courses unlock after the admin approves a payment request. Students submit method + reference + receipt screenshot; review takes up to 24 hours. Free courses enroll instantly.`,
    `Software purchase process: paid software works the same way — submit a purchase request, the admin approves it manually, then downloads unlock from the student dashboard. Free software downloads are instant for signed-in users.`,
    `Methods accepted: EasyPaisa, JazzCash, Bank Transfer, PayPal, Binance (USDT).`,
  ].join('\n')

  return { context, assistant }
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(req, schema)
    const { context, assistant } = await buildSiteContext()
    const systemPrompt = [
      `You are "${assistant.name}", the friendly and professional assistant for Do Digitals.`,
      'You help visitors and students with questions about services, courses, the software store, enrollment, payments, pricing and contact information.',
      'Rules:',
      '- Answer only about Do Digitals and closely related topics (digital services, courses, software products, learning).',
      '- Be concise, warm and professional. Use short paragraphs or small lists.',
      '- If a paid course or software is asked about, mention that access unlocks after the admin approves the payment/purchase request (up to 24h review).',
      '- If you truly do not know something, say so honestly and suggest the contact page or email.',
      '- Never invent prices, features or policies that are not in the context below.',
      '- Reply in the language the user writes in.',
      '',
      'LIVE SITE DATA (source of truth):',
      context,
    ].join('\n')

    const trimmed: ChatMessage[] = body.messages.slice(-12)
    const provider = resolveProvider()

    let lastError: unknown
    let reply: string | null = null
    if (provider) {
      for (let attempt = 0; attempt < 2 && !reply; attempt++) {
        try {
          reply = await provider.call(systemPrompt, trimmed)
        } catch (err) {
          lastError = err
          if (attempt === 0) await new Promise((r) => setTimeout(r, 800))
        }
      }
    }

    if (reply) return ok({ reply, assistant: assistant.name })

    console.error('[ai/chat]', lastError)
    return ok(
      {
        reply: AI_API_KEY
          ? 'I am having trouble connecting right now. Please try again in a moment, or reach us through the contact page — we reply within one business day.'
          : 'I am not connected to an AI provider on this deployment yet. The site owner can enable me in one minute: set AI_API_KEY (plus optionally AI_BASE_URL and AI_MODEL) in the server environment for any OpenAI-compatible API — see the README. Meanwhile, the contact page has everything you need — we reply within one business day.',
        degraded: true,
      },
      200
    )
  })
}
