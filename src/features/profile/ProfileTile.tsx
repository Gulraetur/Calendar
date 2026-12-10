import { useState } from 'react';
import { useAppStore, INTERESTS } from '../../store/appStore';
import { calculateAge, formatAge, isValidBirthDate, todayISO } from '../../lib/dates';
import { getZodiac } from '../../lib/zodiac';
import { Button } from '../../components/ui/Button';

export function ProfileTile() {
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);

  const [editing, setEditing] = useState(false);
  const [draftDate, setDraftDate] = useState(profile.birthDate ?? '');
  const [error, setError] = useState<string | null>(null);

  const age = profile.birthDate ? calculateAge(profile.birthDate) : null;
  const zodiac = profile.birthDate ? getZodiac(profile.birthDate) : null;

  const saveDate = () => {
    const v = isValidBirthDate(draftDate);
    if (!v.ok) return setError(v.error ?? 'Ошибка');
    updateProfile({ birthDate: draftDate });
    setEditing(false);
    setError(null);
  };

  const toggleInterest = (interest: string) => {
    const has = profile.interests.includes(interest);
    updateProfile({
      interests: has
        ? profile.interests.filter((i) => i !== interest)
        : [...profile.interests, interest],
    });
  };

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold">Профиль</h2>
        <button
          className="text-xs text-indigo-600 hover:underline"
          onClick={() => setEditing((v) => !v)}
        >
          {editing ? 'Отмена' : 'Изменить'}
        </button>
      </header>

      {!profile.birthDate && !editing && (
        <div className="grid flex-1 place-items-center text-center">
          <div>
            <p className="mb-3 text-sm text-slate-500">
              Укажите дату рождения - рассчитаем возраст и знак зодиака.
            </p>
            <Button onClick={() => setEditing(true)}>Заполнить профиль</Button>
          </div>
        </div>
      )}

      {profile.birthDate && !editing && zodiac && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="text-3xl">{zodiac.emoji}</div>
            <div>
              <div className="text-2xl font-semibold">
                {age !== null ? formatAge(age) : 'Возраст не определён'}
              </div>
              <div className="text-sm text-slate-500">{zodiac.name}</div>
            </div>
          </div>
          <div className="text-xs text-slate-400">Дата рождения: {profile.birthDate}</div>
        </div>
      )}

      {editing && (
        <div className="space-y-3">
          <label className="block text-sm">
            <span className="text-slate-600">Дата рождения</span>
            <input
              type="date"
              value={draftDate}
              max={todayISO()}
              onChange={(e) => {
                setDraftDate(e.target.value);
                setError(null);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          {error && <div className="text-xs text-red-600">{error}</div>}
          <Button onClick={saveDate}>Сохранить</Button>
        </div>
      )}

      <div className="mt-5">
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          Интересы
        </div>
        <div className="flex flex-wrap gap-1.5">
          {INTERESTS.map((i) => {
            const active = profile.interests.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleInterest(i)}
                aria-pressed={active}
                className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {i}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
