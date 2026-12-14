import { useEffect, useMemo, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Button,
  Checkbox,
  Input,
  Modal,
  Select,
  scrollToFirstError,
  useToast,
} from '../../components/common';
import type { AdminUserItem, RoleItem } from '../../types/role';
import { useCreateAdminUser, useUpdateAdminUser } from './useRoles';

function buildUserSchema(mode: 'create' | 'edit') {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(120, 'Name must be 120 characters or fewer'),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required')
      .max(255, 'Email must be 255 characters or fewer')
      .email('Please enter a valid email address'),
    password: z
      .string()
      .max(128, 'Password must be 128 characters or fewer')
      .refine(
        (val) => {
          if (mode === 'create') return val.length >= 8;
          if (val.length > 0) return val.length >= 8;
          return true;
        },
        { message: 'Password must be at least 8 characters' },
      ),
    roleId: z.string().min(1, 'Role is required'),
    isActive: z.boolean(),
  });
}

type UserFormValues = z.infer<ReturnType<typeof buildUserSchema>>;

export interface UserFormModalProps {
  open: boolean;
  userToEdit: AdminUserItem | null;
  roles: RoleItem[];
  onClose: () => void;
}

export function UserFormModal({
  open,
  userToEdit,
  roles,
  onClose,
}: UserFormModalProps) {
  const mode = userToEdit ? 'edit' : 'create';
  const { showToast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const createMutation = useCreateAdminUser();
  const updateMutation = useUpdateAdminUser();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const assignableRoles = useMemo(
    () =>
      roles
        .filter((r) => !r.isRoot)
        .map((r) => ({ label: r.name, value: r.id })),
    [roles],
  );

  const schema = useMemo(() => buildUserSchema(mode), [mode]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      roleId: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: userToEdit?.name ?? '',
      email: userToEdit?.email ?? '',
      password: '',
      roleId: userToEdit?.roleId ?? assignableRoles[0]?.value ?? '',
      isActive: userToEdit?.isActive ?? true,
    });
  }, [open, userToEdit, assignableRoles, reset]);

  async function onSubmit(values: UserFormValues) {
    try {
      if (mode === 'edit' && userToEdit) {
        await updateMutation.mutateAsync({
          userId: userToEdit.id,
          input: {
            name: values.name,
            email: values.email,
            roleId: values.roleId,
            isActive: values.isActive,
            ...(values.password ? { password: values.password } : {}),
          },
        });
        showToast(`Updated user "${values.name}"`, 'success');
      } else {
        await createMutation.mutateAsync({
          name: values.name,
          email: values.email,
          password: values.password,
          roleId: values.roleId,
          isActive: values.isActive,
        });
        showToast(`Created user "${values.name}"`, 'success');
      }
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not save user',
        'error',
      );
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? `Edit user: ${userToEdit?.name}` : 'Add User'}
      description={
        mode === 'edit'
          ? 'Update user profile, role, or active status.'
          : 'Create a new user account and assign a role.'
      }
      disableClose={isSubmitting}
      size="md"
    >
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit(onSubmit, () => {
          requestAnimationFrame(() => scrollToFirstError(formRef.current));
        })}
        className="space-y-4"
      >
        <Input
          label="Full name"
          required
          maxLength={120}
          placeholder="Jane Doe"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email"
          type="email"
          required
          maxLength={255}
          placeholder="jane@example.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          required={mode === 'create'}
          autoComplete="new-password"
          maxLength={128}
          placeholder={
            mode === 'edit'
              ? 'Leave blank to keep current password'
              : 'At least 8 characters'
          }
          error={errors.password?.message}
          {...register('password')}
        />

        <Select
          label="Role"
          required
          options={assignableRoles}
          placeholder="Select a role"
          value={watch('roleId')}
          onChange={(val) =>
            setValue('roleId', val, { shouldValidate: true })
          }
          error={errors.roleId?.message}
        />

        <Checkbox
          label="Active account"
          description="Inactive users cannot sign in."
          {...register('isActive')}
        />

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {mode === 'edit' ? 'Save changes' : 'Create user'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
