// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — Authentication (server-side)
// scrypt password hashing + HMAC-signed httpOnly session cookies + role guards
// ─────────────────────────────────────────────────────────────────────────────

import crypto from 'crypto'
import { cookies } from 'next/headers'
import { getStore } from './store'
import type { SafeUser, User } from './types'

const COOKIE_NAME = 'dd_session'
const SESSION_DAYS = 7

function secret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'do-digitals-local-dev-secret-change-me'
  )
}

// ─── Passwords ───────────────────────────────────────────────────────────────

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, hash] = stored.split(':')
    if (!salt || !hash) return false
    const candidate = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(hash, 'hex')
    return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected)
  } catch {
    return false
  }
}

// ─── Session tokens ──────────────────────────────────────────────────────────

interface SessionPayload {
  uid: string
  role: string
  iat: number
  exp: number
}

function sign(data: string): string {
  return crypto.createHmac('sha256', secret()).update(data).digest('base64url')
}

export function createToken(user: Pick<User, 'id' | 'role'>): string {
  const payload: SessionPayload = {
    uid: user.id,
    role: user.role,
    iat: Date.now(),
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${sign(body)}`
}

export function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = sign(body)
  try {
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload
    if (!payload.exp || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: SESSION_DAYS * 24 * 60 * 60,
  path: '/',
}

// ─── Current user ────────────────────────────────────────────────────────────

export function toSafeUser(user: User): SafeUser {
  const { passwordHash: _ph, ...safe } = user
  return safe
}

export async function getSessionUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    const payload = verifyToken(token)
    if (!payload) return null
    const user = await getStore().get<User>('users', payload.uid)
    if (!user || !user.active) return null
    return user
  } catch {
    return null
  }
}

export async function getSessionToken(): Promise<string | undefined> {
  try {
    const cookieStore = await cookies()
    return cookieStore.get(COOKIE_NAME)?.value
  } catch {
    return undefined
  }
}
