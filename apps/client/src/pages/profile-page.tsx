import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, LogOut, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { useAuth } from '@/features/auth/auth-provider';
import { profileSchema, type ProfileFormValues } from '@/features/auth/auth-schemas';
import { FieldError } from '@/features/auth/field-error';

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: user?.displayName ?? '',
      targetLocale: user?.targetLocale === 'en-GB' ? 'en-GB' : 'en-US',
    },
  });

  if (!user) {
    return null;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    setSaved(false);

    try {
      await updateProfile(values);
      form.reset(values);
      setSaved(true);
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'No pudimos guardar tus cambios.',
      );
    }
  });

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <div>
        <Link
          to="/app"
          className="inline-flex items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a tu espacio
        </Link>
        <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
          Cuenta y preferencias
        </p>
        <h1 className="mt-2 font-display text-4xl leading-none font-semibold tracking-[-0.04em] sm:text-5xl">
          Tu perfil.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Ajusta cómo te llamamos y qué inglés quieres practicar.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Datos personales
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            {serverError ? (
              <Alert variant="destructive">
                <AlertTitle>No pudimos guardar</AlertTitle>
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            ) : null}

            {saved ? (
              <Alert variant="success">
                <AlertTitle className="flex items-center gap-2">
                  <Check className="size-4" aria-hidden="true" />
                  Perfil actualizado
                </AlertTitle>
                <AlertDescription>Tus cambios ya están guardados.</AlertDescription>
              </Alert>
            ) : null}

            <div>
              <Label htmlFor="profile-name">Nombre</Label>
              <Input
                id="profile-name"
                autoComplete="name"
                enterKeyHint="done"
                aria-invalid={Boolean(form.formState.errors.displayName)}
                aria-describedby={
                  form.formState.errors.displayName ? 'profile-name-error' : undefined
                }
                className="mt-2"
                {...form.register('displayName')}
              />
              <FieldError
                id="profile-name-error"
                message={form.formState.errors.displayName?.message}
              />
            </div>

            <div>
              <Label htmlFor="profile-email">Correo</Label>
              <div className="relative mt-2">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  readOnly
                  disabled
                  className="pl-10"
                />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                El correo de acceso no se puede cambiar todavía.
              </p>
            </div>

            <div>
              <Label htmlFor="profile-accent">Acento de inglés</Label>
              <NativeSelect
                id="profile-accent"
                className="mt-2"
                {...form.register('targetLocale')}
              >
                <option value="en-US">Inglés estadounidense (en-US)</option>
                <option value="en-GB">Inglés británico (en-GB)</option>
              </NativeSelect>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Se usará para voces, ejemplos y evaluación de pronunciación.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? <Spinner /> : <Check aria-hidden="true" />}
                Guardar cambios
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => {
                  form.reset({
                    displayName: user.displayName,
                    targetLocale: user.targetLocale === 'en-GB' ? 'en-GB' : 'en-US',
                  });
                  setServerError(null);
                  setSaved(false);
                }}
              >
                Descartar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-primary/12 bg-card/70">
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold">Sesión protegida</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Access token temporal y refresh guardado de forma segura. Cerrar sesión revoca
                este dispositivo.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full shrink-0 border-destructive/20 text-destructive hover:bg-destructive/5 hover:text-destructive sm:w-auto"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
          >
            {loggingOut ? <Spinner /> : <LogOut aria-hidden="true" />}
            Cerrar sesión
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
