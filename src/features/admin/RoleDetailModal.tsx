import { Lock } from 'lucide-react';
import { Button, Modal } from '../../components/common';
import type { RoleItem } from '../../types/role';
import { usePermissionCatalog } from './useRoles';

export interface RoleDetailModalProps {
  role: RoleItem | null;
  onClose: () => void;
}

export function RoleDetailModal({ role, onClose }: RoleDetailModalProps) {
  const catalogQuery = usePermissionCatalog(Boolean(role));
  const groups = catalogQuery.data ?? [];

  return (
    <Modal
      open={Boolean(role)}
      onClose={onClose}
      title={role ? `Role: ${role.name}` : 'Role Details'}
      description={role?.description ?? undefined}
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {role && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-xl border border-border bg-surface-hover p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-text-muted">Role Name</p>
              <p className="mt-0.5 font-medium capitalize text-text">
                {role.name}
              </p>
            </div>
            <div>
              <p className="text-text-muted">Type</p>
              <p className="mt-0.5 flex items-center gap-1 font-medium text-text">
                {role.isRoot ? (
                  <>
                    <Lock size={12} /> Root (Protected)
                  </>
                ) : role.isSystem ? (
                  'Default System Role'
                ) : (
                  'Custom Role'
                )}
              </p>
            </div>
            <div>
              <p className="text-text-muted">Assigned Permissions</p>
              <p className="mt-0.5 font-medium text-text">
                {role.isRoot
                  ? 'All permissions'
                  : `${role.permissions.length} permission(s)`}
              </p>
            </div>
          </div>

          <div className="max-h-[45vh] space-y-3 overflow-y-auto pr-1">
            {groups.map((group) => {
              const activePerms = group.permissions.filter(
                (p) => role.isRoot || role.permissions.includes(p.key),
              );
              if (activePerms.length === 0) return null;

              return (
                <div
                  key={group.module}
                  className="rounded-xl border border-border bg-surface-input p-3.5"
                >
                  <p className="mb-2 text-xs font-semibold text-text">
                    {group.label}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activePerms.map((p) => (
                      <span
                        key={p.key}
                        className="rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-[11px] text-text-secondary"
                      >
                        {p.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}

            {!role.isRoot && role.permissions.length === 0 && (
              <p className="py-4 text-center text-xs text-text-muted">
                No permissions assigned to this role.
              </p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

