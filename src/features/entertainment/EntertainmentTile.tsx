import { useEffect, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useAppStore } from '../../store/appStore';
import { getZodiac } from '../../lib/zodiac';
import { getHoroscope } from './horoscope';
import { drawRandomCard, getCardById } from './tarot';
import { DICE_FACES, rollD6 } from './dice';
import { Button } from '../../components/ui/Button';

const ROLL_DELAY_MS = 500;

export function EntertainmentTile() {
  const profile = useAppStore((s) => s.profile);
  const selectedDate = useAppStore((s) => s.selectedDate);
  const entertainment = useAppStore((s) => s.entertainment);
  const drawTarot = useAppStore((s) => s.drawTarot);
  const resetTarot = useAppStore((s) => s.resetTarot);
  const rollDice = useAppStore((s) => s.rollDice);

  const zodiac = profile.birthDate ? getZodiac(profile.birthDate) : null;
  const horoscope = zodiac ? getHoroscope(zodiac.name, selectedDate) : null;

  const tarotDraw = entertainment.tarotByDate[selectedDate];
  const tarotCard = tarotDraw ? getCardById(tarotDraw.cardId) : null;
  const dice = entertainment.diceByDate[selectedDate];

  const [rolling, setRolling] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Таймер не должен «доживать» до размонтирования.
  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
    },
    [],
  );

  const handleRollDice = () => {
    if (timerRef.current !== null) return;
    const date = selectedDate; // бросок фиксируется на день, выбранный в момент клика
    setRolling(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      rollDice(date, rollD6());
      setRolling(false);
    }, ROLL_DELAY_MS);
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Развлечения</h2>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-amber-700">
          развлекательный контент
        </span>
      </header>

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase text-slate-500">
          Гороскоп · {format(parseISO(selectedDate), 'd MMMM', { locale: ru })}
        </h3>
        {!zodiac && (
          <div className="text-sm text-slate-500">Укажите дату рождения в профиле.</div>
        )}
        {horoscope && zodiac && (
          <div className="rounded-lg border border-indigo-100 bg-gradient-to-br from-indigo-50 to-fuchsia-50 p-3">
            <div className="text-sm font-semibold text-indigo-900">
              {zodiac.emoji} {zodiac.name}
            </div>
            <p className="mt-1 text-sm text-slate-700">{horoscope.prediction}</p>
            <div className="mt-2 rounded-md bg-white/70 px-2 py-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wide text-indigo-600">
                Установка дня
              </div>
              <div className="text-sm text-slate-800">{horoscope.affirmation}</div>
            </div>
            <div className="mt-2 text-[11px] text-slate-500">
              Сфера: {horoscope.sphere} · число дня: {horoscope.number} · цвет:{' '}
              {horoscope.color}
            </div>
            <div className="mt-1 text-[10px] text-slate-400">
              Текст генерируется локально по знаку и дате — это развлечение, а не прогноз.
            </div>
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase text-slate-500">Карта Таро дня</h3>
        {!tarotCard && (
          <Button
            onClick={() => {
              const card = drawRandomCard();
              drawTarot(selectedDate, card.id);
            }}
          >
            Вытянуть карту
          </Button>
        )}
        {tarotCard && (
          <div className="rounded-lg border border-violet-200 bg-violet-50 p-3">
            <div className="text-2xl">{tarotCard.emoji}</div>
            <div className="font-semibold text-violet-900">{tarotCard.name}</div>
            <div className="mt-1 text-sm text-slate-700">{tarotCard.meaning}</div>
            <button
              type="button"
              className="mt-2 text-[11px] text-violet-700 hover:underline"
              onClick={() => resetTarot(selectedDate)}
            >
              Сбросить карту дня
            </button>
            <div className="mt-2 text-[10px] text-slate-500">
              Одна карта на выбранный день: вытягивается по кнопке и сохраняется. «Сбросить» —
              чтобы вытянуть заново.
            </div>
          </div>
        )}
        {!tarotCard && (
          <div className="mt-2 text-[10px] text-slate-500">
            Карта появляется только после нажатия кнопки и остаётся на этот день.
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase text-slate-500">Кубик</h3>
        <div className="flex items-center gap-3">
          <div
            className={`text-5xl ${rolling ? 'animate-bounce' : ''}`}
            aria-live="polite"
          >
            {dice ? DICE_FACES[dice.value - 1] : '🎲'}
          </div>
          <div className="flex-1">
            <Button onClick={handleRollDice} disabled={rolling}>
              {rolling ? 'Бросаем...' : dice ? 'Бросить снова' : 'Бросить кубик'}
            </Button>
            {dice && (
              <div className="mt-1 text-xs text-slate-500">
                Последний бросок: {dice.value} · сохраняется за выбранным днём
              </div>
            )}
            {!dice && (
              <div className="mt-1 text-[10px] text-slate-500">
                Без нажатия кнопки результат не появляется.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
