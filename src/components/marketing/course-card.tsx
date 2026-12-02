'use client'

import { motion } from 'framer-motion'
import { ArrowRight, BookOpen, Clock, FileText, Gauge, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { navigateTo } from '@/hooks/use-hash-route'
import { formatPrice } from '@/components/shared/ui-bits'
import type { CourseWithCategory } from '@/lib/types'
import { ImageOrThumb } from './shared'

/**
 * Shared course card used on the Home preview and the Courses listing page.
 * The whole card is clickable and keyboard accessible.
 */
export function CourseCard({ course, delay = 0 }: { course: CourseWithCategory; delay?: number }) {
  const open = () => navigateTo(`/courses/${course.id}`)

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
      aria-label={`View course: ${course.title}`}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <ImageOrThumb
          src={course.thumbnail}
          alt={course.title}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {course.category ? (
            <Badge className="border bg-background/90 text-foreground backdrop-blur">{course.category.name}</Badge>
          ) : null}
          {course.contentType === 'pdf' ? (
            <Badge className="border border-sky-500/40 bg-background/90 text-sky-700 backdrop-blur dark:text-sky-300">
              <FileText className="mr-1 h-3 w-3" aria-hidden="true" /> PDF course
            </Badge>
          ) : course.contentType === 'video' ? (
            <Badge className="border border-sky-500/40 bg-background/90 text-sky-700 backdrop-blur dark:text-sky-300">
              <Video className="mr-1 h-3 w-3" aria-hidden="true" /> Video course
            </Badge>
          ) : null}
        </div>
        <div className="absolute right-3 top-3">
          {course.type === 'free' ? (
            <Badge className="border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 backdrop-blur dark:text-emerald-300">
              Free
            </Badge>
          ) : (
            <Badge className="bg-primary text-primary-foreground backdrop-blur">
              {formatPrice(course.price, course.currency)}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {course.level}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {course.contentType === 'pdf'
              ? 'PDF course'
              : course.contentType === 'video'
                ? 'Video course'
                : `${course.lessonCount ?? 0} lessons`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {course.durationHours}h
          </span>
        </div>

        <h3 className="font-heading text-lg font-semibold leading-snug transition-colors group-hover:text-primary">
          {course.title}
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{course.shortDescription}</p>

        <div className="mt-auto pt-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              open()
            }}
            className="-ml-2 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
            aria-label={`View course: ${course.title}`}
          >
            View course
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
