// ===== Игровое состояние + сохранение/загрузка =====
import { CONFIG } from './config.js';

export let state = null;

export function newGame(profile) {
  state = {
    // персонаж
    name: profile.name || 'Темщик',
    gender: profile.gender || 'm',
    avatar: profile.avatar || '🧑',

    // ресурсы
    money: CONFIG.start.money,
    totalEarned: 0,
    reputation: CONFIG.start.reputation,
    respect: 0,           // валюта «уважение» (Часть II)
    energy: CONFIG.start.energy,
    energyMax: CONFIG.energy.base,

    // характеристики
    stats: {
      charisma:   profile.stats.charisma,
      intellect:  profile.stats.intellect,
      luck:       profile.stats.luck,
      discipline: profile.stats.discipline,
    },

    // прогресс
    day: 1,
    stage: 1,
    comfort: 0,
    mess: 4,              // беспорядок в комнате (0–5): грязные вещи на полу

    // владение
    courses: [],          // id пройденных курсов
    gear: [],             // id купленных вещей
    hasPass: false,

    // связи
    metNpcs: [],          // id встреченных ключевых NPC
    contacts: [],         // id случайных контактов
    npcChatsDone: [],     // id NPC, с кем диалог отыгран
    relationships: {},    // {npcId: {affinity, trust, level, deals}} — система дружбы ч.II
    mentors: [],          // id NPC-наставников

    // темы
    activeThemes: [],     // [{id, startedDay}] запущенные авто-темы
    doneThemes: [],       // разовые завершённые

    // бизнесы (Часть II)
    businesses: [],       // [{id, startedDay}] купленные бизнесы

    // события
    seenEvents: [],

    // цели первого дня
    goals: {
      earn3000: false,
      metDimon: false,
      raisedStat: false,
      did5actions: false,
      firstReward: false,
    },
    actionsToday: 0,
    earnedToday: 0,
    trainedToday: {},     // {stat: true} — какие характеристики уже качал сегодня

    // достижения / награды
    achievements: [],

    // ===== Часть III (live-service, локальная версия) =====
    tokens: 0,                 // сезонные жетоны (3-я валюта)
    cosmetics: [],             // купленная косметика (id)
    equipped: { clothing: null, avatar: null, phone: null, animation: null },
    sxp: 0,                    // сезонный опыт (Battle Pass)
    bpPremium: false,          // куплен ли премиум-пропуск
    bpClaimed: [],             // забранные уровни (бесплатная ветка)
    bpClaimedP: [],            // забранные уровни (премиум)
    seasonId: 's_bigstart',    // текущий сезон
    districtId: null,          // выбранный район
    team: null,                // {id,name,level,cp,projectId,projectProgress} — симуляция
    achieved: [],              // выполненные формальные достижения (100)
    collectionsDone: [],       // собранные коллекции
    dailyStreak: 0,            // ежедневная цепочка
    lastDailyDay: 0,           // день последнего сбора дейли

    // флаги FTUE
    tutorialStep: 0,
    createdAt: Date.now(),
  };
  save();
  return state;
}

export function save() {
  try {
    localStorage.setItem(CONFIG.saveKey, JSON.stringify(state));
  } catch (e) { /* ignore */ }
}

export function load() {
  try {
    const raw = localStorage.getItem(CONFIG.saveKey);
    if (!raw) return null;
    state = JSON.parse(raw);
    if (!state.trainedToday) state.trainedToday = {}; // миграция старых сохранений
    if (state.mess === undefined) state.mess = 4;
    if (state.respect === undefined) state.respect = 0;       // миграция ч.II
    if (!state.relationships) state.relationships = {};
    if (!state.mentors) state.mentors = [];
    if (!state.businesses) state.businesses = [];
    // миграция ч.III
    if (state.tokens === undefined) state.tokens = 0;
    if (!state.cosmetics) state.cosmetics = [];
    if (!state.equipped) state.equipped = { clothing: null, avatar: null, phone: null, animation: null };
    if (state.sxp === undefined) state.sxp = 0;
    if (state.bpPremium === undefined) state.bpPremium = false;
    if (!state.bpClaimed) state.bpClaimed = [];
    if (!state.bpClaimedP) state.bpClaimedP = [];
    if (!state.seasonId) state.seasonId = 's_bigstart';
    if (state.districtId === undefined) state.districtId = null;
    if (state.team === undefined) state.team = null;
    if (!state.achieved) state.achieved = [];
    if (!state.collectionsDone) state.collectionsDone = [];
    if (state.dailyStreak === undefined) state.dailyStreak = 0;
    if (state.lastDailyDay === undefined) state.lastDailyDay = 0;
    return state;
  } catch (e) { return null; }
}

export function hasSave() {
  return !!localStorage.getItem(CONFIG.saveKey);
}

export function wipe() {
  localStorage.removeItem(CONFIG.saveKey);
  state = null;
}
