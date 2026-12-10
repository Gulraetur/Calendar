export type FeedKind = 'rss' | 'dtf';

export type Feed = {
  id: string;
  /** Подпись источника в карточке новости. */
  source: string;
  /** Путь на своём origin: реальный адрес подставляет прокси из vite.config.ts. */
  url: string;
  kind: FeedKind;
  /** Темы ленты. Пустой список — общая лента, нужная при любом выборе. */
  topics: string[];
  /** Тема, которая ставится всем элементам ленты: для узкотематических источников. */
  defaultTags?: string[];
};

export const FEEDS: Feed[] = [
  { id: 'lenta', source: 'Lenta.ru', url: '/api/feeds/lenta/news', kind: 'rss', topics: [] },
  { id: 'tass', source: 'ТАСС', url: '/api/feeds/tass/v2.xml', kind: 'rss', topics: [] },
  {
    id: 'dtf',
    source: 'DTF',
    url: '/api/dtf/timeline?count=30&sorting=hot',
    kind: 'dtf',
    topics: ['Кино', 'Технологии', 'Игры'],
  },
  {
    id: 'ixbt',
    source: 'iXBT',
    url: '/api/ixbt/news/rss.xml',
    kind: 'rss',
    topics: ['Технологии', 'Наука'],
  },
  { id: 'nplus1', source: 'N+1', url: '/api/feeds/nplus1', kind: 'rss', topics: ['Наука'] },
  {
    id: 'kommersant-politics',
    source: 'Коммерсантъ',
    url: '/api/feeds/kommersant/section-politics.xml',
    kind: 'rss',
    topics: ['Политика'],
  },
  {
    id: 'kommersant-business',
    source: 'Коммерсантъ',
    url: '/api/feeds/kommersant/section-business.xml',
    kind: 'rss',
    topics: ['Бизнес'],
  },
  {
    id: 'rbc',
    source: 'РБК',
    url: '/api/feeds/rbc/rbcnews/news/30/full.rss',
    kind: 'rss',
    topics: ['Бизнес', 'Политика'],
  },
  {
    id: 'intermedia',
    source: 'InterMedia',
    url: '/api/feeds/intermedia',
    kind: 'rss',
    topics: ['Музыка', 'Кино', 'Сериалы'],
  },
  {
    id: 'kulturomania',
    source: 'Культуромания',
    url: '/api/feeds/kulturomania',
    kind: 'rss',
    topics: ['Искусство'],
  },
  {
    id: 'tourdom',
    source: 'TourDom',
    url: '/api/feeds/tourdom',
    kind: 'rss',
    topics: ['Путешествия'],
  },
  { id: 'zdr', source: 'Здоровье', url: '/api/feeds/zdr', kind: 'rss', topics: ['Здоровье'] },
  {
    id: 'igromania',
    source: 'Игромания',
    url: '/api/feeds/igromania/news.xml',
    kind: 'rss',
    topics: ['Игры'],
    defaultTags: ['Игры'],
  },
  {
    id: 'stopgame',
    source: 'StopGame',
    url: '/api/feeds/stopgame/rss_news.xml',
    kind: 'rss',
    topics: ['Игры'],
    defaultTags: ['Игры'],
  },
  {
    id: 'ixbtgames',
    source: 'iXBT Games',
    url: '/api/feeds/ixbtgames/export/news.rss',
    kind: 'rss',
    topics: ['Игры', 'Аниме', 'Кино', 'Сериалы'],
  },
  {
    id: 'kgportal',
    source: 'KG-Portal',
    url: '/api/feeds/kgportal/news/',
    kind: 'rss',
    topics: ['Аниме', 'Кино', 'Сериалы'],
  },
  {
    // Единственная живая аниме-лента с регулярными обновлениями: сайт англоязычный.
    id: 'ann',
    source: 'Anime News Network',
    url: '/api/feeds/ann/all/rss.xml',
    kind: 'rss',
    topics: ['Аниме'],
    defaultTags: ['Аниме'],
  },
];

/** Базовые ленты: нужны при пустом выборе и как «подложка» под любые темы. */
const BASE_IDS = ['lenta', 'tass', 'dtf', 'ixbt'];

/**
 * Подбирает ленты под интересы. Базовые ленты берутся всегда, тематические —
 * только если их тема выбрана. При пустом выборе — только базовые.
 */
export function selectFeeds(interests: string[]): Feed[] {
  if (interests.length === 0) return FEEDS.filter((f) => BASE_IDS.includes(f.id));

  return FEEDS.filter(
    (f) =>
      f.topics.length === 0 ||
      BASE_IDS.includes(f.id) ||
      f.topics.some((t) => interests.includes(t)),
  );
}

