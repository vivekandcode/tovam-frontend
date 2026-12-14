import { useMemo, useState } from 'react';
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, Eye, Lock, Pencil, Plus, Search } from 'lucide-react';
import {
  Button,
  DataTable,
  DataTablePagination,
  Input,
  Select,
} from '../../components/common';
import { PERMISSIONS, hasPermission } from '../../lib/permissions';
import type { AdminUserItem } from '../../types/role';
import { useCurrentUser } from '../auth/useAuth';
import { UserDetailModal } from './UserDetailModal';
import { UserFormModal } from './UserFormModal';
import { useAdminUsers, useRoles } from './useRoles';

const statusFilterOptions = [
  { label: 'All statuses', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

export function UsersPage() {
  const currentUserQuery = useCurrentUser();
  const currentUser = currentUserQuery.data;

  const canCreate = hasPermission(currentUser, PERMISSIONS.USERS_CREATE);
  const canUpdate = hasPermission(currentUser, PERMISSIONS.USERS_UPDATE);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<AdminUserItem | null>(null);
  const [userToView, setUserToView] = useState<AdminUserItem | null>(null);

  const usersQuery = useAdminUsers();
  const rolesQuery = useRoles();
  const roles = rolesQuery.data ?? [];

  const roleFilterOptions = useMemo(
    () => [
      { label: 'All roles', value: 'all' },
      ...roles.map((r) => ({ label: r.name, value: r.id })),
    ],
    [roles],
  );

  const filteredUsers = useMemo(() => {
    const items = usersQuery.data ?? [];
    const q = searchQuery.trim().toLowerCase();

    return items.filter((user) => {
      if (roleFilter !== 'all' && user.roleId !== roleFilter) return false;
      if (statusFilter === 'active' && !user.isActive) return false;
      if (statusFilter === 'inactive' && user.isActive) return false;
      if (!q) return true;
      return (
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q)
      );
    });
  }, [usersQuery.data, roleFilter, statusFilter, searchQuery]);

  const columns = useMemo<ColumnDef<AdminUserItem>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="inline-flex items-center gap-1 font-medium hover:text-text"
          >
            User
            <ArrowUpDown size={13} />
          </button>
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium text-text">{row.original.name}</p>
            <p className="text-xs text-text-muted">{row.original.email}</p>
          </div>
        ),
      },
      {
        id: 'roleName',
        accessorFn: (row) => row.role?.name ?? '',
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="inline-flex items-center gap-1 font-medium hover:text-text"
          >
            Role
            <ArrowUpDown size={13} />
          </button>
        ),
        cell: ({ row }) => {
          const user = row.original;
          if (user.role?.isRoot) {
            return (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                <Lock size={11} /> root (Protected)
              </span>
            );
          }
          return (
            <span className="inline-flex rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-xs font-medium capitalize text-text-secondary">
              {user.role?.name ?? 'Unassigned'}
            </span>
          );
        },
      },
      {
        accessorKey: 'isActive',
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="inline-flex items-center gap-1 font-medium hover:text-text"
          >
            Status
            <ArrowUpDown size={13} />
          </button>
        ),
        cell: ({ row }) => (
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              row.original.isActive
                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-border bg-surface-hover text-text-muted'
            }`}
          >
            {row.original.isActive ? 'Active' : 'Inactive'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setUserToView(user)}
                aria-label={`View user ${user.name}`}
              >
                <Eye size={15} />
              </Button>
              {!user.role?.isRoot && canUpdate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setUserToEdit(user);
                    setUserModalOpen(true);
                  }}
                  aria-label={`Edit user ${user.name}`}
                >
                  <Pencil size={15} />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [canUpdate],
  );

  const table = useReactTable({
    data: filteredUsers,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users</h1>
          <p className="mt-1 text-sm text-text-muted">
            Create accounts, manage user status, and assign roles.
          </p>
        </div>

        {canCreate && (
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => {
              setUserToEdit(null);
              setUserModalOpen(true);
            }}
          >
            Add User
          </Button>
        )}
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5">
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px_180px]">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute top-3.5 left-3.5 text-text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search users"
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Filter by role"
            options={roleFilterOptions}
            value={roleFilter}
            onChange={(value) => {
              setRoleFilter(value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
          />
          <Select
            aria-label="Filter by status"
            options={statusFilterOptions}
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
          />
        </div>

        <DataTable
          table={table}
          isLoading={usersQuery.isLoading}
          errorMessage={
            usersQuery.isError
              ? `Could not load users: ${usersQuery.error.message}`
              : undefined
          }
          onRetry={() => void usersQuery.refetch()}
          emptyTitle="No users match your filters"
          emptyDescription="Try adjusting your search, role, or status filter."
        />

        {!usersQuery.isLoading &&
          !usersQuery.isError &&
          filteredUsers.length > 0 && <DataTablePagination table={table} />}
      </section>

      <UserDetailModal
        user={userToView}
        onClose={() => setUserToView(null)}
      />

      <UserFormModal
        open={userModalOpen}
        userToEdit={userToEdit}
        roles={roles}
        onClose={() => {
          setUserModalOpen(false);
          setUserToEdit(null);
        }}
      />
    </div>
  );
}

