import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  scrollToFirstError,
  useToast,
} from '../../components/common';
import type { ExpenseType } from '../../types/expense';
import { expenseTypeSchema, type ExpenseTypeFormValues } from './schema';
import { useCreateExpenseType, useDeleteExpenseType } from './useExpenses';

export interface ExpenseTypesModalProps {
  open: boolean;
  onClose: () => void;
  expenseTypes: ExpenseType[];
}

export function ExpenseTypesModal({
  open,
  onClose,
  expenseTypes,
}: ExpenseTypesModalProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const { showToast } = useToast();
  const createTypeMutation = useCreateExpenseType();
  const deleteTypeMutation = useDeleteExpenseType();
  const [typeToDelete, setTypeToDelete] = useState<ExpenseType | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseTypeFormValues>({
    resolver: zodResolver(expenseTypeSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: { name: '' },
  });

  const isCreating = isSubmitting || createTypeMutation.isPending;

  async function onSubmit(values: ExpenseTypeFormValues) {
    try {
      await createTypeMutation.mutateAsync({ name: values.name.trim() });
      reset({ name: '' });
      showToast('Expense type added', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not add expense type',
        'error',
      );
    }
  }

  async function handleConfirmDelete() {
    if (!typeToDelete) return;
    try {
      await deleteTypeMutation.mutateAsync(typeToDelete.id);
      showToast(`Removed "${typeToDelete.name}"`, 'success');
      setTypeToDelete(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not remove expense type',
        'error',
      );
    }
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        disableClose={isCreating || deleteTypeMutation.isPending}
        title="Custom Expense Types"
        description="Add or remove custom expense categories. Removing a type preserves existing expense records."
        size="md"
      >
        <div className="space-y-5">
          <form
            ref={formRef}
            onSubmit={handleSubmit(onSubmit, () =>
              scrollToFirstError(formRef.current),
            )}
            noValidate
            className="flex items-start gap-2"
          >
            <div className="flex-1">
              <Input
                placeholder="New type name (e.g. Food, Travel, Bills)"
                aria-label="New expense type name"
                error={errors.name?.message}
                disabled={isCreating}
                {...register('name')}
              />
            </div>
            <Button
              type="submit"
              loading={isCreating}
              leftIcon={<Plus size={16} />}
            >
              Add
            </Button>
          </form>

          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {expenseTypes.length === 0 ? (
              <EmptyState
                title="No custom expense types"
                description="Add your first expense type above to categorize expenses."
              />
            ) : (
              expenseTypes.map((type) => (
                <div
                  key={type.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface-card px-3.5 py-2.5"
                >
                  <span className="text-sm font-medium text-text">
                    {type.name}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setTypeToDelete(type)}
                    aria-label={`Remove ${type.name}`}
                    className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end border-t border-border pt-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(typeToDelete)}
        title="Remove expense type"
        message={
          typeToDelete
            ? `Remove "${typeToDelete.name}"? Existing expenses with this type will keep their label.`
            : ''
        }
        confirmLabel="Remove"
        isLoading={deleteTypeMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTypeToDelete(null)}
      />
    </>
  );
}
