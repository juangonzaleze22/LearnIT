import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import {
  deleteAccountSchema,
  type DeleteAccountFormValues,
} from '@/features/auth/auth-schemas';
import { useAuth } from '@/features/auth/auth-provider';
import { FieldError } from '@/features/auth/field-error';

import { PasswordInput } from './password-input';

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteAccountDialog({
  open,
  onOpenChange,
}: DeleteAccountDialogProps) {
  const { deleteAccount } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<DeleteAccountFormValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: {
      password: '',
      confirm: false,
    },
  });

  function handleOpenChange(next: boolean) {
    if (!next) {
      form.reset();
      setServerError(null);
    }

    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);

    try {
      await deleteAccount(values.password);
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos eliminar tu cuenta.',
      );
    }
  });

  const { errors } = form.formState;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar cuenta</DialogTitle>
          <DialogDescription>
            Se borrarán tu progreso, tarjetas de repaso y estadísticas. Esta acción no
            se puede deshacer.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {serverError ? (
            <Alert variant="destructive">
              <AlertTitle>No pudimos eliminar la cuenta</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <div>
            <Label htmlFor="delete-account-password">Contraseña</Label>
            <PasswordInput
              id="delete-account-password"
              autoComplete="current-password"
              className="mt-2"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? 'delete-account-password-error' : undefined
              }
              {...form.register('password')}
            />
            <FieldError
              id="delete-account-password-error"
              message={errors.password?.message}
            />
          </div>

          <div>
            <label
              htmlFor="delete-account-confirm"
              className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm font-semibold text-destructive"
            >
              <input
                id="delete-account-confirm"
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 rounded border-input accent-destructive"
                aria-invalid={Boolean(errors.confirm)}
                aria-describedby={
                  errors.confirm ? 'delete-account-confirm-error' : undefined
                }
                {...form.register('confirm')}
              />
              Entiendo que esta acción es permanente.
            </label>
            <FieldError
              id="delete-account-confirm-error"
              message={errors.confirm?.message}
            />
          </div>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
            <Button
              type="submit"
              variant="destructive"
              className="w-full sm:w-auto"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? <Spinner /> : null}
              Eliminar mi cuenta
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="w-full sm:w-auto">
                Cancelar
              </Button>
            </DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
