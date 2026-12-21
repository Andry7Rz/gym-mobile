import { z } from 'zod';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    year >= 1900 &&
    year <= new Date().getFullYear()
  );
}

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'El correo es obligatorio').email('Ingresa un correo válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  first_name: z.string().trim().min(2, 'Ingresa tu nombre'),
  last_name: z.string().trim().min(2, 'Ingresa tu apellido'),
  email: z.string().trim().min(1, 'El correo es obligatorio').email('Ingresa un correo válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  birth_date: z
    .string()
    .trim()
    .refine(isValidIsoDate, 'Usa el formato AAAA-MM-DD (ej. 1998-05-20)'),
  role_code: z.enum(['CLI', 'TRN']),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const registerAccountSchema = z.object({
  first_name: z.string().trim().min(2, 'Ingresa tu nombre (mínimo 2 caracteres)'),
  last_name: z.string().trim().min(2, 'Ingresa tu apellido (mínimo 2 caracteres)'),
  email: z.string().trim().min(1, 'El correo es obligatorio').email('Ingresa un correo válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export type RegisterAccountFormValues = z.infer<typeof registerAccountSchema>;

export const registerBasicsSchema = z.object({
  birth_date: z
    .string()
    .trim()
    .refine(isValidIsoDate, 'Usa el formato AAAA-MM-DD (ej. 1998-05-20)'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
});

export type RegisterBasicsFormValues = z.infer<typeof registerBasicsSchema>;

export const clientBodySchema = z.object({
  height: z
    .string()
    .trim()
    .min(1, 'La estatura es obligatoria')
    .refine((val) => {
      const n = Number(val.replace(',', '.'));
      return Number.isFinite(n) && n >= 80 && n <= 260;
    }, 'Ingresa una estatura válida en cm (80–260)'),
  initial_body_fat_percentage: z
    .string()
    .trim()
    .optional()
    .refine((val) => {
      if (!val) return true;
      const n = Number(val.replace(',', '.'));
      return Number.isFinite(n) && n >= 3 && n <= 70;
    }, 'Ingresa un porcentaje válido (3–70%)'),
  medical_condition: z.string().trim().max(500, 'Máximo 500 caracteres').optional(),
});

export type ClientBodyFormValues = z.infer<typeof clientBodySchema>;

export const trainerBioSchema = z.object({
  years_experience: z
    .string()
    .trim()
    .min(1, 'Los años de experiencia son obligatorios')
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 0 && n <= 60;
    }, 'Ingresa un número entero válido (0–60)'),
  phone: z.string().trim().max(30, 'Teléfono demasiado largo').optional(),
  biography: z.string().trim().max(600, 'Máximo 600 caracteres').optional(),
});

export type TrainerBioFormValues = z.infer<typeof trainerBioSchema>;

export const recoverPasswordSchema = z.object({
  email: z.string().trim().min(1, 'El correo es obligatorio').email('Ingresa un correo válido'),
});

export type RecoverPasswordFormValues = z.infer<typeof recoverPasswordSchema>;

export const clientProfileSchema = z.object({
  height: z
    .string()
    .trim()
    .min(1, 'La estatura es obligatoria')
    .refine((val) => {
      const n = Number(val.replace(',', '.'));
      return Number.isFinite(n) && n >= 80 && n <= 260;
    }, 'Ingresa una estatura válida en cm (80–260)'),
  initial_body_fat_percentage: z
    .string()
    .trim()
    .optional()
    .refine((val) => {
      if (!val) return true;
      const n = Number(val.replace(',', '.'));
      return Number.isFinite(n) && n >= 3 && n <= 70;
    }, 'Ingresa un porcentaje válido (3–70%)'),
  primary_goal: z.enum(['HYPERTROPHY', 'STRENGTH', 'FAT_LOSS', 'HEALTH']),
  experience_level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  medical_condition: z.string().trim().max(500, 'Máximo 500 caracteres').optional(),
});

export type ClientProfileFormValues = z.infer<typeof clientProfileSchema>;

export const trainerProfileSchema = z.object({
  specialty: z.enum([
    'HYPERTROPHY',
    'STRENGTH',
    'FAT_LOSS',
    'HEALTH_AND_REHABILITATION',
    'GENERAL_CONDITIONING',
  ]),
  years_experience: z
    .string()
    .trim()
    .min(1, 'Los años de experiencia son obligatorios')
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 0 && n <= 60;
    }, 'Ingresa un número entero válido (0–60)'),
  phone: z.string().trim().max(30, 'Teléfono demasiado largo').optional(),
  biography: z.string().trim().max(600, 'Máximo 600 caracteres').optional(),
});

export type TrainerProfileFormValues = z.infer<typeof trainerProfileSchema>;
