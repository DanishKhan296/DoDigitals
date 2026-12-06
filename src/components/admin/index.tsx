
'use client'

// Admin SPA router — AppShell mounts <AdminApp subpath={path}/> for /admin* paths.

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { AdminLayout } from './layout'
import OverviewPage from './overview'
import ServicesPage from './services'
import AiAutomationAdminPage from './ai-automation'
import PortfolioAdminPage from './portfolio'
import CoursesPage from './courses'
import CourseEditorPage from './course-editor'
import SoftwarePage from './software'
import SoftwareRequestsPage from './software-requests'
import ToolsAdminPage from './tools'
import MediaPage from './media'
import PaymentsPage from './payments'
import EnrollmentsPage from './enrollments'
import MessagesPage from './messages'
import AiInquiriesPage from './ai-inquiries'
import CertificatesAdminPage from './certificates'
import TestimonialsPage from './testimonials'
import FaqsPage from './faqs'
import UsersPage from './users'
import SettingsPage from './settings'
import SystemPage from './system'
import { AdminHeader } from './bits'
import { Button } from '@/components/ui/button'
import { navigateTo } from '@/hooks/use-hash-route'

function UnknownPage() {
  return (
    <div>
      <AdminHeader
        title="Page not found"
        description="The admin page you requested does not exist."
      />
      <Button className="rounded-full" onClick={() => navigateTo('/admin')}>
        Back to Overview
      </Button>
    </div>
  )
}

export default function AdminApp({ subpath }: { subpath: string }) {
  const segments = subpath.split('/').filter(Boolean).slice(1)

  let content: ReactNode

  if (segments.length === 0) {
    content = <OverviewPage />
  } else {
    switch (segments[0]) {
      case 'services':
        content = <ServicesPage />
        break

      case 'ai-automation':
        content = <AiAutomationAdminPage />
        break

      case 'portfolio':
        content = <PortfolioAdminPage />
        break

      case 'tools':
        content = <ToolsAdminPage />
        break

      case 'courses':
        content =
          segments.length > 1 && segments[1] ? (
            <CourseEditorPage courseId={segments[1]} />
          ) : (
            <CoursesPage />
          )
        break

      case 'software':
        content = <SoftwarePage />
        break

      case 'software-requests':
        content = <SoftwareRequestsPage />
        break

      case 'media':
        content = <MediaPage />
        break

      case 'payments':
        content = <PaymentsPage />
        break

      case 'enrollments':
        content = <EnrollmentsPage />
        break

      case 'certificates':
        content = <CertificatesAdminPage />
        break

      case 'ai-inquiries':
        content = <AiInquiriesPage />
        break

      case 'messages':
        content = <MessagesPage />
        break

      case 'testimonials':
        content = <TestimonialsPage />
        break

      case 'faqs':
        content = <FaqsPage />
        break

      case 'users':
        content = <UsersPage />
        break

      case 'settings':
        content = <SettingsPage />
        break

      case 'system':
        content = <SystemPage />
        break

      default:
        content = <UnknownPage />
    }
  }

  return (
    <AdminLayout subpath={subpath}>
      <motion.div
        key={subpath}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        {content}
      </motion.div>
    </AdminLayout>
  )
}
