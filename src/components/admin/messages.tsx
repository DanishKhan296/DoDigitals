'use client'

// Contact inbox: split list/detail view, read receipts, archive and delete.

import { useCallback, useEffect, useState } from 'react'
import { Archive, ArchiveRestore, Loader2, MailOpen, Reply, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Message } from '@/lib/types'
import { AdminHeader, ConfirmDialog, toastError } from './bits'
import { EmptyState, PageLoader, formatDate } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'inbox' | 'archived'>('inbox')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Message | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const { messages: list } = await api.messages.list()
      setMessages(list)
    } catch (err) {
      toastError(err, 'Failed to load messages')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const visible = messages.filter((m) => (filter === 'archived' ? m.archived : !m.archived))
  const selected = visible.find((m) => m.id === selectedId) ?? messages.find((m) => m.id === selectedId) ?? null

  const openMessage = async (m: Message) => {
    setSelectedId(m.id)
    setMobileOpen(true)
    if (!m.read) {
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read: true } : x)))
      try {
        await api.messages.update(m.id, { read: true })
      } catch (err) {
        toastError(err, 'Failed to mark as read')
        void load()
      }
    }
  }

  const toggleArchive = async (m: Message) => {
    setBusyId(m.id)
    try {
      await api.messages.update(m.id, { archived: !m.archived })
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, archived: !m.archived } : x)))
      toast.success(m.archived ? 'Moved to inbox' : 'Message archived')
      if (!m.archived) setMobileOpen(false)
    } catch (err) {
      toastError(err)
    } finally {
      setBusyId(null)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.messages.remove(deleteTarget.id)
      toast.success('Message deleted')
      if (selectedId === deleteTarget.id) {
        setSelectedId(null)
        setMobileOpen(false)
      }
      setDeleteTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeleting(false)
    }
  }

  const unreadCount = messages.filter((m) => !m.read && !m.archived).length

  const DetailActions = ({ m }: { m: Message }) => (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild size="sm" className="rounded-full">
        <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'your message'}`)}`}>
          <Reply className="mr-1 h-4 w-4" /> Reply by email
        </a>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="rounded-full"
        onClick={() => void toggleArchive(m)}
        disabled={busyId === m.id}
      >
        {busyId === m.id ? (
          <Loader2 className="mr-1 h-4 w-4 animate-spin" />
        ) : m.archived ? (
          <ArchiveRestore className="mr-1 h-4 w-4" />
        ) : (
          <Archive className="mr-1 h-4 w-4" />
        )}
        {m.archived ? 'Unarchive' : 'Archive'}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="rounded-full text-muted-foreground hover:text-red-600"
        onClick={() => setDeleteTarget(m)}
      >
        <Trash2 className="mr-1 h-4 w-4" /> Delete
      </Button>
    </div>
  )

  const MessageDetail = ({ m }: { m: Message }) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight">{m.subject || '(no subject)'}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {m.name} ·{' '}
            <a href={`mailto:${m.email}`} className="text-primary hover:underline">
              {m.email}
            </a>
          </p>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">{formatDate(m.createdAt)}</span>
      </div>
      <div className="max-h-80 overflow-y-auto scrollbar-thin whitespace-pre-wrap rounded-xl bg-muted/40 p-4 text-sm leading-relaxed">
        {m.message}
      </div>
      <DetailActions m={m} />
    </div>
  )

  return (
    <div>
      <AdminHeader
        title="Messages"
        description="Inquiries from the contact form. Opening a message marks it as read."
        icon="Mail"
      />

      <div className="mb-4 flex items-center gap-3">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as 'inbox' | 'archived')}>
          <TabsList className="rounded-full">
            <TabsTrigger value="inbox" className="rounded-full">
              Inbox
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-full">
              Archived
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {unreadCount > 0 ? (
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            {unreadCount} unread
          </span>
        ) : null}
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
          {/* List */}
          <Card className="rounded-2xl border bg-card">
            <CardContent className="p-2">
              {visible.length === 0 ? (
                <EmptyState
                  icon="MailOpen"
                  title={filter === 'archived' ? 'Nothing archived' : 'Inbox zero'}
                  description={
                    filter === 'archived' ? 'Archived messages are kept here.' : 'New contact form messages will appear here.'
                  }
                />
              ) : (
                <ul className="max-h-[560px] space-y-1 overflow-y-auto scrollbar-thin">
                  {visible.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => void openMessage(m)}
                        className={cn(
                          'w-full rounded-xl px-3 py-2.5 text-left transition',
                          selectedId === m.id ? 'bg-primary/10' : 'hover:bg-muted'
                        )}
                      >
                        <div className="flex items-center gap-2">
                          {!m.read ? <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" /> : null}
                          <span className={cn('flex-1 truncate text-sm', m.read ? 'font-normal' : 'font-semibold')}>
                            {m.name}
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground">{formatDate(m.createdAt)}</span>
                        </div>
                        <p className={cn('mt-0.5 truncate text-sm', m.read ? 'text-muted-foreground' : 'font-medium')}>
                          {m.subject || '(no subject)'}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.message}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Detail — desktop */}
          <Card className="hidden rounded-2xl border bg-card lg:block">
            <CardContent className="p-6">
              {selected ? (
                <MessageDetail m={selected} />
              ) : (
                <div className="flex h-full min-h-64 flex-col items-center justify-center text-sm text-muted-foreground">
                  <MailOpen className="mb-2 h-8 w-8 opacity-50" />
                  Select a message to read it here.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Detail — mobile sheet */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="right" className="overflow-y-auto scrollbar-thin sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="sr-only">Message</SheetTitle>
            <SheetDescription className="sr-only">Message details</SheetDescription>
          </SheetHeader>
          {selected ? <div className="px-4 pb-6 pt-0"><MessageDetail m={selected} /></div> : null}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this message?"
        description={
          deleteTarget
            ? `Message from ${deleteTarget.name} (${deleteTarget.email}) will be permanently removed.`
            : ''
        }
        loading={deleting}
        onConfirm={() => remove()}
      />
    </div>
  )
}
