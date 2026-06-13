// ===== Статические данные live-service (Часть III) =====

// Ежедневные награды (30-дневный цикл). Тип награды + значение.
export const DAILY_REWARDS = [
  { money: 1000 }, { tokens: 50 }, { booster: 'x2_1h' }, { money: 2000 }, { emote: 'base' },
  { tokens: 80 }, { chest: true, tokens: 120 }, { money: 3000 }, { energy: 35 }, { tokens: 100 },
  { money: 4000 }, { sticker: true }, { booster: 'timer' }, { chest: true, tokens: 150 }, { money: 6000 },
  { frame: 'frame_neon' }, { money: 8000 }, { tokens: 150 }, { booster: 'passive' }, { money: 12000 },
  { cosmetic: 'wear_hoodie' }, { tokens: 200 }, { money: 15000 }, { booster: 'x2_3h' }, { respect: 50 },
  { money: 20000 }, { cosmetic: 'phone_retro90' }, { tokens: 300 }, { respect: 100 }, { cosmetic: 'frame_gold', tokens: 500 },
];

// 20 коллекций (косметические наборы). members — id предметов из shop.json (+ виртуальные).
export const COLLECTIONS = [
  { id: 'winter_city', name: 'Зимний город', icon: '❄', members: ['wear_winter', 'phone_morozko', 'ava_santa'] },
  { id: 'valentines', name: 'Валентинки', icon: '💌', members: ['emote_heart', 'ava_pair'] },
  { id: 'dacha', name: 'Дачник', icon: '🌱', members: ['wear_vatnik', 'ava_dachnik'] },
  { id: 'bbq_set', name: 'Шашлычный набор', icon: '🍢', members: ['anim_tap_dance', 'emote_fire'] },
  { id: 'summer_district', name: 'Лето на районе', icon: '☀', members: ['wear_summer', 'phone_neon'] },
  { id: 'festival', name: 'Фестиваль', icon: '🎪', members: ['anim_money_rain', 'ava_blogger'] },
  { id: 'harvest', name: 'Урожай', icon: '🌾', members: ['frame_neon', 'emote_fire'] },
  { id: 'excellent_student', name: 'Отличник', icon: '📚', members: ['wear_backpack', 'ava_student'] },
  { id: 'business_style', name: 'Деловой стиль', icon: '💼', members: ['wear_suit', 'wear_tux', 'phone_glossy'] },
  { id: 'spooky', name: 'Чертовщина', icon: '🎃', members: ['wear_costume_ghost', 'ava_pumpkin', 'anim_phone_scroll'] },
  { id: 'black_friday', name: 'Чёрная пятница', icon: '🔖', members: ['frame_gold'] },
  { id: 'ny_marathon', name: 'Новогодний марафон', icon: '🎄', members: ['ava_santa', 'wear_gold_chain'] },
  { id: 'dream_cars', name: 'Авто мечты', icon: '🚗', members: ['car1', 'car2', 'car3'] },
  { id: 'magnate_wardrobe', name: 'Гардероб магната', icon: '🤵', members: ['wear_suit', 'wear_tux', 'wear_fur', 'wear_gold_chain'] },
  { id: 'phone_themes', name: 'Темы телефона', icon: '📱', members: ['phone_latte', 'phone_dark', 'phone_neon', 'phone_retro90', 'phone_gold'] },
  { id: 'animations', name: 'Анимации движа', icon: '🎬', members: ['anim_money_rain', 'anim_tap_dance', 'anim_flex', 'anim_lezginka'] },
  { id: 'districts', name: 'Восемь районов', icon: '🏙️', members: ['old_center', 'cheryomushki', 'privoz', 'zavodskaya', 'marina', 'studgorodok', 'dachny', 'city'] },
  { id: 'npc_hall', name: 'Зал славы NPC', icon: '🏆', members: [] }, // 40 NPC — особый учёт
  { id: 'titles', name: 'Титулы города', icon: '🎖️', members: [] }, // по достижениям
  { id: 'pets', name: 'Питомцы', icon: '🐾', members: ['pet_cat', 'pet_dog'] },
];

// имена ботов для симуляции команды
export const BOT_NAMES = ['Серый', 'Тоха', 'Васян', 'Лена', 'Профессор', 'Рыжий', 'Катя', 'Боцман',
  'Лысый', 'Маркетолог', 'Дядя Гена', 'Юрец', 'Снежана', 'Кэп', 'Леший', 'Майор', 'Аня', 'Краб'];

// названия ботов-команд для лидерборда
export const BOT_TEAMS = ['Решалы', 'Движ Inc', 'Барыги 2.0', 'Кооператив «Заря»', 'Темщики Юга',
  'Бригада Огонь', 'Семейный подряд', 'Гаражники'];

// текущий сезон для демо (можно менять)
export const ACTIVE_SEASON = 's_bigstart';
