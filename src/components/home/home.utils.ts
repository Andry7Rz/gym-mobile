import type { Routine, RoutineDay } from '../../api/routine.api';
import { parseSafeDate, formatShortDate } from '../progress/progress.utils';
import { dayName } from '../workouts/routine.utils';
import type { WeightUnit } from '../../store/settings.store';

export const KG_TO_LB = 2.20462;

const SHORT_WEEKDAYS_UPPER = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'] as const;
const SHORT_MONTHS_UPPER = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
] as const;

export const STRIP_DAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

export interface WeekStripDayInfo {
  /** 1 = Lunes ... 7 = Domingo */
  dow: number;
  letter: (typeof STRIP_DAY_LETTERS)[number];
  dayOfMonth: number;
  date: Date;
  dateKey: string;
}

/** Formatea fecha corta editorial en mayúsculas, ej. "SÁB, 2 ENE". */
export function formatShortEditorialDate(date: Date): string {
  const wd = SHORT_WEEKDAYS_UPPER[date.getDay()] ?? '';
  const month = SHORT_MONTHS_UPPER[date.getMonth()] ?? '';
  return `${wd}, ${date.getDate()} ${month}`;
}

/** Clave local YYYY-MM-DD para cruzar sesiones sin problemas de zona horaria. */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Devuelve los 7 días (Lunes 1 .. Domingo 7) de la semana calendario actual. */
export function getCurrentWeekDays(reference: Date = new Date()): WeekStripDayInfo[] {
  const jsDay = reference.getDay(); // 0 = Dom, 1 = Lun ... 6 = Sáb
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate() + diffToMonday,
  );

  return STRIP_DAY_LETTERS.map((letter, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    return {
      dow: idx + 1,
      letter,
      dayOfMonth: d.getDate(),
      date: d,
      dateKey: toLocalDateKey(d),
    };
  });
}

/** Convierte y formatea un peso o volumen en kg a kg o lb según la preferencia del usuario. */
export function formatVolumeByUnit(
  volumeKg: number,
  unit: WeightUnit,
  compact = false,
): string {
  const safeKg = Number.isFinite(volumeKg) && volumeKg > 0 ? volumeKg : 0;
  const value = unit === 'lb' ? safeKg * KG_TO_LB : safeKg;

  if (compact && value >= 10000) {
    return `${(value / 1000).toFixed(1)}k ${unit}`;
  }

  return `${Math.round(value).toLocaleString('es-ES')} ${unit}`;
}

/** Etiqueta relativa para fechas de sesiones pasadas ("Hoy", "Ayer", "Hace 3 días"). */
export function formatRelativeSessionDate(isoDate: string): string {
  const parsed = parseSafeDate(isoDate);
  if (!parsed) return formatShortDate(isoDate);

  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dateMs = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  ).getTime();
  const diffDays = Math.round((todayMs - dateMs) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 30) return `Hace ${diffDays} días`;
  return formatShortDate(isoDate);
}

/** Etiqueta corta superior según el día seleccionado respecto a hoy (ej. HOY, MAÑANA, JUEVES). */
export function getRelativeDayBadgeLabel(selectedDow: number, todayDow: number): string {
  if (selectedDow === todayDow) return 'HOY';
  const tomorrowDow = (todayDow % 7) + 1;
  if (selectedDow === tomorrowDow) return 'MAÑANA';
  return dayName(selectedDow).toUpperCase();
}

export interface NextScheduledDay {
  dow: number;
  day: RoutineDay;
  offset: number;
  label: string;
}

/** Encuentra el próximo día programado en la rutina a partir de un día de la semana dado. */
export function findNextTrainingDay(
  routine: Routine,
  fromDow: number,
): NextScheduledDay | null {
  if (!routine.days.length) return null;
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidateDow = ((fromDow - 1 + offset) % 7) + 1;
    const match = routine.days.find((d) => d.day_of_week === candidateDow);
    if (match) {
      const prefix = offset === 1 ? 'Mañana' : dayName(match.day_of_week);
      return {
        dow: candidateDow,
        day: match,
        offset,
        label: `${prefix} · ${match.name}`,
      };
    }
  }
  return null;
}
