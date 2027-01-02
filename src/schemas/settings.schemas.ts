import { z } from 'zod';

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Ingresa tu contraseña actual'),
    new_password: z
      .string()
      .min(6, 'La nueva contraseña debe tener al menos 6 caracteres'),
    confirm_password: z.string().min(1, 'Confirma tu nueva contraseña'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Las contraseñas no coinciden',
    path: ['confirm_password'],
  })
  .refine((data) => data.current_password !== data.new_password, {
    message: 'La nueva contraseña debe ser diferente a la actual',
    path: ['new_password'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Ingresa tu contraseña para confirmar'),
});

export type DeleteAccountFormValues = z.infer<typeof deleteAccountSchema>;

export const createSupportReportSchema = z.object({
  category: z.enum(['BUG', 'ACCOUNT', 'ROUTINE', 'COACH', 'SUGGESTION', 'OTHER']),
  subject: z
    .string()
    .trim()
    .min(3, 'Escribe un asunto de al menos 3 caracteres')
    .max(120, 'Máximo 120 caracteres'),
  description: z
    .string()
    .trim()
    .min(10, 'Describe el problema con al menos 10 caracteres')
    .max(1500, 'Máximo 1500 caracteres'),
});

export type CreateSupportReportFormValues = z.infer<typeof createSupportReportSchema>;
