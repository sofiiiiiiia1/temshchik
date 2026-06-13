// ===== ТЕМЩИК — конфигурация и баланс (из GDD ч.I) =====

export const CONFIG = {
  saveKey: 'temshchik_save_v1',

  start: {
    money: 500,
    reputation: 0,
    energy: 100,
  },

  // Очки на распределение при создании персонажа
  charCreation: {
    pointsToSpend: 10,
    baseStat: 5,      // стартовое значение каждой характеристики
    minStat: 1,
    maxStat: 15,
  },

  // Энергия
  energy: {
    base: 100,
    // расход действия 5–25 (зависит от типа действия)
  },

  // Формулы характеристик (из GDD)
  formulas: {
    // Харизма: 1 харизма = +0.5% к успеху социальных проверок
    charismaSuccessPerPoint: 0.005,
    // Интеллект: каждые 10 ед. = +3% к прибыли интеллектуальных проектов
    intellectProfitPer10: 0.03,
    // Удача: база 1%, каждые 10 удачи +0.5%
    luckRareBase: 0.01,
    luckRarePer10: 0.005,
    // Дисциплина: каждые 10 ед. = −2% расход энергии
    disciplineEnergySavePer10: 0.02,
  },

  reputation: { min: -100, max: 100 },

  // Курсы обучения (из GDD)
  courses: [
    { id: 'finance',   name: 'Финансовая грамотность', price: 15000, icon: '📊', stat: 'intellect',  bonus: 10, desc: '+10 к интеллекту. Открывает понимание денег.' },
    { id: 'speech',    name: 'Ораторское мастерство',  price: 20000, icon: '🎤', stat: 'charisma',   bonus: 15, desc: '+15 к харизме. Люди начинают слушать.' },
    { id: 'time',      name: 'Тайм-менеджмент',        price: 30000, icon: '⏱️', stat: 'discipline', bonus: 20, desc: '+20 к дисциплине. Меньше тратишь энергии.' },
    // доп. курсы для разблокировки работ
    { id: 'electric',  name: 'Курсы электрика',        price: 12000, icon: '🔌', stat: 'intellect',  bonus: 3,  desc: 'Допуск к работе электриком.', unlocks: 'electric' },
    { id: 'plumbing',  name: 'Курсы сантехника',       price: 12000, icon: '🔧', stat: 'discipline', bonus: 3,  desc: 'Допуск к работе сантехником.', unlocks: 'plumber' },
  ],

  // Имущество, которое можно купить (открывает работы/темы)
  gear: [
    { id: 'pc',        name: 'Игровой ПК',     price: 60000,  icon: '🖥️', desc: 'Открывает: копирайтер, монтажёр, стример.' },
    { id: 'camera',    name: 'Камера',         price: 45000,  icon: '📷', desc: 'Открывает: фотограф, блогер.' },
    { id: 'bike',      name: 'Велосипед',      price: 12000,  icon: '🚲', desc: 'Открывает: доставщик еды.' },
    { id: 'car',       name: 'Подержанное авто', price: 250000, icon: '🚗', desc: 'Открывает: таксист. Символ статуса.' },
    { id: 'energetic', name: 'Энергетик',      price: 120,    icon: '🥤', consumable: true, restore: 35, desc: '+35 энергии. Расходник.' },
    { id: 'pass',      name: 'Проездной',      price: 1500,   icon: '🎫', consumable: false, desc: 'Скидка на дорогу, −1 энергии за действие (на месяц).' },
  ],

  // Этапы прогрессии (из GDD). reqMoney — всего заработано; reqRep — текущая репутация.
  stages: [
    { id: 1, name: 'Новичок',         minMoney: 0,        income: '0–5 000 ₽/день',     reqMoney: 0,        reqRep: -100, reqNpc: 0,  perk: '+20% опыта' },
    { id: 2, name: 'Подработчик',     minMoney: 50000,    income: '5–20 тыс./день',     reqMoney: 50000,    reqRep: 0,    reqNpc: 5,  perk: 'Аренда студии, техника, микробизнесы' },
    { id: 3, name: 'Предприниматель', minMoney: 300000,   income: '20–100 тыс./день',   reqMoney: 300000,   reqRep: 30,   reqNpc: 8,  perk: 'Сотрудники, инвестиции, команды' },
    { id: 4, name: 'Бизнесмен',       minMoney: 2000000,  income: '100–500 тыс./день',  reqMoney: 2000000,  reqRep: 50,   reqNpc: 12, perk: 'Районы, сезонные события, элита' },
    { id: 5, name: 'Магнат',          minMoney: 15000000, income: '500 тыс.–2 млн/день', reqMoney: 15000000, reqRep: 70,   reqNpc: 18, perk: 'Франшизы, управление активами' },
    { id: 6, name: 'Легенда города',  minMoney: 60000000, income: '2 млн+/день',        reqMoney: 60000000, reqRep: 100,  reqNpc: 25, perk: 'Титул, памятник, эксклюзив' },
  ],
};

// Описание характеристик для UI
export const STAT_INFO = {
  charisma:   { name: 'Харизма',    icon: '😎', desc: 'Скидки, дружба, переговоры' },
  intellect:  { name: 'Интеллект',  icon: '🧠', desc: 'Скорость обучения, доход проектов' },
  luck:       { name: 'Удача',      icon: '🍀', desc: 'Редкие события, находки' },
  discipline: { name: 'Дисциплина', icon: '🎯', desc: 'Цели и экономия энергии' },
};
