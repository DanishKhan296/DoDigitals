'use client'

// Users manager: roles, activation and deletion — with self-protection.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/client/api'
import type { Role, SafeUser } from '@/lib/types'
import { useSession } from '@/lib/client/session'
import { AdminHeader, ConfirmDialog, TagBadge, initials, toastError } from './bits'
import { EmptyState, PageLoader, formatDate } from '@/components/shared/ui-bits'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export default function UsersPage() {
  const { user: me } = useSession()
  const [users, setUsers] = useState<SafeUser[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SafeUser | null>(null)
  const [deleting, setDeleting] = useState(false)

  const RoleBadge = ({ role }: { role: Role }) =>
    role === 'admin' ? (
      <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
        Admin
      </span>
    ) : (
      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        Student
      </span>
    )

  const load = useCallback(async () => {
    try {
      const { users: list } = await api.users.list()
      setUsers(list)
    } catch (err) {
      toastError(err, 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const patchUser = async (u: SafeUser, patch: { role?: Role; active?: boolean }) => {
    setBusyId(u.id)
    try {
      const { user: updated } = await api.users.update(u.id, patch)
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
      toast.success('User updated')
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
      await api.users.remove(deleteTarget.id)
      toast.success('User deleted')
      setDeleteTarget(null)
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setDeleting(false)
    }
  }

  const RoleSelect = ({ u }: { u: SafeUser }) => {
    const isSelf = me?.id === u.id
    return (
      <Select
        value={u.role}
        onValueChange={(role) => void patchUser(u, { role: role as Role })}
        disabled={isSelf || busyId === u.id}
      >
        <SelectTrigger className="h-8 w-28 rounded-full text-xs" aria-label={`Role for ${u.name}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="admin">Admin</SelectItem>
          <SelectItem value="student">Student</SelectItem>
        </SelectContent>
      </Select>
    )
  }

  const DeleteButton = ({ u }: { u: SafeUser }) => {
    const isSelf = me?.id === u.id
    return (
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 rounded-full text-muted-foreground hover:text-red-600"
        disabled={isSelf}
        onClick={() => setDeleteTarget(u)}
        aria-label={isSelf ? 'You cannot delete your own account' : `Delete ${u.name}`}
        title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    )
  }

  return (
    <div>
      <AdminHeader
        title="Users"
        description="Manage accounts, roles and access. You cannot change your own role or deactivate yourself."
        icon="Users"
      />

      {loading ? (
        <PageLoader />
      ) : users.length === 0 ? (
        <EmptyState icon="Users" title="No users found" description="User accounts will appear here." />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden rounded-2xl border bg-card md:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Last login</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const isSelf = me?.id === u.id
                    return (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {initials(u.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {u.name}
                                {isSelf ? <span className="ml-1.5 text-xs text-muted-foreground">(you)</span> : null}
                              </p>
                              <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                {u.email} <RoleBadge role={u.role} />
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <RoleSelect u={u} />
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={u.active}
                            onCheckedChange={(active) => void patchUser(u, { active })}
                            disabled={isSelf || busyId === u.id}
                            aria-label={`Toggle active for ${u.name}`}
                          />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end">
                            <DeleteButton u={u} />
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {users.map((u) => {
              const isSelf = me?.id === u.id
              return (
                <Card key={u.id} className="rounded-2xl border bg-card">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {initials(u.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {u.name}
                          {isSelf ? <span className="ml-1.5 text-xs text-muted-foreground">(you)</span> : null}
                        </p>
                        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                          {u.email} <RoleBadge role={u.role} />
                        </p>
                      </div>
                      <DeleteButton u={u} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <RoleSelect u={u} />
                      <label className="flex items-center gap-2 text-sm">
                        <Switch
                          checked={u.active}
                          onCheckedChange={(active) => void patchUser(u, { active })}
                          disabled={isSelf || busyId === u.id}
                          aria-label={`Toggle active for ${u.name}`}
                        />
                        Active
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TagBadge>Joined {formatDate(u.createdAt)}</TagBadge>
                      <TagBadge>{u.lastLoginAt ? `Last login ${formatDate(u.lastLoginAt)}` : 'Never logged in'}</TagBadge>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {busyId && !loading ? (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
          <span className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm shadow-md">
            <Loader2 className="h-4 w-4 animate-spin text-primary" /> Saving changes...
          </span>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        description={
          deleteTarget
            ? `This permanently deletes ${deleteTarget.email}, their enrollments and progress. This action cannot be undone.`
            : ''
        }
        loading={deleting}
        onConfirm={() => remove()}
      />
    </div>
  )
}
