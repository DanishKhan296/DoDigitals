'use client'

// ─────────────────────────────────────────────────────────────────────────────
// Digital AI — floating assistant for Do Digitals.
// All AI work happens server-side in /api/ai/chat (z-ai-web-dev-sdk backend).
// No keys or SDK code on the client. Name, welcome message and quick
// questions are admin-editable via CMS settings (aiAssistant).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Send, Sparkles, X } from 'lucide-react'
import { api, ApiError } from '@/lib/client/api'
import { useSettings } from '@/lib/client/settings'
import type { ChatMessage } from '@/lib/types'
import { cn } from '@/lib/utils'

const FALLBACK_WELCOME =
  'Hi there! I am Digital AI, your assistant at Do Digitals. Ask me about our services, courses, software store, pricing, or how enrollment works — I am happy to help!'

const FALLBACK_QUESTIONS = [
  'What services do you offer?',
  'Which courses are free?',
  'How does the Software Store work?',
  'How can I contact you?',
]

export default function DigitalAI() {
  const { settings } = useSettings()
  const assistant = settings.aiAssistant
  const name = assistant?.name?.trim() || 'Digital AI'
  const welcome = assistant?.welcome?.trim() || FALLBACK_WELCOME
  const quickQuestions =
    assistant?.quickQuestions && assistant.quickQuestions.length > 0
      ? assistant.quickQuestions.slice(0, 6)
      : FALLBACK_QUESTIONS

  const [open, setOpen] = useState(false)
  const [greeting, setGreeting] = useState<ChatMessage>({ role: 'assistant', content: welcome })
  const [messages, setMessages] = useState<ChatMessage[]>([greeting])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Keep the greeting in sync with admin edits (applies while the chat is idle).
  useEffect(() => {
    if (!sending) {
      setGreeting({ role: 'assistant', content: welcome })
      setMessages((prev) => (prev.length <= 1 ? [{ role: 'assistant', content: welcome }] : prev))
    }
  }, [welcome])

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [open, messages, sending])

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || sending) return
    const next = [...messages, { role: 'user' as const, content }]
    setMessages(next)
    setInput('')
    setSending(true)
    try {
      const { reply } = await api.ai.chat(next.slice(1))
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }])
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Something went wrong. Please try again in a moment.'
      setMessages((prev) => [...prev, { role: 'assistant', content: message }])
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open ? (
          <motion.button
            key="ai-fab"
            type="button"
            initial={{ opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 12 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-full bg-primary py-3 pl-4 pr-5 font-heading text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:scale-105 hover:shadow-xl sm:bottom-6 sm:right-6"
            aria-label={`Open ${name} assistant`}
          >
            <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/20">
              <Bot className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-emerald-300 animate-pulse-slow" />
            </span>
            {name}
          </motion.button>
        ) : null}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open ? (
          <motion.div
            key="ai-panel"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="fixed inset-x-3 bottom-3 z-[60] flex max-h-[80vh] origin-bottom-right flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[560px] sm:max-h-[80vh] sm:w-[400px]"
            role="dialog"
            aria-label={`${name} chat`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b bg-gradient-to-r from-primary/15 via-primary/10 to-transparent px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-heading text-sm font-bold">{name}</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {settings.branding?.siteName ?? 'Do Digitals'} assistant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((m, i) => (
                <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                  {m.role === 'user' ? (
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm leading-relaxed text-primary-foreground">
                      {m.content}
                    </div>
                  ) : (
                    <div className="max-w-[85%] rounded-2xl rounded-bl-md border bg-muted/70 px-3.5 py-2.5 text-sm leading-relaxed [&_li]:ml-4 [&_li]:list-disc [&_ol]:my-1 [&_ol]:space-y-1 [&_p]:my-1 [&_p]:first:mt-0 [&_p]:last:mb-0 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:my-1 [&_ul]:space-y-1">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  )}
                </div>
              ))}
              {sending ? (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border bg-muted/70 px-4 py-3">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70"
                        style={{ animationDelay: `${d * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Quick questions */}
            {messages.length <= 1 && !sending ? (
              <div className="flex flex-wrap gap-1.5 px-4 pb-2">
                {quickQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void send(q)}
                    className="flex items-center gap-1 rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary hover:text-primary"
                  >
                    <Sparkles className="h-3 w-3" />
                    {q}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Input */}
            <form
              className="flex items-center gap-2 border-t p-3"
              onSubmit={(e) => {
                e.preventDefault()
                void send(input)
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about services, courses, software..."
                className="h-10 flex-1 rounded-full border bg-background px-4 text-sm outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                maxLength={1000}
                aria-label="Your message"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
