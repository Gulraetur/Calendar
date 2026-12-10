import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useAppStore } from '../../store/appStore';
import type { Habit } from '../../store/appStore';
import { toISODate } from '../../lib/dates';
import { useTodayISO } from '../../lib/useToday';
import { Button } from '../../components/ui/Button';

const HABIT_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

function calcStreak(dates: string[], endDate: string): number {
  const set = new Set(dates);
  let streak = 0;
  let cur = parseISO(endDate);
  while (set.has(toISODate(cur))) {
    streak++;
    cur = subDays(cur, 1);
  }
  return streak;
}

/** История отметок привычки: сгруппирована по месяцам, свежие месяцы сверху. */
function HabitHistory({ habit }: { habit: Habit }) {
  const groups = useMemo(() => {
    const byMonth = new Map<string, string[]>();
    const unique = [...new Set(habit.completedDates)].sort();
    for (const d of unique) {
      const key = format(parseISO(d), 'LLLL yyyy', { locale: ru });
      const list = byMonth.get(key);
      if (list) list.push(d);
      else byMonth.set(key, [d]);
    }
    return [...byMonth.entries()].reverse();
  }, [habit.completedDates]);

  if (groups.length === 0) {
    return (
      <div className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-400">
        Отметок пока нет — история появится после первого выполнения.
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-2">
      {groups.map(([month, days]) => (
        <div key={month}>
          <div className="text-[10px] uppercase tracking-wide text-slate-400">{month}</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {[...days].reverse().map((d) => (
              <span
                key={d}
                title={d}
                className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200"
              >
                {format(parseISO(d), 'd MMM', { locale: ru })}
              </span>
            ))}
          </div>
        </div>
      ))}
      <div className="text-[10px] text-slate-400">
        Всего отметок: {habit.completedDates.length} · первый день:{' '}
        {format(parseISO([...habit.completedDates].sort()[0]), 'd MMM yyyy', { locale: ru })}
      </div>
    </div>
  );
}

export function HabitsTile() {
  const habits = useAppStore((s) => s.habits);
  const selectedDate = useAppStore((s) => s.selectedDate);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);
  const addHabit = useAppStore((s) => s.addHabit);
  const removeHabit = useAppStore((s) => s.removeHabit);
  const toggleHabit = useAppStore((s) => s.toggleHabit);

  const [title, setTitle] = useState('');
  const [openHistory, setOpenHistory] = useState<string | null>(null);
  const today = useTodayISO();

  // Полоса дней пересчитывается при смене суток, а не замирает на монтировании.
  const days = useMemo(() => {
    const base = parseISO(today);
    return Array.from({ length: 14 }, (_, i) => toISODate(subDays(base, 13 - i)));
  }, [today]);

  // Если вкладка пережила полночь, «сегодня» само сдвигается на новый день.
  const prevToday = useRef(today);
  useEffect(() => {
    if (today !== prevToday.current && selectedDate === prevToday.current) {
      setSelectedDate(today);
    }
    prevToday.current = today;
  }, [today, selectedDate, setSelectedDate]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const color = HABIT_COLORS[habits.length % HABIT_COLORS.length];
    addHabit(title.trim(), color);
    setTitle('');
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-semibold">Календарь и привычки</h2>
        <span className="text-xs text-slate-500">
          {format(parseISO(selectedDate), 'd MMMM, EEEE', { locale: ru })}
        </span>
      </header>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
        {days.map((d) => {
          const isSelected = d === selectedDate;
          const isToday = d === today;
          const dt = parseISO(d);
          return (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={`w-11 flex-shrink-0 rounded-lg border p-1.5 text-center transition-colors ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : isToday
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <div className="text-[10px] uppercase opacity-70">
                {format(dt, 'EEEEEE', { locale: ru })}
              </div>
              <div className="text-sm font-semibold">{format(dt, 'd')}</div>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleAdd} className="mt-3 flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Новая привычка..."
          aria-label="Название привычки"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <Button type="submit" disabled={!title.trim()}>
          Добавить
        </Button>
      </form>

      <div className="mt-4 space-y-2">
        {habits.length === 0 && (
          <div className="py-6 text-center text-sm text-slate-500">
            Пока нет привычек. Добавьте первую и отмечайте её каждый день.
          </div>
        )}
        {habits.map((h) => {
          const done = h.completedDates.includes(selectedDate);
          const streak = calcStreak(h.completedDates, selectedDate);
          const isHistoryOpen = openHistory === h.id;
          return (
            <div key={h.id} className="rounded-lg border border-slate-200 p-2.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleHabit(h.id, selectedDate)}
                  className={`grid h-7 w-7 place-items-center rounded-full border-2 transition-colors ${
                    done
                      ? 'border-transparent text-white'
                      : 'border-slate-300 text-transparent hover:border-slate-400'
                  }`}
                  style={done ? { backgroundColor: h.color } : undefined}
                  aria-label={done ? 'Снять отметку' : 'Отметить'}
                  aria-pressed={done}
                >
                  ✓
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{h.title}</div>
                  <div className="text-[11px] text-slate-500">
                    {done ? 'Выполнено' : 'Не выполнено'} · серия {streak} дн. · всего{' '}
                    {h.completedDates.length}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenHistory(isHistoryOpen ? null : h.id)}
                    aria-expanded={isHistoryOpen}
                    className="mt-1 text-[11px] text-slate-400 hover:text-indigo-600"
                  >
                    {isHistoryOpen
                      ? 'Скрыть историю'
                      : `История · ${h.completedDates.length}`}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeHabit(h.id)}
                  className="px-2 text-xs text-slate-400 hover:text-red-600"
                  aria-label="Удалить привычку"
                >
                  ✕
                </button>
              </div>
              {isHistoryOpen && <HabitHistory habit={h} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
