import { z } from 'zod';

const optionalMetricSchema = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        const n = Number(val.replace(',', '.'));
        return Number.isFinite(n) && n >= min && n <= max;
      },
      { message: `${label} debe estar entre ${min} y ${max}.` },
    );

export const editProfileSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, 'Ingresa tu nombre.')
    .max(60, 'El nombre es demasiado largo.'),
  last_name: z
    .string()
    .trim()
    .min(1, 'Ingresa tu apellido.')
    .max(60, 'El apellido es demasiado largo.'),
  weight_kg: optionalMetricSchema(25, 350, 'El peso'),
  height_cm: optionalMetricSchema(100, 250, 'La estatura'),
  goal: z.enum(['HYPERTROPHY', 'STRENGTH', 'FAT_LOSS', 'HEALTH']).optional(),
  fitness_level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
});

export type EditProfileFormValues = z.infer<typeof editProfileSchema>;

export const editTrainerProfileSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, 'Ingresa tu nombre.')
    .max(60, 'El nombre es demasiado largo.'),
  last_name: z
    .string()
    .trim()
    .min(1, 'Ingresa tu apellido.')
    .max(60, 'El apellido es demasiado largo.'),
  specialty: z.string().trim().min(1, 'Selecciona una especialidad.'),
  experience_years: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        const n = Number(val.replace(',', '.'));
        return Number.isFinite(n) && Number.isInteger(n) && n >= 0 && n <= 60;
      },
      { message: 'Los años de experiencia deben ser un número entre 0 y 60.' },
    ),
  phone: z.string().trim().max(30, 'El teléfono es demasiado largo.'),
  bio: z.string().trim().max(500, 'La biografía no puede superar los 500 caracteres.'),
  status: z.enum(['AVAILABLE', 'BUSY', 'UNAVAILABLE']).optional(),
});

export type EditTrainerProfileFormValues = z.infer<typeof editTrainerProfileSchema>;
