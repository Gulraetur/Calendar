import { useAppStore } from './store/appStore';
import { ProfileTile } from './features/profile/ProfileTile';
import { HabitsTile } from './features/habits/HabitsTile';
import { NewsTile } from './features/news/NewsTile';
import { EntertainmentTile } from './features/entertainment/EntertainmentTile';

export default function App() {
  const birthDate = useAppStore((s) => s.profile.birthDate);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 font-bold text-white">
              П
            </div>
            <div>
              <h1 className="text-lg font-semibold">Личный кабинет</h1>
              <p className="text-xs text-slate-500">
                Календарь · привычки · новости · развлечения
              </p>
            </div>
          </div>
          <span className="hidden text-xs text-slate-400 sm:block">
            {birthDate ? 'Профиль настроен' : 'Заполните профиль'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2"><ProfileTile /></div>
          <div className="lg:col-span-4"><HabitsTile /></div>
          <div className="md:col-span-2 lg:col-span-4"><NewsTile /></div>
          <div className="lg:col-span-2"><EntertainmentTile /></div>
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-slate-400">
        Гороскоп, установка дня, Таро и кубик — развлекательный контент, сгенерированный локально.
        Новости — реальные, из открытых источников.
      </footer>
    </div>
  );
}
