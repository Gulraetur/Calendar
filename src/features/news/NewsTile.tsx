import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useAppStore } from '../../store/appStore';
import { fetchNews, type NewsItem } from './newsService';
import { countByInterests, countHiddenByDislike, scoreNews } from './personalization';
import { Button } from '../../components/ui/Button';

const REQUEST_TIMEOUT_MS = 20_000;

// Стабильная ссылка: иначе useMemo ниже пересчитывается на каждом рендере.
const EMPTY_ITEMS: NewsItem[] = [];

type NewsResult = {
  key: string;
  status: 'ok' | 'error';
  items: NewsItem[];
  error?: string;
};

export function NewsTile() {
  const profile = useAppStore((s) => s.profile);
  const feedback = useAppStore((s) => s.newsFeedback);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setNewsFeedback = useAppStore((s) => s.setNewsFeedback);
  const resetAdaptation = useAppStore((s) => s.resetAdaptation);

  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<NewsResult | null>(null);

  const interestsKey = profile.interests.join('|');
  const requestKey = `${interestsKey}#${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const signal = AbortSignal.any([controller.signal, timeout]);
    const key = `${profile.interests.join('|')}#${reloadKey}`;
    let cancelled = false;

    fetchNews(profile.interests, signal)
      .then((items) => {
        if (!cancelled) setResult({ key, status: 'ok', items });
      })
      .catch((e: unknown) => {
        if (cancelled || controller.signal.aborted) return;
        setResult({
          key,
          status: 'error',
          items: [],
          error: e instanceof Error ? e.message : 'Не удалось получить новости',
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [profile.interests, reloadKey]);

  // Состояние запроса выводится из key, поэтому в эффекте не нужен setState.
  const loading = result === null || result.key !== requestKey;
  const error = !loading && result.status === 'error' ? result.error ?? 'Ошибка' : null;
  const items = result !== null && result.status === 'ok' ? result.items : EMPTY_ITEMS;

  const scored = useMemo(
    () => scoreNews(items, profile, feedback),
    [items, profile, feedback],
  );

  const topicCount = useMemo(
    () => countByInterests(items, profile.interests),
    [items, profile.interests],
  );

  const hiddenByDislike = useMemo(
    () => countHiddenByDislike(items, profile, feedback),
    [items, profile, feedback],
  );

  const likesCount = Object.values(feedback).filter((v) => v === 'like').length;
  const dislikesCount = Object.values(feedback).filter((v) => v === 'dislike').length;

  const hasTopics = profile.interests.length > 0;
  const noTopicMatches = !loading && !error && hasTopics && topicCount === 0;
  const allHidden = !loading && !error && hasTopics && topicCount > 0 && scored.length === 0;
  const feedEmpty = !loading && !error && items.length === 0;

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Новости</h2>
        <div className="flex items-center gap-2 text-xs">
          <label className="flex items-center gap-1 text-slate-600">
            <input
              type="checkbox"
              checked={profile.adaptationEnabled}
              onChange={(e) => updateProfile({ adaptationEnabled: e.target.checked })}
            />
            Адаптация
          </label>
          <button
            type="button"
            className="text-indigo-600 hover:underline"
            onClick={resetAdaptation}
          >
            Сбросить
          </button>
          <button
            type="button"
            className="text-indigo-600 hover:underline"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Обновить
          </button>
        </div>
      </header>

      <div className="mb-3 space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-500">
        <div>
          {hasTopics ? (
            <>
              Только по темам: {profile.interests.join(', ')} · найдено {topicCount}
            </>
          ) : (
            <>Темы не выбраны — показываем все источники</>
          )}
          {' · '}
          {likesCount} 👍 · {dislikesCount} 👎
          {!profile.adaptationEnabled && ' · адаптация выключена'}
        </div>
        <div>
          Порядок: 👍 +2 · свежесть +1 · знак зодиака +1 · возраст +1
          {profile.adaptationEnabled ? ' · 👎 скрывает новость' : ''}
          {hiddenByDislike > 0 ? ` · скрыто: ${hiddenByDislike}` : ''}
        </div>
      </div>

      {loading && <NewsSkeleton />}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <div className="font-medium">Источник новостей недоступен</div>
          <div className="mt-1 text-xs">{error}</div>
          <Button className="mt-2" onClick={() => setReloadKey((k) => k + 1)}>
            Повторить
          </Button>
        </div>
      )}

      {noTopicMatches && (
        <div className="py-6 text-center text-sm text-slate-500">
          По выбранным темам новостей нет. Уберите часть интересов или нажмите «Обновить».
        </div>
      )}

      {allHidden && (
        <div className="py-6 text-center text-sm text-slate-500">
          Все новости по выбранным темам скрыты вашей обратной связью. Нажмите «Сбросить»,
          чтобы вернуть их.
        </div>
      )}

      {feedEmpty && (
        <div className="py-6 text-center text-sm text-slate-500">
          Лента источников пуста. Нажмите «Обновить» позже.
        </div>
      )}

      {!loading && !error && scored.length > 0 && (
        <ul className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
          {scored.slice(0, 15).map((n) => (
            <li key={n.id} className="rounded-lg border border-slate-200 p-3">
              <a
                href={n.url}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-slate-900 hover:text-indigo-600"
              >
                {n.title}
              </a>
              <div className="mt-1 text-[11px] text-slate-500">
                {n.source} · {new Date(n.publishedAt).toLocaleString('ru-RU')}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {n.reasons.map((r, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] text-indigo-700"
                  >
                    {r}
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <FeedbackButton
                  active={feedback[n.id] === 'like'}
                  onClick={() =>
                    setNewsFeedback(n.id, feedback[n.id] === 'like' ? null : 'like')
                  }
                >
                  👍 Интересно
                </FeedbackButton>
                <FeedbackButton
                  active={feedback[n.id] === 'dislike'}
                  onClick={() =>
                    setNewsFeedback(n.id, feedback[n.id] === 'dislike' ? null : 'dislike')
                  }
                >
                  👎 Не интересно
                </FeedbackButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FeedbackButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
        active
          ? 'border-indigo-600 bg-indigo-600 text-white'
          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
      }`}
    >
      {children}
    </button>
  );
}

function NewsSkeleton() {
  return (
    <div className="animate-pulse space-y-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="rounded-lg border border-slate-200 p-3">
          <div className="h-4 w-3/4 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
