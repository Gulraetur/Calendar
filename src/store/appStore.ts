import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { todayISO } from '../lib/dates';
import { uid } from '../lib/uid';

export type Profile = {
  birthDate: string | null;
  interests: string[];
  adaptationEnabled: boolean;
};

export type Habit = {
  id: string;
  title: string;
  color: string;
  createdAt: string;
  completedDates: string[];
};

export type NewsFeedback = Record<string, 'like' | 'dislike'>;

export type TarotDraw = { cardId: string; drawnAt: string };
export type DiceRoll = { value: number; rolledAt: string };

export type Entertainment = {
  tarotByDate: Record<string, TarotDraw>;
  diceByDate: Record<string, DiceRoll>;
};

export const INTERESTS = [
  'Технологии', 'Наука', 'Спорт', 'Кино', 'Музыка',
  'Бизнес', 'Здоровье', 'Путешествия', 'Искусство', 'Политика',
  'Игры', 'Аниме', 'Сериалы',
];

type State = {
  selectedDate: string;
  profile: Profile;
  habits: Habit[];
  newsFeedback: NewsFeedback;
  entertainment: Entertainment;

  setSelectedDate: (d: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  addHabit: (title: string, color: string) => void;
  removeHabit: (id: string) => void;
  toggleHabit: (id: string, date: string) => void;
  setNewsFeedback: (newsId: string, v: 'like' | 'dislike' | null) => void;
  resetAdaptation: () => void;
  drawTarot: (date: string, cardId: string) => void;
  resetTarot: (date: string) => void;
  rollDice: (date: string, value: number) => void;
};

export const useAppStore = create<State>()(
  persist(
    (set) => ({
      selectedDate: todayISO(),
      profile: { birthDate: null, interests: [], adaptationEnabled: true },
      habits: [],
      newsFeedback: {},
      entertainment: { tarotByDate: {}, diceByDate: {} },

      setSelectedDate: (d) => set({ selectedDate: d }),
      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),

      addHabit: (title, color) =>
        set((s) => ({
          habits: [
            ...s.habits,
            {
              id: uid(),
              title,
              color,
              createdAt: new Date().toISOString(),
              completedDates: [],
            },
          ],
        })),
      removeHabit: (id) =>
        set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
      toggleHabit: (id, date) =>
        set((s) => ({
          habits: s.habits.map((h) => {
            if (h.id !== id) return h;
            const has = h.completedDates.includes(date);
            return {
              ...h,
              completedDates: has
                ? h.completedDates.filter((d) => d !== date)
                : [...h.completedDates, date],
            };
          }),
        })),

      setNewsFeedback: (id, v) =>
        set((s) => {
          const next = { ...s.newsFeedback };
          if (v === null) delete next[id];
          else next[id] = v;
          return { newsFeedback: next };
        }),
      resetAdaptation: () => set({ newsFeedback: {} }),

      drawTarot: (date, cardId) =>
        set((s) => ({
          entertainment: {
            ...s.entertainment,
            tarotByDate: {
              ...s.entertainment.tarotByDate,
              [date]: { cardId, drawnAt: new Date().toISOString() },
            },
          },
        })),
      resetTarot: (date) =>
        set((s) => {
          const next = { ...s.entertainment.tarotByDate };
          delete next[date];
          return { entertainment: { ...s.entertainment, tarotByDate: next } };
        }),
      rollDice: (date, value) =>
        set((s) => ({
          entertainment: {
            ...s.entertainment,
            diceByDate: {
              ...s.entertainment.diceByDate,
              [date]: { value, rolledAt: new Date().toISOString() },
            },
          },
        })),
    }),
    {
      // v2: сменился источник новостей, старые id (Hacker News) больше не совпадают.
      name: 'personal-calendar-news-v2',
      // Выбранный день не переносим между сессиями: при открытии всегда «сегодня»,
      // иначе вчерашняя дата уводит отметки привычек в прошлое.
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<State>;
        return { ...current, ...stored, selectedDate: todayISO() };
      },
    },
  ),
);
