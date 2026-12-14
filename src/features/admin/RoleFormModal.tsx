import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import {
  Button,
  Checkbox,
  ErrorState,
  Input,
  Modal,
  Spinner,
  useToast,
} from '../../components/common';
import type { RoleItem } from '../../types/role';
import {
  useCreateRole,
  usePermissionCatalog,
  useUpdateRole,
} from './useRoles';

export interface RoleFormModalProps {
  open: boolean;
  roleToEdit: RoleItem | null;
  onClose: () => void;
}

export function RoleFormModal({
  open,
  roleToEdit,
  onClose,
}: RoleFormModalProps) {
  const isEdit = Boolean(roleToEdit);
  const { showToast } = useToast();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [permSearch, setPermSearch] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const catalogQuery = usePermissionCatalog(open);
  const createMutation = useCreateRole();
  const updateMutation = useUpdateRole();

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!open) return;
    setName(roleToEdit?.name ?? '');
    setDescription(roleToEdit?.description ?? '');
    setSelectedPermissions(roleToEdit?.permissions ?? []);
    setPermSearch('');
    setOnlySelected(false);
    setNameError(undefined);
  }, [open, roleToEdit]);

  function togglePermission(permKey: string) {
    setSelectedPermissions((prev) =>
      prev.includes(permKey)
        ? prev.filter((item) => item !== permKey)
        : [...prev, permKey],
    );
  }

  function toggleModuleAll(modulePermissions: string[]) {
    const allSelected = modulePermissions.every((p) =>
      selectedPermissions.includes(p),
    );
    if (allSelected) {
      setSelectedPermissions((prev) =>
        prev.filter((p) => !modulePermissions.includes(p)),
      );
    } else {
      setSelectedPermissions((prev) =>
        Array.from(new Set([...prev, ...modulePermissions])),
      );
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError('Role name is required');
      nameInputRef.current?.focus();
      return;
    }
    if (trimmedName.length > 80) {
      setNameError('Role name must be 80 characters or fewer');
      nameInputRef.current?.focus();
      return;
    }
    setNameError(undefined);

    try {
      if (isEdit && roleToEdit) {
        await updateMutation.mutateAsync({
          id: roleToEdit.id,
          input: {
            name: trimmedName,
            description: description.trim() || undefined,
            permissions: selectedPermissions,
          },
        });
        showToast(`Updated role "${trimmedName}"`, 'success');
      } else {
        await createMutation.mutateAsync({
          name: trimmedName,
          description: description.trim() || undefined,
          permissions: selectedPermissions,
        });
        showToast(`Created role "${trimmedName}"`, 'success');
      }
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not save role',
        'error',
      );
    }
  }

  const groups = catalogQuery.data ?? [];

  const filteredGroups = useMemo(() => {
    const query = permSearch.trim().toLowerCase();
    return groups
      .map((group) => {
        const matchingPerms = group.permissions.filter((perm) => {
          if (onlySelected && !selectedPermissions.includes(perm.key)) {
            return false;
          }
          if (!query) return true;
          return (
            perm.label.toLowerCase().includes(query) ||
            perm.key.toLowerCase().includes(query) ||
            perm.description.toLowerCase().includes(query) ||
            group.label.toLowerCase().includes(query)
          );
        });
        return { ...group, permissions: matchingPerms };
      })
      .filter((group) => group.permissions.length > 0);
  }, [groups, permSearch, onlySelected, selectedPermissions]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit role: ${roleToEdit?.name}` : 'Add Role'}
      description="Configure role details and select module-wise permissions."
      disableClose={isSubmitting}
      size="xl"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            ref={nameInputRef}
            label="Role name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(undefined);
            }}
            placeholder="e.g. manager, support, viewer"
            error={nameError}
          />
          <Input
            label="Description"
            maxLength={255}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description of what this role can access"
          />
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-text">
              Permissions ({selectedPermissions.length} selected)
            </h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute top-3 left-3.5 text-text-muted"
                aria-hidden="true"
              />
              <Input
                aria-label="Search permissions"
                placeholder="Search permissions by name, module, or key..."
                value={permSearch}
                onChange={(e) => setPermSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            <Checkbox
              label="Checked only"
              checked={onlySelected}
              onChange={(e) => setOnlySelected(e.target.checked)}
            />
          </div>

          {catalogQuery.isLoading && <Spinner label="Loading permissions..." />}
          {catalogQuery.isError && (
            <ErrorState
              message={catalogQuery.error.message}
              onRetry={() => void catalogQuery.refetch()}
            />
          )}

          {!catalogQuery.isLoading && !catalogQuery.isError && (
            <div className="max-h-[42vh] space-y-4 overflow-y-auto pr-1">
              {filteredGroups.length === 0 ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  No permissions match your current filter.
                </p>
              ) : (
                filteredGroups.map((group) => {
                  const moduleKeys = group.permissions.map((p) => p.key);
                  const allSelected =
                    moduleKeys.length > 0 &&
                    moduleKeys.every((k) => selectedPermissions.includes(k));

                  return (
                    <div
                      key={group.module}
                      className="rounded-xl border border-border bg-surface-hover/50 p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                        <h4 className="text-sm font-semibold text-text">
                          {group.label}
                        </h4>
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-text-secondary">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={() => toggleModuleAll(moduleKeys)}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                          Select All
                        </label>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {group.permissions.map((perm) => (
                          <Checkbox
                            key={perm.key}
                            label={perm.label}
                            description={perm.description}
                            checked={selectedPermissions.includes(perm.key)}
                            onChange={() => togglePermission(perm.key)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create role'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
