import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
import { ChangeEmailDialog } from '@/features/profile/change-email-dialog';
import { ChangePasswordDialog } from '@/features/profile/change-password-dialog';
import { DeleteAccountDialog } from '@/features/profile/delete-account-dialog';
import { ThemeToggle } from '@/features/theme/theme-toggle';

function localeDefaults(user: {
  nativeLocale: string;
  targetLocale: string;
}): Pick<ProfileFormValues, 'nativeLocale' | 'targetLocale'> {
  return {
    nativeLocale: user.nativeLocale === 'es-ES' ? 'es-ES' : 'es',
    targetLocale: user.targetLocale === 'en-GB' ? 'en-GB' : 'en-US',
  };
}

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [emailSaved, setEmailSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: user?.displayName ?? '',
      ...localeDefaults({
        nativeLocale: user?.nativeLocale ?? 'es',
        targetLocale: user?.targetLocale ?? 'en-US',
      }),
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

  const memberSince = new Intl.DateTimeFormat('es', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(user.createdAt));

  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <div>
        <MobileBackButton to="/app" label="Volver a tu espacio" />
        <Link
          to="/app"
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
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
          Ajusta tus datos, tu seguridad y cómo se ve LearnIt.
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
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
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
                {user.hasPassword ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => {
                      setEmailSaved(false);
                      setEmailDialogOpen(true);
                    }}
                  >
                    Cambiar correo
                  </Button>
                ) : null}
              </div>
              {!user.hasPassword ? (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Tu correo se gestiona desde tu cuenta de Google.
                </p>
              ) : null}
              {emailSaved ? (
                <Alert variant="success" className="mt-3">
                  <AlertTitle>Correo actualizado</AlertTitle>
                  <AlertDescription>
                    Usa tu nuevo correo la próxima vez que inicies sesión.
                  </AlertDescription>
                </Alert>
              ) : null}
            </div>

            <div>
              <Label htmlFor="profile-native">Idioma nativo</Label>
              <NativeSelect
                id="profile-native"
                className="mt-2"
                {...form.register('nativeLocale')}
              >
                <option value="es">Español</option>
                <option value="es-ES">Español (España)</option>
              </NativeSelect>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Idioma en el que prefieres recibir ayuda y explicaciones.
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
                    ...localeDefaults(user),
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

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Seguridad
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {passwordSaved ? (
            <Alert variant="success">
              <AlertTitle className="flex items-center gap-2">
                <Check className="size-4" aria-hidden="true" />
                Contraseña actualizada
              </AlertTitle>
              <AlertDescription>
                Cerramos la sesión en los demás dispositivos.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                <KeyRound className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold">Contraseña</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {user.hasPassword
                    ? 'Cámbiala cuando quieras. Pediremos tu contraseña actual.'
                    : 'Tu cuenta inicia sesión con Google y no tiene contraseña local.'}
                </p>
              </div>
            </div>
            {user.hasPassword ? (
              <Button
                type="button"
                variant="outline"
                className="w-full shrink-0 sm:w-auto"
                onClick={() => {
                  setPasswordSaved(false);
                  setPasswordDialogOpen(true);
                }}
              >
                Cambiar contraseña
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Apariencia
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold">Tema</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Elige claro, oscuro o sigue la preferencia de tu dispositivo.
                </p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Tu cuenta
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/70 bg-muted/40 px-4 py-3">
            <p className="text-[0.68rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Nivel estimado
            </p>
            <div className="mt-2">
              {user.estimatedCefr ? (
                <Badge variant="secondary">Nivel {user.estimatedCefr}</Badge>
              ) : (
                <Badge variant="outline">Aún sin evaluar</Badge>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/40 px-4 py-3">
            <p className="text-[0.68rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Miembro desde
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm font-bold capitalize">
              <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
              {memberSince}
            </p>
          </div>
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
                Access token temporal y refresh guardado de forma segura. Cerrar sesión
                revoca este dispositivo.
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

      <Card className="border-destructive/20 bg-destructive/5">
        <CardHeader>
          <CardTitle className="font-display text-2xl font-semibold tracking-[-0.025em] text-destructive">
            Zona peligrosa
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <Trash2 className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold">Eliminar cuenta</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Borra tu perfil, progreso y estadísticas de forma permanente.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="destructive"
              className="w-full shrink-0 sm:w-auto"
              onClick={() => setDeleteDialogOpen(true)}
            >
              Eliminar cuenta
            </Button>
          </div>
        </CardContent>
      </Card>

      <ChangeEmailDialog
        open={emailDialogOpen}
        onOpenChange={setEmailDialogOpen}
        onSuccess={() => setEmailSaved(true)}
      />
      <ChangePasswordDialog
        open={passwordDialogOpen}
        onOpenChange={setPasswordDialogOpen}
        onSuccess={() => setPasswordSaved(true)}
      />
      <DeleteAccountDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} />
    </div>
  );
}
