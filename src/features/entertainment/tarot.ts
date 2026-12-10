export type TarotCard = {
  id: string;
  name: string;
  emoji: string;
  meaning: string;
};

export const TAROT_CARDS: TarotCard[] = [
  { id: 'fool', name: 'Шут', emoji: '🃏', meaning: 'Новые начинания, спонтанность, свобода.' },
  { id: 'magician', name: 'Маг', emoji: '🎩', meaning: 'Воля, мастерство, реализация идей.' },
  { id: 'high-priestess', name: 'Верховная Жрица', emoji: '🌙', meaning: 'Интуиция, тайна, внутреннее знание.' },
  { id: 'empress', name: 'Императрица', emoji: '👑', meaning: 'Изобилие, забота, творческая энергия.' },
  { id: 'emperor', name: 'Император', emoji: '🏛️', meaning: 'Стабильность, структура, авторитет.' },
  { id: 'hierophant', name: 'Иерофант', emoji: '📿', meaning: 'Традиции, обучение, духовный наставник.' },
  { id: 'lovers', name: 'Влюблённые', emoji: '💞', meaning: 'Выбор, союз, гармония.' },
  { id: 'chariot', name: 'Колесница', emoji: '🏇', meaning: 'Победа, воля, движение вперёд.' },
  { id: 'strength', name: 'Сила', emoji: '🦁', meaning: 'Мужество, терпение, внутренняя сила.' },
  { id: 'hermit', name: 'Отшельник', emoji: '🕯️', meaning: 'Уединение, поиск истины, мудрость.' },
  { id: 'wheel', name: 'Колесо Фортуны', emoji: '🎡', meaning: 'Перемены, цикличность, судьба.' },
  { id: 'justice', name: 'Справедливость', emoji: '⚖️', meaning: 'Баланс, истина, честность.' },
  { id: 'hanged', name: 'Повешенный', emoji: '🙃', meaning: 'Пауза, новый взгляд, отпускание.' },
  { id: 'death', name: 'Смерть', emoji: '🦋', meaning: 'Трансформация, завершение, обновление.' },
  { id: 'temperance', name: 'Умеренность', emoji: '🏺', meaning: 'Гармония, терпение, баланс.' },
  { id: 'devil', name: 'Дьявол', emoji: '😈', meaning: 'Зависимости, искушение, ограничения.' },
  { id: 'tower', name: 'Башня', emoji: '🗼', meaning: 'Внезапные перемены, разрушение старого.' },
  { id: 'star', name: 'Звезда', emoji: '⭐', meaning: 'Надежда, вдохновение, исцеление.' },
  { id: 'moon', name: 'Луна', emoji: '🌜', meaning: 'Иллюзии, страхи, подсознание.' },
  { id: 'sun', name: 'Солнце', emoji: '☀️', meaning: 'Радость, успех, ясность.' },
  { id: 'judgement', name: 'Суд', emoji: '📯', meaning: 'Пробуждение, оценка, зов.' },
  { id: 'world', name: 'Мир', emoji: '🌍', meaning: 'Завершение, целостность, достижение.' },
];

export function getCardById(id: string): TarotCard | undefined {
  return TAROT_CARDS.find((c) => c.id === id);
}

export function drawRandomCard(): TarotCard {
  return TAROT_CARDS[Math.floor(Math.random() * TAROT_CARDS.length)];
}
