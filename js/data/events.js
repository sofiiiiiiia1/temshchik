// ===== Случайные события (стартовый набор, расширяется до 30 в ч.II) =====
// Каждое событие: choices[]. Эффект: { money, rep, energy, luck, charisma, intellect, discipline }.
// chance: модификатор успеха (для торга и т.п.). minStage — с какого этапа возможно.
// rare: true — срабатывает по шансу удачи.

export const EVENTS = [
  {
    id: 'neighbor_fridge', icon: '🧊', title: 'Сосед уезжает', minStage: 1,
    text: 'Сосед по общаге срочно продаёт холодильник за полцены. Говорит, новый стоит 20 000, отдаёт за 8 000.',
    choices: [
      { label: 'Купить за 8 000', effect: { money: -8000, comfort: 1 }, toast: 'Холодильник твой! +комфорт', need: { money: 8000 } },
      { label: 'Поторговаться 🎲', haggle: { price: 8000, target: 5000 }, social: true },
      { label: 'Отказаться', effect: {}, toast: 'Ну и ладно' },
    ],
  },
  {
    id: 'found_wallet', icon: '👛', title: 'Находка', minStage: 1, rare: true,
    text: 'На остановке валяется кошелёк. Внутри 3 000 ₽ и ни одного документа.',
    choices: [
      { label: 'Сдать в полицию', effect: { rep: 5 }, toast: 'Честность оценят +5 репутации' },
      { label: 'Оставить себе', effect: { money: 3000, rep: -3 }, toast: '+3 000 ₽, но совесть...' },
    ],
  },
  {
    id: 'scam_call', icon: '📞', title: 'Звонок из «банка»', minStage: 1,
    text: '«Здравствуйте, это служба безопасности банка. С вашего счёта пытаются украсть деньги, срочно назовите код из СМС!»',
    choices: [
      { label: 'Бросить трубку', effect: { intellect: 1 }, toast: 'Красавчик. +1 интеллект' },
      { label: 'Назвать код', effect: { money: -2000 }, toast: 'Развели на 2 000 ₽...', need: { money: 2000 } },
    ],
  },
  {
    id: 'gym_invite', icon: '🏋️', title: 'Зовут в зал', minStage: 1,
    text: 'Руслан зовёт на тренировку. «Спорт = энергия, братан». Абонемент 2 500 ₽.',
    choices: [
      { label: 'Купить абонемент', effect: { money: -2500, discipline: 3, energyMax: 10 }, toast: '+3 дисциплина, +10 к макс. энергии', need: { money: 2500 } },
      { label: 'Не сейчас', effect: {}, toast: 'Потом как-нибудь' },
    ],
  },
  {
    id: 'broken_phone', icon: '📱', title: 'Разбил телефон', minStage: 1,
    text: 'Уронил телефон на асфальт. Экран в трещинах. Ремонт — 4 000 ₽.',
    choices: [
      { label: 'Починить', effect: { money: -4000 }, toast: 'Как новенький', need: { money: 4000 } },
      { label: 'Ходить так', effect: { rep: -2 }, toast: 'Стыдновато... −2 репутации' },
    ],
  },
  {
    id: 'side_gig', icon: '💸', title: 'Шабашка подвернулась', minStage: 1,
    text: 'Знакомый просит помочь разгрузить фуру за наличку. Быстро и без оформления.',
    choices: [
      { label: 'Согласиться', effect: { money: 1800, energy: -20 }, toast: '+1 800 ₽, но устал', need: { energy: 20 } },
      { label: 'Пропустить', effect: {}, toast: 'Отдохну лучше' },
    ],
  },
  {
    id: 'crypto_friend', icon: '📉', title: 'Друг зовёт в «крипту»', minStage: 2,
    text: 'Костя клянётся, что нашёл монету, которая «иксанёт». Нужно занести 20 000 ₽.',
    choices: [
      { label: 'Рискнуть 🎲', gamble: { stake: 20000, win: [0, 60000] }, need: { money: 20000 } },
      { label: 'Не вестись', effect: { intellect: 2 }, toast: 'Мудро. +2 интеллект' },
    ],
  },
  {
    id: 'charity', icon: '🤝', title: 'Сбор на районе', minStage: 2,
    text: 'Собирают помощь семье погорельцев. Можно скинуться.',
    choices: [
      { label: 'Помочь 5 000 ₽', effect: { money: -5000, rep: 8 }, toast: 'Спасибо тебе. +8 репутации', need: { money: 5000 } },
      { label: 'Пройти мимо', effect: { rep: -2 }, toast: 'Люди заметили... −2' },
    ],
  },
];
