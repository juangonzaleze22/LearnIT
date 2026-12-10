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
  targetLocale: z.enum(['en-US', 'en-GB']),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
