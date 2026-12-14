import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { ApiError } from './auth-api';
import { AuthLayout } from './auth-layout';
import { useAuth } from './auth-provider';
import { loginSchema, type LoginFormValues } from './auth-schemas';
import { FieldError } from './field-error';
import { GoogleAuthButton } from './google-auth-button';
import { googleLoginError } from './google-login-error';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(
    () => googleLoginError(new URLSearchParams(location.search).get('googleError')),
  );
  const [googleErrorShown, setGoogleErrorShown] = useState(
    () => Boolean(new URLSearchParams(location.search).get('googleError')),
  );
  const [showPassword, setShowPassword] = useState(false);
  const routeState = location.state as { from?: string } | null;
  const from = routeState?.from ?? '/app';

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    setGoogleErrorShown(false);

    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'No pudimos iniciar tu sesión.',
      );
    }
  });

  return (
    <AuthLayout
      eyebrow="Bienvenido de nuevo"
      title="Tu inglés sigue aquí."
      description="Entra y retoma justo donde lo dejaste. Una conversación corta vale más que otra tarde de teoría."
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {serverError ? (
          <Alert variant="destructive">
            <AlertTitle>
              {googleErrorShown ? 'No pudimos entrar con Google' : 'No pudimos entrar'}
            </AlertTitle>
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        ) : null}

        <GoogleAuthButton returnTo={from} />

        <div>
          <Label htmlFor="login-email">Correo</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            enterKeyHint="next"
            placeholder="tu@correo.com"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={form.formState.errors.email ? 'login-email-error' : undefined}
            className="mt-2"
            {...form.register('email')}
          />
          <FieldError id="login-email-error" message={form.formState.errors.email?.message} />
        </div>

        <div>
          <Label htmlFor="login-password">Contraseña</Label>
          <div className="relative mt-2">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              enterKeyHint="go"
              placeholder="Tu contraseña"
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby={
                form.formState.errors.password ? 'login-password-error' : undefined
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
            id="login-password-error"
            message={form.formState.errors.password?.message}
          />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          Entrar a LearnIt
          {!form.formState.isSubmitting ? <ArrowRight aria-hidden="true" /> : null}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          ¿Todavía no tienes cuenta?{' '}
          <Link to="/register" className="font-bold text-primary underline-offset-4 hover:underline">
            Crear una
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
