import { differenceInYears, format, isValid, parseISO } from 'date-fns';

export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function calculateAge(birthDate: string, now: Date = new Date()): number | null {
  if (!birthDate) return null;
  const d = parseISO(birthDate);
  if (!isValid(d)) return null;
  return differenceInYears(now, d);
}

export function isValidBirthDate(s: string): { ok: boolean; error?: string } {
  if (!s) return { ok: false, error: 'Укажите дату рождения' };
  const d = parseISO(s);
  if (!isValid(d)) return { ok: false, error: 'Некорректная дата' };
  if (d.getTime() > Date.now()) return { ok: false, error: 'Дата не может быть в будущем' };
  if (d.getFullYear() < 1900) return { ok: false, error: 'Слишком давняя дата' };
  return { ok: true };
}

/** «1 год», «2 года», «5 лет», «11 лет», «22 года». */
export function formatAge(years: number): string {
  const abs = Math.abs(Math.trunc(years));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${years} лет`;
  if (mod10 === 1) return `${years} год`;
  if (mod10 >= 2 && mod10 <= 4) return `${years} года`;
  return `${years} лет`;
}
