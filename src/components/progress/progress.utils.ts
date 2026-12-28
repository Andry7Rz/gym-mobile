const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;

const MUSCLE_GROUP_ES: Record<string, string> = {
  CHEST: 'Pecho',
  BACK: 'Espalda',
  LEGS: 'Piernas',
  QUADS: 'Cuádriceps',
  QUADRICEPS: 'Cuádriceps',
  HAMSTRINGS: 'Isquiotibiales',
  GLUTES: 'Glúteos',
  CALVES: 'Gemelos',
  SHOULDERS: 'Hombros',
  ARMS: 'Brazos',
  BICEPS: 'Bíceps',
  TRICEPS: 'Tríceps',
  FOREARMS: 'Antebrazos',
  CORE: 'Abdomen',
  ABS: 'Abdomen',
  FULL_BODY: 'Cuerpo completo',
  CARDIO: 'Cardio',
  MOBILITY: 'Movilidad',
  TRAPS: 'Trapecios',
  LATS: 'Dorsales',
  LOWER_BACK: 'Espalda baja',
};

export function parseSafeDate(raw: string): Date | null {
  if (!raw) return null;
  const ymdMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    const localDate = new Date(year, month, day, 12, 0, 0);
    return Number.isNaN(localDate.getTime()) ? null : localDate;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatShortDate(raw: string): string {
  const date = parseSafeDate(raw);
  if (!date) return raw;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatWeekdayDate(raw: string): string {
  const date = parseSafeDate(raw);
  if (!date) return raw;
  return `${WEEKDAYS_SHORT[date.getDay()]}, ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatKg(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0 kg';
  const isWhole = Math.abs(value - Math.round(value)) < 0.01;
  if (isWhole) {
    return `${Math.round(value).toLocaleString('en-US')} kg`;
  }
  const fixed = Number(value.toFixed(1));
  return `${fixed.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  })} kg`;
}

export function formatWeightNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const isWhole = Math.abs(value - Math.round(value)) < 0.01;
  if (isWhole) {
    return Math.round(value).toLocaleString('en-US');
  }
  return Number(value.toFixed(1)).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
}

export function translateMuscleGroup(raw: string | null | undefined): string {
  if (!raw) return 'General';
  const key = raw.trim().toUpperCase().replace(/\s+/g, '_');
  if (MUSCLE_GROUP_ES[key]) return MUSCLE_GROUP_ES[key];
  const cleaned = raw.replace(/_/g, ' ').trim().toLowerCase();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function rpeHumanLabel(rpe: number): string {
  if (rpe <= 5) return 'Suave';
  if (rpe <= 7) return 'Moderado';
  if (rpe <= 8.5) return 'Exigente';
  return 'Máximo';
}

export function consistencyMessage(streakDays: number, weeklySessions: number): string {
  if (streakDays >= 7) return 'Racha excelente, sigue así';
  if (weeklySessions >= 3) return 'Buen ritmo esta semana';
  if (weeklySessions >= 1) return 'Ya sumaste entrenamientos esta semana';
  return 'Listo para retomar tu próximo entreno';
}
