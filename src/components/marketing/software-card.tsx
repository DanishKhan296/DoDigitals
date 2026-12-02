'use client'

import { motion } from 'framer-motion'
import { ArrowRight, Download, Package } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Icon } from '@/components/shared/icon'
import { navigateTo } from '@/hooks/use-hash-route'
import { formatPrice } from '@/components/shared/ui-bits'
import type { SoftwareWithCategory } from '@/lib/types'

/**
 * Shared software card used on the Home preview and the Software Store page.
 * The whole card is clickable and keyboard accessible.
 */
export function SoftwareCard({
  software,
  delay = 0,
}: {
  software: SoftwareWithCategory
  delay?: number
}) {
  const open = () => navigateTo(`/software/${software.id}`)

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5, delay }}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={`View software: ${software.name}`}
    >
      <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-gradient-to-br from-primary/20 via-primary/8 to-transparent">
        {software.image ? (
          <img
            src={software.image}
            alt={software.name}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <Package
            className="h-14 w-14 text-primary/60 transition-transform duration-500 group-hover:scale-110"
            aria-hidden="true"
          />
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {software.category ? (
            <Badge className="border bg-background/90 text-foreground backdrop-blur">
              {software.category.name}
            </Badge>
          ) : null}
        </div>
        <div className="absolute right-3 top-3">
          {software.type === 'free' ? (
            <Badge className="border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 backdrop-blur dark:text-emerald-300">
              Free
            </Badge>
          ) : (
            <Badge className="bg-primary text-primary-foreground backdrop-blur">
              {formatPrice(software.price, software.currency)}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="flex items-center gap-3">
          {software.icon ? (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon name={software.icon} className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          ) : null}
          <div className="min-w-0">
            <h3 className="truncate font-heading text-lg font-semibold leading-snug transition-colors group-hover:text-primary">
              {software.name}
            </h3>
            {software.version ? (
              <p className="text-[11px] text-muted-foreground">Version {software.version}</p>
            ) : null}
          </div>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{software.shortDescription}</p>

        <div className="mt-auto flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              open()
            }}
            className="-ml-2 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
            aria-label={`View software: ${software.name}`}
          >
            View details
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </button>
          {software.type === 'free' ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Instant download
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              Request access
            </span>
          )}
        </div>
      </div>
    </motion.div>
  )
}
