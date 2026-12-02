// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — API utilities: responses, guards, validation
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSessionUser } from './auth'
import { ensureDatabase } from './bootstrap'
import { ensureSeed as runSeedOnce } from './seed'
import type { User } from './types'

export class ApiError extends Error {
  status: number
  code?: string
  constructor(status: number, message: string, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data as Record<string, unknown>, { status })
}

export function fail(status: number, message: string, code?: string) {
  return NextResponse.json({ error: message, ...(code ? { code } : {}) }, { status })
}

export async function handle(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    await ensureSeed()
    return await fn()
  } catch (err) {
    if (err instanceof ApiError) return fail(err.status, err.message, err.code)
    console.error('[api]', err)
    const message = err instanceof Error ? err.message : 'Internal server error'
    return fail(500, message)
  }
}

/**
 * Runs before any database-backed API: makes sure the Supabase schema exists
 * (auto-migrating when a DB password is configured) and seeds defaults.
 * Throws a 503 with code DB_SETUP when the schema is still missing, so the
 * frontend can show the actionable setup screen instead of fake data.
 */
export async function ensureSeed(): Promise<void> {
  const status = await ensureDatabase()
  if (!status.schemaReady) {
    throw new ApiError(
      503,
      'The Supabase database schema is not applied yet. Open Admin → System (or run supabase/schema.sql in the Supabase SQL Editor) to complete setup.',
      'DB_SETUP'
    )
  }
  await runSeedOnce()
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUser()
  if (!user) throw new ApiError(401, 'Authentication required. Please sign in.')
  return user
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser()
  if (user.role !== 'admin') throw new ApiError(403, 'Administrator access required.')
  return user
}

export async function parseBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let json: unknown
  try {
    json = await req.json()
  } catch {
    throw new ApiError(400, 'Invalid JSON body.')
  }
  const result = schema.safeParse(json)
  if (!result.success) {
    const first = result.error.issues[0]
    const field = first?.path?.join('.') || 'input'
    throw new ApiError(400, `${field}: ${first?.message ?? 'Invalid value'}`)
  }
  return result.data
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) || `item-${Date.now().toString(36)}`
}

export function publicUser(user: User) {
  const { passwordHash: _ph, ...safe } = user
  return safe
}

// ─── Software helpers ────────────────────────────────────────────────────────

import type { Category, Software, SoftwareWithCategory } from './types'

export function withCategory(item: Software, categories: Category[]): SoftwareWithCategory {
  const category = categories.find((c) => c.id === item.categoryId)
  return {
    ...item,
    category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
  }
}
