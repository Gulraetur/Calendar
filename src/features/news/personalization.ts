import type { NewsItem } from './newsService';
import type { NewsFeedback, Profile } from '../../store/appStore';
import { calculateAge } from '../../lib/dates';
import { getZodiac } from '../../lib/zodiac';

export type ScoredNews = NewsItem & {
  score: number;
  reasons: string[];
};

/**
 * Эвристика для «профильных» причин: стихия знака → темы, которые чаще заходят.
 * Это вкусовая настройка, а не астрология — важно только то, что причина видна пользователю.
 */
const ZODIAC_ELEMENTS: Record<string, { element: string; interests: string[] }> = {
  Овен: { element: 'Огонь', interests: ['Спорт', 'Бизнес', 'Путешествия'] },
  Лев: { element: 'Огонь', interests: ['Спорт', 'Кино', 'Игры'] },
  Стрелец: { element: 'Огонь', interests: ['Путешествия', 'Спорт', 'Наука'] },
  Телец: { element: 'Земля', interests: ['Бизнес', 'Здоровье', 'Искусство'] },
  Дева: { element: 'Земля', interests: ['Здоровье', 'Наука', 'Бизнес'] },
  Козерог: { element: 'Земля', interests: ['Бизнес', 'Политика', 'Наука'] },
  Близнецы: { element: 'Воздух', interests: ['Технологии', 'Кино', 'Сериалы'] },
  Весы: { element: 'Воздух', interests: ['Искусство', 'Кино', 'Музыка'] },
  Водолей: { element: 'Воздух', interests: ['Технологии', 'Наука', 'Политика'] },
  Рак: { element: 'Вода', interests: ['Здоровье', 'Кино', 'Путешествия'] },
  Скорпион: { element: 'Вода', interests: ['Наука', 'Кино', 'Политика'] },
  Рыбы: { element: 'Вода', interests: ['Музыка', 'Искусство', 'Аниме'] },
};

function ageInterests(age: number): string[] {
  if (age < 25) return ['Технологии', 'Игры', 'Кино', 'Сериалы'];
  if (age < 45) return ['Бизнес', 'Технологии', 'Здоровье'];
  return ['Здоровье', 'Политика', 'Бизнес'];
}

/** Новость относится к выбранным темам? Пустой выбор — пропускаем всё. */
export function matchesInterests(item: NewsItem, interests: string[]): boolean {
  if (interests.length === 0) return true;
  return item.tags.some((tag) => interests.includes(tag));
}

/** Сколько новостей соответствует выбранным темам (до скрытия дизлайками). */
export function countByInterests(items: NewsItem[], interests: string[]): number {
  if (interests.length === 0) return items.length;
  return items.filter((n) => matchesInterests(n, interests)).length;
}

export function scoreNews(
  items: NewsItem[],
  profile: Profile,
  feedback: NewsFeedback,
): ScoredNews[] {
  const zodiac = profile.birthDate ? getZodiac(profile.birthDate) : null;
  const age = profile.birthDate ? calculateAge(profile.birthDate) : null;
  const element = zodiac ? ZODIAC_ELEMENTS[zodiac.name] : undefined;
  const ageBand = age !== null && age >= 0 ? ageInterests(age) : [];

  // Жёсткий фильтр: если темы выбраны, показываем только новости по ним.
  const visible = items.filter((item) => matchesInterests(item, profile.interests));

  return visible
    .map((item) => {
      const reasons: string[] = [];
      const tags = new Set(item.tags);
      let score = 0;

      const matchedTopics = item.tags.filter((t) => profile.interests.includes(t));
      if (matchedTopics.length > 0) {
        score += 3;
        reasons.push(`Темы: ${matchedTopics.join(', ')}`);
      }

      if (profile.adaptationEnabled) {
        const fb = feedback[item.id];
        if (fb === 'like') {
          score += 2;
          reasons.push('Вы отметили эту новость как интересную');
        }
      }

      if (element && element.interests.some((i) => tags.has(i))) {
        score += 1;
        reasons.push(`Близко вашему знаку: ${zodiac?.name}, стихия «${element.element}»`);
      }

      if (ageBand.some((i) => tags.has(i))) {
        score += 1;
        reasons.push('Подходит для вашего возраста');
      }

      const ageHours = (Date.now() - new Date(item.publishedAt).getTime()) / 3.6e6;
      if (ageHours < 6) {
        score += 1;
        reasons.push('Свежая новость');
      }

      if (reasons.length === 0) reasons.push('Общая лента');
      return { ...item, score, reasons };
    })
    // «Не интересно» скрывает новость (вернуть можно кнопкой «Сбросить»).
    .filter((n) => !(profile.adaptationEnabled && feedback[n.id] === 'dislike'))
    .sort((a, b) => b.score - a.score);
}

/** Сколько новостей скрыто дизлайками — для объяснения порядка в шапке. */
export function countHiddenByDislike(
  items: NewsItem[],
  profile: Profile,
  feedback: NewsFeedback,
): number {
  if (!profile.adaptationEnabled) return 0;
  return items.filter((n) => matchesInterests(n, profile.interests) && feedback[n.id] === 'dislike')
    .length;
}
