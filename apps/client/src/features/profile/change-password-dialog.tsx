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
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/features/auth/auth-schemas';
import { useAuth } from '@/features/auth/auth-provider';
import { FieldError } from '@/features/auth/field-error';

import { PasswordInput } from './password-input';

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
  onSuccess,
}: ChangePasswordDialogProps) {
  const { changePassword } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      newPasswordConfirm: '',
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
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      handleOpenChange(false);
      onSuccess?.();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos cambiar tu contraseña.',
      );
    }
  });

  const { errors } = form.formState;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar contraseña</DialogTitle>
          <DialogDescription>
            Usa al menos 10 caracteres. Al guardar, cerraremos la sesión en los demás
            dispositivos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {serverError ? (
            <Alert variant="destructive">
              <AlertTitle>No pudimos cambiar la contraseña</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <div>
            <Label htmlFor="change-password-current">Contraseña actual</Label>
            <PasswordInput
              id="change-password-current"
              autoComplete="current-password"
              className="mt-2"
              aria-invalid={Boolean(errors.currentPassword)}
              aria-describedby={
                errors.currentPassword ? 'change-password-current-error' : undefined
              }
              {...form.register('currentPassword')}
            />
            <FieldError
              id="change-password-current-error"
              message={errors.currentPassword?.message}
            />
          </div>

          <div>
            <Label htmlFor="change-password-new">Nueva contraseña</Label>
            <PasswordInput
              id="change-password-new"
              autoComplete="new-password"
              className="mt-2"
              aria-invalid={Boolean(errors.newPassword)}
              aria-describedby={
                errors.newPassword ? 'change-password-new-error' : undefined
              }
              {...form.register('newPassword')}
            />
            <FieldError
              id="change-password-new-error"
              message={errors.newPassword?.message}
            />
          </div>

          <div>
            <Label htmlFor="change-password-confirm">Repite la nueva contraseña</Label>
            <PasswordInput
              id="change-password-confirm"
              autoComplete="new-password"
              className="mt-2"
              aria-invalid={Boolean(errors.newPasswordConfirm)}
              aria-describedby={
                errors.newPasswordConfirm
                  ? 'change-password-confirm-error'
                  : undefined
              }
              {...form.register('newPasswordConfirm')}
            />
            <FieldError
              id="change-password-confirm-error"
              message={errors.newPasswordConfirm?.message}
            />
          </div>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? <Spinner /> : null}
              Guardar contraseña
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
