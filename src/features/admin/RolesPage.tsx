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
import {
  ArrowUpDown,
  Eye,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  DataTable,
  DataTablePagination,
  Input,
  Select,
  useToast,
} from '../../components/common';
import { PERMISSIONS, hasPermission } from '../../lib/permissions';
import type { RoleItem } from '../../types/role';
import { useCurrentUser } from '../auth/useAuth';
import { RoleDetailModal } from './RoleDetailModal';
import { RoleFormModal } from './RoleFormModal';
import { useDeleteRole, usePermissionCatalog, useRoles } from './useRoles';

export function RolesPage() {
  const { showToast } = useToast();
  const currentUserQuery = useCurrentUser();
  const currentUser = currentUserQuery.data;

  const canCreate = hasPermission(currentUser, PERMISSIONS.ROLES_CREATE);
  const canUpdate = hasPermission(currentUser, PERMISSIONS.ROLES_UPDATE);
  const canDelete = hasPermission(currentUser, PERMISSIONS.ROLES_DELETE);

  const [searchQuery, setSearchQuery] = useState('');
  const [permissionFilter, setPermissionFilter] = useState('all');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleToEdit, setRoleToEdit] = useState<RoleItem | null>(null);
  const [roleToView, setRoleToView] = useState<RoleItem | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<RoleItem | null>(null);

  const rolesQuery = useRoles();
  const catalogQuery = usePermissionCatalog();
  const deleteMutation = useDeleteRole();

  const permissionFilterOptions = useMemo(() => {
    const groups = catalogQuery.data ?? [];
    const options = [{ label: 'All permissions', value: 'all' }];
    for (const group of groups) {
      for (const perm of group.permissions) {
        options.push({
          label: `${group.label}: ${perm.label}`,
          value: perm.key,
        });
      }
    }
    return options;
  }, [catalogQuery.data]);

  const filteredRoles = useMemo(() => {
    const items = rolesQuery.data ?? [];
    const q = searchQuery.trim().toLowerCase();

    return items.filter((role) => {
      if (
        permissionFilter !== 'all' &&
        !role.isRoot &&
        !role.permissions.includes(permissionFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        role.name.toLowerCase().includes(q) ||
        (role.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [rolesQuery.data, permissionFilter, searchQuery]);

  const columns = useMemo<ColumnDef<RoleItem>[]>(
    () => [
      {
        accessorKey: 'name',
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
          const role = row.original;
          return (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium capitalize text-text">
                {role.name}
              </span>
              {role.isRoot && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  <Lock size={10} /> Root (Protected)
                </span>
              )}
              {!role.isRoot && role.isSystem && (
                <span className="rounded-full border border-border bg-surface-hover px-2 py-0.5 text-[11px] text-text-muted">
                  Default
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => (
          <span className="text-xs text-text-muted">
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        id: 'permissionsCount',
        accessorFn: (row) => (row.isRoot ? 9999 : row.permissions.length),
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="inline-flex items-center gap-1 font-medium hover:text-text"
          >
            Permissions
            <ArrowUpDown size={13} />
          </button>
        ),
        cell: ({ row }) => (
          <span className="rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-xs text-text-secondary">
            {row.original.isRoot
              ? 'All permissions'
              : `${row.original.permissions.length} permission(s)`}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const role = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRoleToView(role)}
                aria-label={`View role ${role.name}`}
              >
                <Eye size={15} />
              </Button>
              {!role.isRoot && canUpdate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRoleToEdit(role);
                    setRoleModalOpen(true);
                  }}
                  aria-label={`Edit role ${role.name}`}
                >
                  <Pencil size={15} />
                </Button>
              )}
              {!role.isRoot && !role.isSystem && canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRoleToDelete(role)}
                  aria-label={`Delete role ${role.name}`}
                  className="text-text-muted hover:bg-rose-500/10 hover:text-rose-500 dark:hover:text-rose-300"
                >
                  <Trash2 size={15} />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [canDelete, canUpdate],
  );

  const table = useReactTable({
    data: filteredRoles,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  async function handleConfirmDelete() {
    if (!roleToDelete) return;
    try {
      await deleteMutation.mutateAsync(roleToDelete.id);
      showToast(`Deleted role "${roleToDelete.name}"`, 'success');
      setRoleToDelete(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not delete role',
        'error',
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Roles</h1>
          <p className="mt-1 text-sm text-text-muted">
            Create and manage roles and module-wise permissions.
          </p>
        </div>

        {canCreate && (
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => {
              setRoleToEdit(null);
              setRoleModalOpen(true);
            }}
          >
            Add Role
          </Button>
        )}
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5">
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_280px]">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute top-3.5 left-3.5 text-text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search roles"
              placeholder="Search roles by name or description..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Filter by permission"
            isSearchable
            options={permissionFilterOptions}
            value={permissionFilter}
            onChange={(value) => {
              setPermissionFilter(value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
          />
        </div>

        <DataTable
          table={table}
          isLoading={rolesQuery.isLoading}
          errorMessage={
            rolesQuery.isError
              ? `Could not load roles: ${rolesQuery.error.message}`
              : undefined
          }
          onRetry={() => void rolesQuery.refetch()}
          emptyTitle="No roles match your filters"
          emptyDescription="Try adjusting your search or permission filter."
        />

        {!rolesQuery.isLoading &&
          !rolesQuery.isError &&
          filteredRoles.length > 0 && <DataTablePagination table={table} />}
      </section>

      <RoleDetailModal
        role={roleToView}
        onClose={() => setRoleToView(null)}
      />

      <RoleFormModal
        open={roleModalOpen}
        roleToEdit={roleToEdit}
        onClose={() => {
          setRoleModalOpen(false);
          setRoleToEdit(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(roleToDelete)}
        title="Delete role"
        message={
          roleToDelete
            ? `Delete role "${roleToDelete.name}"? Users assigned to this role will lose its permissions.`
            : ''
        }
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setRoleToDelete(null)}
      />
    </div>
  );
}

