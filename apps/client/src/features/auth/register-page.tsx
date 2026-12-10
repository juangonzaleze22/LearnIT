import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { ApiError } from './auth-api';
import { AuthLayout } from './auth-layout';
import { useAuth } from './auth-provider';
import { registerSchema, type RegisterFormValues } from './auth-schemas';
import { FieldError } from './field-error';

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      passwordConfirm: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);

    try {
      await registerAccount({
        displayName: values.displayName,
        email: values.email,
        password: values.password,
      });
      navigate('/app', { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'No pudimos crear tu cuenta.',
      );
    }
  });

  return (
    <AuthLayout
      eyebrow="Tu punto de partida"
      title="Crea tu espacio para hablar."
      description="Sin promesas de fluidez en siete días. Solo una ruta clara, práctica real y feedback que puedas usar."
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {serverError ? (
          <Alert variant="destructive">
            <AlertTitle>No pudimos crear la cuenta</AlertTitle>
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        ) : null}

        <div>
          <Label htmlFor="register-name">¿Cómo te llamas?</Label>
          <Input
            id="register-name"
            autoComplete="name"
            enterKeyHint="next"
            placeholder="Alex"
            aria-invalid={Boolean(form.formState.errors.displayName)}
            aria-describedby={
              form.formState.errors.displayName ? 'register-name-error' : undefined
            }
            className="mt-2"
            {...form.register('displayName')}
          />
          <FieldError
            id="register-name-error"
            message={form.formState.errors.displayName?.message}
          />
        </div>

        <div>
          <Label htmlFor="register-email">Correo</Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            enterKeyHint="next"
            placeholder="tu@correo.com"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={
              form.formState.errors.email ? 'register-email-error' : undefined
            }
            className="mt-2"
            {...form.register('email')}
          />
          <FieldError
            id="register-email-error"
            message={form.formState.errors.email?.message}
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="register-password">Contraseña</Label>
            <span className="text-[0.68rem] font-semibold text-muted-foreground">
              10 caracteres mínimo
            </span>
          </div>
          <div className="relative mt-2">
            <Input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              enterKeyHint="next"
              placeholder="Crea una contraseña"
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby={
                form.formState.errors.password ? 'register-password-error' : undefined
              }
              className="pr-12"
              {...form.register('password')}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <FieldError
            id="register-password-error"
            message={form.formState.errors.password?.message}
          />
        </div>

        <div>
          <Label htmlFor="register-password-confirm">Repite la contraseña</Label>
          <Input
            id="register-password-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            enterKeyHint="go"
            placeholder="Otra vez"
            aria-invalid={Boolean(form.formState.errors.passwordConfirm)}
            aria-describedby={
              form.formState.errors.passwordConfirm
                ? 'register-password-confirm-error'
                : undefined
            }
            className="mt-2"
            {...form.register('passwordConfirm')}
          />
          <FieldError
            id="register-password-confirm-error"
            message={form.formState.errors.passwordConfirm?.message}
          />
        </div>

        <Button
          type="submit"
          size="lg"
          className="mt-1 w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? <Spinner /> : null}
          Crear mi cuenta
          {!form.formState.isSubmitting ? <ArrowRight aria-hidden="true" /> : null}
        </Button>

        <div className="flex items-start gap-2 rounded-xl bg-muted/65 px-3.5 py-3 text-[0.7rem] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Tu contraseña se protege con hashing criptográfico. El audio de las prácticas no se
          almacenará.
        </div>

        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-bold text-primary underline-offset-4 hover:underline">
            Entrar
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
