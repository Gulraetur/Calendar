import { inferInterests } from './tags';
import { selectFeeds, type Feed } from './sources';

export type NewsItem = {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  tags: string[];
};

type DtfEntry = {
  id?: number;
  title?: string | null;
  url?: string | null;
  date?: number;
  isPublished?: boolean;
};

type DtfItem = {
  data?: DtfEntry;
  subsite?: { name?: string | null } | null;
};

export type RssItem = {
  guid: string;
  title: string;
  link: string;
  pubDate: string;
  categories: string[];
  /** Анонс без HTML — нужен, чтобы ловить тему, которой нет в заголовке. */
  summary: string;
};

function toIsoFromSeconds(seconds?: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '';
  return new Date(seconds * 1000).toISOString();
}

// DTF — это пользовательские посты, среди них много коротких реплик и «оцените меня».
// Отсекаем заголовки, которые не тянут на новость. К RSS-лентам фильтр не применяется.
const NOISE_PREFIX = /^(оцени|у меня|что думаете|помогите|подскажите|посоветуйте|как вам|вопрос|привет|сидел)/i;

export function isPublishableTitle(title: string): boolean {
  const text = title.trim();
  if (text.length < 30 || text.length > 220) return false;
  if (NOISE_PREFIX.test(text)) return false;

  const visible = text.replace(/[^\p{L}\p{N}]/gu, '');
  if (visible.length / text.length < 0.6) return false; // эмодзи и знаки вместо текста

  const words = text
    .split(/\s+/)
    .filter((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length >= 2);
  return words.length >= 5;
}

/** Ответ DTF (платформа Osnova) → элементы ленты. */
export function mapDtfPayload(payload: unknown): NewsItem[] {
  const root = payload as { result?: { items?: DtfItem[] } } | null;
  const raw = root?.result?.items ?? [];
  const out: NewsItem[] = [];

  for (const item of raw) {
    const entry = item?.data;
    if (!entry || !entry.title || entry.isPublished === false) continue;
    if (!isPublishableTitle(entry.title)) continue;

    const rawUrl = typeof entry.url === 'string' ? entry.url : '';
    if (!rawUrl) continue;
    const url = rawUrl.startsWith('http')
      ? rawUrl
      : `https://dtf.ru${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;

    const tags = inferInterests(entry.title);
    const subsite = item.subsite?.name?.trim();
    if (subsite && !tags.includes(subsite)) tags.push(subsite);

    out.push({
      id: `dtf-${entry.id ?? url}`,
      title: entry.title.trim(),
      source: 'DTF',
      url,
      publishedAt: toIsoFromSeconds(entry.date),
      tags,
    });
  }

  return out;
}

const ITEM_RE = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function stripCdata(s: string): string {
  const m = s.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return m ? m[1] : s;
}

function pickTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeEntities(stripCdata(m[1]).trim()) : '';
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Разбор RSS. Парсер намеренно простой: теги у всех лент одинаковые. */
export function parseRssItems(xml: string): RssItem[] {
  const items: RssItem[] = [];

  for (const match of xml.matchAll(ITEM_RE)) {
    const block = match[1];
    const title = pickTag(block, 'title');
    const link = pickTag(block, 'link');
    if (!title || !link) continue;

    const categories: string[] = [];
    for (const c of block.matchAll(/<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi)) {
      const value = decodeEntities(stripCdata(c[1]).trim());
      if (value) categories.push(value);
    }

    // Анонс: description + начало content:encoded. Тема часто упоминается
    // только в тексте, а не в заголовке («Создатели аниме „Гачиакута“…»).
    const rawSummary = `${pickTag(block, 'description')} ${pickTag(block, 'content:encoded')}`;
    const summary = stripHtml(rawSummary).slice(0, 400);

    items.push({
      guid: pickTag(block, 'guid') || link,
      title,
      link,
      pubDate: pickTag(block, 'pubDate'),
      categories,
      summary,
    });
  }

  return items;
}

export function parseRssNews(xml: string, source: string): NewsItem[] {
  return parseRssItems(xml).map((item) => {
    const time = Date.parse(item.pubDate);
    // Тема ищется в заголовке и анонсе: в заголовке её часто нет
    // («вышел трейлер второго сезона „Гачиакуты“» — «аниме» только в тексте).
    const text = `${item.title} ${item.summary}`.slice(0, 500);
    const tags = [...new Set([...inferInterests(text), ...item.categories])];
    return {
      id: `${source.toLowerCase().replace(/\s+/g, '-')}-${item.guid}`,
      title: item.title,
      source,
      url: item.link,
      publishedAt: Number.isNaN(time) ? '' : new Date(time).toISOString(),
      tags,
    };
  });
}

async function fetchText(url: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/xml, application/rss+xml, text/xml' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const MAX_PER_FEED = 50;
const MAX_TOTAL = 60;

async function loadFeed(feed: Feed, signal?: AbortSignal): Promise<NewsItem[]> {
  const items =
    feed.kind === 'dtf'
      ? mapDtfPayload(await fetchJson(feed.url, signal))
      : parseRssNews(await fetchText(feed.url, signal), feed.source);

  // У тематических лент (только аниме, только игры) тема известна заранее.
  const forced = feed.defaultTags ?? [];
  if (forced.length > 0) {
    for (const item of items) {
      for (const tag of forced) if (!item.tags.includes(tag)) item.tags.push(tag);
    }
  }

  return items.slice(0, MAX_PER_FEED);
}

/**
 * Собирает новости с лент, подобранных под интересы. Один упавший источник
 * не рушит остальные: ошибка — только если не удалось получить ничего.
 */
export async function fetchNews(interests: string[], signal?: AbortSignal): Promise<NewsItem[]> {
  const feeds = selectFeeds(interests);
  const settled = await Promise.allSettled(feeds.map((feed) => loadFeed(feed, signal)));

  const collected: NewsItem[] = [];
  for (const result of settled) {
    if (result.status === 'fulfilled') collected.push(...result.value);
  }

  if (collected.length === 0 && settled.every((r) => r.status === 'rejected')) {
    const first = settled[0] as PromiseRejectedResult;
    throw first.reason instanceof Error ? first.reason : new Error('Источники новостей недоступны');
  }

  const seen = new Set<string>();
  const merged = collected
    .filter((n) => {
      if (seen.has(n.url)) return false;
      seen.add(n.url);
      return true;
    })
    .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));

  // Срез делаем ПОСЛЕ отбора по темам. Иначе свежие новости из общих лент
  // вытесняют профильные, вышедшие несколько часов назад: при 280 новостях
  // за день статья из тематической ленты оказывалась на 170-м месте и терялась.
  const relevant =
    interests.length > 0
      ? merged.filter((n) => n.tags.some((tag) => interests.includes(tag)))
      : merged;

  return relevant.slice(0, MAX_TOTAL);
}
