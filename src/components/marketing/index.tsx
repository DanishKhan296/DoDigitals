'use client'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/ui-bits'
import { navigateTo } from '@/hooks/use-hash-route'
import { AboutPage } from './about'
import { AiAutomationPage } from './ai-automation'
import { ContactPage } from './contact'
import { CourseDetailPage } from './course-detail'
import { CoursesPage } from './courses-list'
import { MarketingHome } from './home'
import { ServicesPage } from './services'
import { SoftwareDetailPage } from './software-detail'
import { SoftwareStorePage } from './software-list'
import { PortfolioPage } from './portfolio-page'
import { ToolsPage } from './tools'

/**
 * Public marketing SPA — hash-routed by AppShell.
 * Handles: '/', '/about', '/services', '/ai-automation', '/courses',
 * '/courses/:idOrSlug', '/software', '/software/:idOrSlug', '/contact'.
 */
export default function MarketingApp({ subpath }: { subpath: string }) {
  if (subpath === '/' || subpath === '') return <MarketingHome />
  if (subpath === '/about') return <AboutPage />
  if (subpath === '/services') return <ServicesPage />
  if (subpath === '/portfolio') return <PortfolioPage />
  if (subpath === '/tools') return <ToolsPage />
  if (subpath === '/ai-automation') return <AiAutomationPage />
  if (subpath === '/courses') return <CoursesPage />
  if (subpath === '/software') return <SoftwareStorePage />

  if (subpath.startsWith('/courses')) {
    const raw = subpath.slice('/courses'.length).replace(/^\/+/, '')
    const idOrSlug = safeDecode(raw)
    // key forces a clean remount (fresh loading state) when switching courses.
    return idOrSlug ? <CourseDetailPage key={idOrSlug} idOrSlug={idOrSlug} /> : <CoursesPage />
  }

  if (subpath.startsWith('/software')) {
    const raw = subpath.slice('/software'.length).replace(/^\/+/, '')
    const idOrSlug = safeDecode(raw)
    return idOrSlug ? <SoftwareDetailPage key={idOrSlug} idOrSlug={idOrSlug} /> : <SoftwareStorePage />
  }

  if (subpath === '/contact') return <ContactPage />

  return (
    <div className="container-x section-y">
      <EmptyState
        icon="Search"
        title="Page not found"
        description="The page you are looking for does not exist or has been moved."
        action={
          <Button className="rounded-full" onClick={() => navigateTo('/')}>
            Back to Home
          </Button>
        }
      />
    </div>
  )
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
