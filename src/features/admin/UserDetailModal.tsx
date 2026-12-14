import { Lock } from 'lucide-react';
import { Button, Modal } from '../../components/common';
import type { AdminUserItem } from '../../types/role';

export interface UserDetailModalProps {
  user: AdminUserItem | null;
  onClose: () => void;
}

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

export function UserDetailModal({ user, onClose }: UserDetailModalProps) {
  return (
    <Modal
      open={Boolean(user)}
      onClose={onClose}
      title={user?.name ?? 'User Details'}
      description={user?.email}
      size="md"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {user && (
        <div className="grid gap-3 rounded-xl border border-border bg-surface-hover p-4 text-xs sm:grid-cols-2">
          <div>
            <p className="text-text-muted">Name</p>
            <p className="mt-0.5 font-medium text-text">{user.name}</p>
          </div>
          <div>
            <p className="text-text-muted">Email</p>
            <p className="mt-0.5 font-medium text-text">{user.email}</p>
          </div>
          <div>
            <p className="text-text-muted">Role</p>
            <p className="mt-0.5 flex items-center gap-1 font-medium capitalize text-text">
              {user.role?.isRoot && <Lock size={11} />}
              {user.role?.name ?? 'Unassigned'}
            </p>
          </div>
          <div>
            <p className="text-text-muted">Status</p>
            <p className="mt-0.5 font-medium text-text">
              {user.isActive ? 'Active' : 'Inactive'}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-text-muted">Created</p>
            <p className="mt-0.5 font-medium text-text">
              {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}

