'use client'

import { useEffect, useRef, useState } from 'react'
import { CircleAlert, ImageUp, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { api, ApiError } from '@/lib/client/api'
import { formatPrice } from '@/components/shared/ui-bits'
import type { Software } from '@/lib/types'

const MAX_SCREENSHOT_MB = 5

interface SoftwareRequestDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  software: Software
  methods: string[]
  instructions: string
  /** Called after a purchase request was created successfully. */
  onSubmitted: () => void
}

export function SoftwareRequestDialog({
  open,
  onOpenChange,
  software,
  methods,
  instructions,
  onSubmitted,
}: SoftwareRequestDialogProps) {
  const [method, setMethod] = useState<string>(methods[0] ?? '')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Reset the form when the dialog opens.
  useEffect(() => {
    if (open) {
      setMethod(methods[0] ?? '')
      setReference('')
      setNote('')
      setFile(null)
      setPreviewUrl(null)
      setFileError(null)
      setSubmitting(false)
    }
  }, [open, methods])

  // Revoke the local object URL on unmount.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleFile = (selected: File | undefined) => {
    setFileError(null)
    if (!selected) {
      setFile(null)
      setPreviewUrl(null)
      return
    }
    if (!selected.type.startsWith('image/')) {
      setFileError('The receipt must be an image file (PNG, JPG, WEBP).')
      setFile(null)
      setPreviewUrl(null)
      return
    }
    if (selected.size > MAX_SCREENSHOT_MB * 1024 * 1024) {
      setFileError(`The receipt must be ${MAX_SCREENSHOT_MB}MB or smaller.`)
      setFile(null)
      setPreviewUrl(null)
      return
    }
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  const resetFile = () => {
    setFile(null)
    setPreviewUrl(null)
    setFileError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      setFileError('Please attach a screenshot of your payment receipt.')
      return
    }
    setSubmitting(true)
    try {
      await api.softwareRequests.create({
        softwareId: software.id,
        method,
        reference: reference.trim() || undefined,
        note: note.trim() || undefined,
        screenshot: file,
      })
      toast.success('Purchase request submitted — we will review within 24 hours')
      resetFile()
      onOpenChange(false)
      onSubmitted()
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.message
          ? err.message
          : 'Could not submit the purchase request. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">Purchase request</DialogTitle>
          <DialogDescription>
            Complete your payment, then submit the details below to unlock &quot;{software.name}&quot;.
          </DialogDescription>
        </DialogHeader>

        <Alert className="border-primary/30 bg-primary/5">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <AlertTitle>How it works</AlertTitle>
          <AlertDescription>{instructions}</AlertDescription>
        </Alert>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {/* Amount */}
          <div className="flex items-center justify-between rounded-xl border bg-muted/40 px-4 py-3">
            <span className="text-sm text-muted-foreground">Amount to send</span>
            <span className="font-heading text-lg font-bold">
              {formatPrice(software.price, software.currency)}
            </span>
          </div>

          {/* Method */}
          <div className="space-y-2">
            <Label htmlFor="software-payment-method">Payment method</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger id="software-payment-method" className="w-full" aria-label="Payment method">
                <SelectValue placeholder="Select a payment method" />
              </SelectTrigger>
              <SelectContent>
                {methods.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reference */}
          <div className="space-y-2">
            <Label htmlFor="software-payment-reference">Transaction reference (optional)</Label>
            <Input
              id="software-payment-reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. TRX-88213 or last 4 digits"
              maxLength={120}
            />
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label htmlFor="software-payment-note">Note (optional)</Label>
            <Textarea
              id="software-payment-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything our team should know about this payment"
              rows={3}
              maxLength={1000}
            />
          </div>

          {/* Screenshot */}
          <div className="space-y-2">
            <Label htmlFor="software-payment-screenshot">Payment receipt (required)</Label>
            <Input
              ref={inputRef}
              id="software-payment-screenshot"
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="cursor-pointer file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-primary-foreground"
              aria-invalid={!!fileError}
            />
            <p className="text-xs text-muted-foreground">PNG, JPG or WEBP up to {MAX_SCREENSHOT_MB}MB.</p>
            {fileError ? (
              <p className="flex items-center gap-1.5 text-xs font-medium text-destructive" role="alert">
                <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                {fileError}
              </p>
            ) : null}
            {previewUrl ? (
              <div className="relative overflow-hidden rounded-xl border">
                <img
                  src={previewUrl}
                  alt="Payment receipt preview"
                  className="max-h-44 w-full object-cover"
                />
                <div className="flex items-center justify-between border-t bg-muted/40 px-3 py-2">
                  <span className="truncate text-xs text-muted-foreground">{file?.name}</span>
                  <button
                    type="button"
                    onClick={resetFile}
                    className="text-xs font-medium text-destructive hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : !fileError ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed px-4 py-5 text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
              >
                <ImageUp className="h-5 w-5 text-primary" aria-hidden="true" />
                <span className="text-xs">Click to upload the receipt screenshot</span>
              </button>
            ) : null}
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Your download unlocks automatically after our team approves the request — usually within 24
            hours. Track its status any time in your dashboard under My Software.
          </p>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" className="h-11 rounded-full" disabled={submitting || !method}>
              {submitting ? (
                <>
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
                  Submitting...
                </>
              ) : (
                'Submit purchase request'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
