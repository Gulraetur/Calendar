import { isValid, parseISO } from 'date-fns';

export type ZodiacSign = { name: string; emoji: string };

const CAPRICORN: ZodiacSign = { name: 'Козерог', emoji: '♑' };

/** Начало знака в формате ММДД. */
const TABLE: Array<[number, ZodiacSign]> = [
  [120, { name: 'Водолей', emoji: '♒' }],
  [219, { name: 'Рыбы', emoji: '♓' }],
  [321, { name: 'Овен', emoji: '♈' }],
  [420, { name: 'Телец', emoji: '♉' }],
  [521, { name: 'Близнецы', emoji: '♊' }],
  [621, { name: 'Рак', emoji: '♋' }],
  [723, { name: 'Лев', emoji: '♌' }],
  [823, { name: 'Дева', emoji: '♍' }],
  [923, { name: 'Весы', emoji: '♎' }],
  [1023, { name: 'Скорпион', emoji: '♏' }],
  [1122, { name: 'Стрелец', emoji: '♐' }],
  [1222, CAPRICORN],
];

/**
 * Знак зодиака по дате рождения.
 * parseISO парсит дату как локальную полночь, поэтому результат не зависит
 * от часового пояса (new Date('1990-03-21') в UTC-зонах даёт 20 марта).
 */
export function getZodiac(birthDate: string): ZodiacSign | null {
  const d = parseISO(birthDate);
  if (!isValid(d)) return null;

  const key = (d.getMonth() + 1) * 100 + d.getDate();
  if (key >= 1222 || key <= 119) return CAPRICORN;

  let found = CAPRICORN;
  for (const [start, sign] of TABLE) {
    if (key >= start) found = sign;
  }
  return found;
}
