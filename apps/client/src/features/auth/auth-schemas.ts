import { z } from 'zod';

const emailSchema = z
  .string()
  .trim()
  .email('Escribe un correo válido.')
  .transform((value) => value.toLowerCase());

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Escribe tu contraseña.').max(128),
});

export const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Tu nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre es demasiado largo.'),
    email: emailSchema,
    password: z
      .string()
      .min(10, 'Usa al menos 10 caracteres.')
      .max(128, 'La contraseña es demasiado larga.'),
    passwordConfirm: z.string(),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    message: 'Las contraseñas no coinciden.',
    path: ['passwordConfirm'],
  });

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Tu nombre debe tener al menos 2 caracteres.')
    .max(80, 'El nombre es demasiado largo.'),
  nativeLocale: z.enum(['es', 'es-ES']),
  targetLocale: z.enum(['en-US', 'en-GB']),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Escribe tu contraseña actual.').max(128),
    newPassword: z
      .string()
      .min(10, 'Usa al menos 10 caracteres.')
      .max(128, 'La contraseña es demasiado larga.'),
    newPasswordConfirm: z.string(),
  })
  .refine((values) => values.newPassword === values.newPasswordConfirm, {
    message: 'Las contraseñas no coinciden.',
    path: ['newPasswordConfirm'],
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    message: 'La nueva contraseña debe ser distinta de la actual.',
    path: ['newPassword'],
  });

export const changeEmailSchema = z.object({
  currentPassword: z.string().min(1, 'Escribe tu contraseña actual.').max(128),
  email: emailSchema,
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Escribe tu contraseña.').max(128),
  confirm: z.boolean().refine((value) => value, {
    message: 'Confirma que entiendes que es permanente.',
  }),
});

export const deleteGoogleAccountSchema = z.object({
  password: z.string().optional(),
  confirm: z.boolean().refine((value) => value, {
    message: 'Confirma que entiendes que es permanente.',
  }),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
export type ChangeEmailFormValues = z.infer<typeof changeEmailSchema>;
export type DeleteAccountFormValues = z.infer<typeof deleteAccountSchema>;
