import { z } from 'zod';

export const ADMIN_SPECIALTY_ENUM = z.enum([
  'HYPERTROPHY',
  'STRENGTH',
  'FAT_LOSS',
  'HEALTH_AND_REHABILITATION',
  'GENERAL_CONDITIONING',
]);

export const createAdminUserSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre.')
    .max(60, 'El nombre es demasiado largo.'),
  last_name: z
    .string()
    .trim()
    .min(1, 'Ingresa el apellido.')
    .max(60, 'El apellido es demasiado largo.'),
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa un correo electrónico.')
    .email('Correo electrónico inválido.'),
  password: z
    .string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres.')
    .max(100, 'La contraseña es demasiado larga.'),
  role_code: z.enum(['CLI', 'TRN', 'ADM']),
  specialty: ADMIN_SPECIALTY_ENUM.optional(),
});

export type CreateAdminUserFormValues = z.infer<typeof createAdminUserSchema>;

export const editAdminUserSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre.')
    .max(60, 'El nombre es demasiado largo.'),
  last_name: z
    .string()
    .trim()
    .min(1, 'Ingresa el apellido.')
    .max(60, 'El apellido es demasiado largo.'),
  role_code: z.enum(['CLI', 'TRN', 'ADM']),
  profile_status: z.enum(['ACTIVE', 'INACTIVE']),
  new_password: z
    .string()
    .refine((val) => val.length === 0 || val.length >= 6, {
      message: 'La nueva contraseña debe tener al menos 6 caracteres.',
    }),
});

export type EditAdminUserFormValues = z.infer<typeof editAdminUserSchema>;

export const editAdminTrainerSchema = z.object({
  status: z.enum(['AVAILABLE', 'BUSY']),
  specialty: ADMIN_SPECIALTY_ENUM,
  experience_years: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        const n = Number(val);
        return Number.isFinite(n) && Number.isInteger(n) && n >= 0 && n <= 60;
      },
      { message: 'Ingresa un número entero entre 0 y 60.' },
    ),
  bio: z.string().trim().max(500, 'La biografía no puede superar 500 caracteres.'),
});

export type EditAdminTrainerFormValues = z.infer<typeof editAdminTrainerSchema>;

export const exerciseFormSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre.').max(120, 'El nombre es demasiado largo.'),
  muscle_group: z.enum([
    'CHEST',
    'BACK',
    'QUADRICEPS',
    'HAMSTRINGS',
    'SHOULDERS',
    'ARMS',
    'CORE',
  ]),
  primary_muscle: z.string().trim().max(80, 'Máximo 80 caracteres.'),
  equipment: z.string().trim().min(1, 'Indica el equipamiento.').max(60, 'Máximo 60 caracteres.'),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  video_url: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https?:\/\/\S+$/i.test(val), {
      message: 'Ingresa un enlace válido que empiece con http:// o https://',
    }),
  description: z.string().trim().max(1000, 'Máximo 1000 caracteres.'),
  instructions: z.string().trim().max(3000, 'Máximo 3000 caracteres.'),
});

export type ExerciseFormValues = z.infer<typeof exerciseFormSchema>;
