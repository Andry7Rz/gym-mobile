import { z } from 'zod';

export const trainerCodeSchema = z.object({
  invite_code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^COACH-[A-Z0-9]{4,}$/, 'Usa el formato COACH-XXXX'),
});

export type TrainerCodeForm = z.infer<typeof trainerCodeSchema>;
