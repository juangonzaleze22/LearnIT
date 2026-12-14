import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import {
  changeEmailSchema,
  type ChangeEmailFormValues,
} from '@/features/auth/auth-schemas';
import { useAuth } from '@/features/auth/auth-provider';
import { FieldError } from '@/features/auth/field-error';

import { PasswordInput } from './password-input';

interface ChangeEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ChangeEmailDialog({
  open,
  onOpenChange,
  onSuccess,
}: ChangeEmailDialogProps) {
  const { user, changeEmail } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ChangeEmailFormValues>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: {
      currentPassword: '',
      email: '',
    },
  });

  function handleOpenChange(next: boolean) {
    if (next) {
      form.reset({ currentPassword: '', email: user?.email ?? '' });
      setServerError(null);
    } else {
      form.reset();
    }

    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);

    try {
      await changeEmail(values);
      handleOpenChange(false);
      onSuccess?.();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos cambiar tu correo.',
      );
    }
  });

  const { errors } = form.formState;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar correo</DialogTitle>
          <DialogDescription>
            Este correo se usa para iniciar sesión. Te pedimos tu contraseña para
            confirmar el cambio.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {serverError ? (
            <Alert variant="destructive">
              <AlertTitle>No pudimos cambiar el correo</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <div>
            <Label htmlFor="change-email-new">Nuevo correo</Label>
            <div className="relative mt-2">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="change-email-new"
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                className="pl-10"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? 'change-email-new-error' : undefined
                }
                {...form.register('email')}
              />
            </div>
            <FieldError id="change-email-new-error" message={errors.email?.message} />
          </div>

          <div>
            <Label htmlFor="change-email-password">Contraseña actual</Label>
            <PasswordInput
              id="change-email-password"
              autoComplete="current-password"
              className="mt-2"
              aria-invalid={Boolean(errors.currentPassword)}
              aria-describedby={
                errors.currentPassword ? 'change-email-password-error' : undefined
              }
              {...form.register('currentPassword')}
            />
            <FieldError
              id="change-email-password-error"
              message={errors.currentPassword?.message}
            />
          </div>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? <Spinner /> : null}
              Guardar correo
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
