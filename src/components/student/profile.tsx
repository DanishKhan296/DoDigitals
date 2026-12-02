'use client'

import { useState } from 'react'
import { KeyRound, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { api, ApiError } from '@/lib/client/api'
import { useSession } from '@/lib/client/session'
import { PageLoader } from '@/components/shared/ui-bits'
import { initialsOf } from './layout'

export default function Profile() {
  const { user, refresh } = useSession()

  // Profile form
  const [name, setName] = useState(user?.name ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [savingProfile, setSavingProfile] = useState(false)

  // Password form
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordTried, setPasswordTried] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  if (!user) return <PageLoader />

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingProfile || name.trim().length < 2) {
      if (name.trim().length < 2) toast.error('Please enter your full name (at least 2 characters).')
      return
    }
    setSavingProfile(true)
    try {
      await api.auth.updateProfile({ name: name.trim(), bio })
      await refresh()
      toast.success('Profile updated')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong')
    } finally {
      setSavingProfile(false)
    }
  }

  const passwordErrors = {
    length: newPassword.length > 0 && newPassword.length < 8 ? 'New password must be at least 8 characters.' : undefined,
    match:
      confirmPassword.length > 0 && confirmPassword !== newPassword ? 'Passwords do not match.' : undefined,
  }
  const passwordInvalid =
    newPassword.length < 8 || confirmPassword !== newPassword

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordTried(true)
    if (savingPassword || passwordInvalid) return
    setSavingPassword(true)
    try {
      await api.auth.updateProfile({ currentPassword, newPassword })
      toast.success('Password updated')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordTried(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Profile</h1>
        <p className="mt-1 text-muted-foreground">Manage your personal details and account security.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* Profile card */}
        <Card className="rounded-2xl border bg-card shadow-lg shadow-primary/10">
          <CardHeader className="p-6 pb-2">
            <CardTitle className="font-heading text-lg font-bold tracking-tight">Personal details</CardTitle>
            <CardDescription>This information appears inside your learning experience.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-4">
            <div className="flex items-center gap-4">
              {user.avatar ? (
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border bg-muted">
                  <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
                </div>
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 font-heading text-lg font-bold text-primary"
                >
                  {initialsOf(user.name)}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <Separator className="my-5" />

            <form onSubmit={saveProfile} className="space-y-4" aria-label="Edit profile">
              <div className="space-y-2">
                <Label htmlFor="profile-name">Full name</Label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  className="h-11"
                  aria-label="Full name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-bio">Bio</Label>
                <Textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  placeholder="A short introduction — what you do and what you are learning."
                  aria-label="Bio"
                  className="resize-none"
                />
              </div>
              <Button type="submit" className="rounded-full" disabled={savingProfile}>
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {savingProfile ? 'Saving…' : 'Save changes'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password card */}
        <Card className="rounded-2xl border bg-card shadow-lg shadow-primary/10">
          <CardHeader className="p-6 pb-2">
            <CardTitle className="font-heading text-lg font-bold tracking-tight">Password</CardTitle>
            <CardDescription>Use at least 8 characters. A strong password protects your access.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-4">
            <form onSubmit={savePassword} className="space-y-4" aria-label="Change password">
              <div className="space-y-2">
                <Label htmlFor="password-current">Current password</Label>
                <Input
                  id="password-current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-11"
                  aria-label="Current password"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password-new">New password</Label>
                <Input
                  id="password-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11"
                  aria-label="New password"
                  aria-invalid={Boolean(passwordTried && passwordErrors.length)}
                  required
                />
                {passwordTried && passwordErrors.length ? (
                  <p className="text-xs text-destructive">{passwordErrors.length}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password-confirm">Confirm new password</Label>
                <Input
                  id="password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-11"
                  aria-label="Confirm new password"
                  aria-invalid={Boolean(passwordTried && passwordErrors.match)}
                  required
                />
                {passwordTried && passwordErrors.match ? (
                  <p className="text-xs text-destructive">{passwordErrors.match}</p>
                ) : null}
              </div>
              <Button type="submit" className="rounded-full" disabled={savingPassword}>
                {savingPassword ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                )}
                {savingPassword ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
