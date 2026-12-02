'use client'

import { GraduationCap } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Course thumbnail with a branded gradient fallback when no image exists.
 */
export default function CourseThumb({
  src,
  alt,
  className,
  iconClassName,
}: {
  src?: string | null
  alt: string
  className?: string
  iconClassName?: string
}) {
  if (src) {
    return (
      <div className={cn('relative overflow-hidden bg-muted', className)}>
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      </div>
    )
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex items-center justify-center bg-gradient-to-br from-primary/30 via-primary/10 to-transparent',
        className
      )}
    >
      <GraduationCap className={cn('h-10 w-10 text-primary/70', iconClassName)} />
    </div>
  )
}
