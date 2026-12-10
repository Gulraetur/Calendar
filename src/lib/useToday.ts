import { useEffect, useState } from 'react';
import { todayISO } from './dates';

/**
 * Текущая дата в формате yyyy-MM-dd.
 * Раз в минуту пересчитывается, чтобы открытая вкладка переживала смену суток.
 */
export function useTodayISO(): string {
  const [today, setToday] = useState(todayISO);

  useEffect(() => {
    const id = window.setInterval(() => {
      setToday((prev) => {
        const next = todayISO();
        return next === prev ? prev : next;
      });
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  return today;
}
