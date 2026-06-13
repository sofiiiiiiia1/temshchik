// ===== Live-service логика (Часть III, локальная версия) =====
import { state, save } from './state.js';
import { addMoney, addRep, addRespect, restoreEnergy, spendEnergy, energyCost,
         socialCapital, rand, clamp, fmtMoney } from './engine.js';
import { toast } from './ui/toast.js';
import { DAILY_REWARDS, COLLECTIONS, BOT_NAMES, BOT_TEAMS } from './data/liveops_static.js';

// ---------- загрузка JSON-данных ----------
let DATA = { districts: [], projects: [], seasons: [], shop: [], achievements: [], _loaded: false };

export async function loadLiveData() {
  if (DATA._loaded) return DATA;
  const base = 'js/data/part3/';
  try {
    const files = ['districts', 'projects', 'seasons', 'shop', 'achievements'];
    const res = await Promise.all(files.map(f => fetch(base + f + '.json').then(r => r.json())));
    DATA = { districts: res[0], projects: res[1], seasons: res[2], shop: res[3], achievements: res[4], _loaded: true };
  } catch (e) {
    console.warn('Не удалось загрузить данные live-service:', e);
  }
  return DATA;
}
export function getData() { return DATA; }

// ---------- валюты / опыт ----------
export function addTokens(n) { state.tokens = Math.max(0, (state.tokens || 0) + n); save(); }
export function addSxp(n) {
  const before = bpLevel();
  state.sxp = (state.sxp || 0) + n;
  save();
  const after = bpLevel();
  if (after > before) toast(`🎫 Battle Pass: уровень ${after}!`, 'good');
}
export function bpLevel() { return clamp(Math.floor((state.sxp || 0) / 1000) + 1, 1, 50); }
export function bpProgress() { return (state.sxp || 0) % 1000 / 1000; }

// ---------- Battle Pass награды ----------
const BP_MILESTONES = {
  5:  { free: { cosmetic: 'wear_hoodie' }, prem: { cosmetic: 'phone_morozko' } },
  10: { free: { booster: 'x2' },           prem: { cosmetic: 'wear_winter' } },
  20: { free: { cosmetic: 'frame_neon' },  prem: { cosmetic: 'ava_capper' } },
  30: { free: { respect: 50 },             prem: { cosmetic: 'anim_money_rain' } },
  40: { free: { cosmetic: 'pet_cat' },     prem: { cosmetic: 'phone_gold' } },
  50: { free: { title: 'Финалист сезона' },prem: { cosmetic: 'wear_gold_chain', title: 'Легенда сезона' } },
};
export function bpRewardFree(lvl) { return BP_MILESTONES[lvl]?.free || { tokens: 50 }; }
export function bpRewardPrem(lvl) { return BP_MILESTONES[lvl]?.prem || { tokens: 80 }; }

export function claimBp(lvl, premium) {
  if (lvl > bpLevel()) { toast('Этот уровень ещё не открыт', 'bad'); return; }
  const arr = premium ? state.bpClaimedP : state.bpClaimed;
  if (premium && !state.bpPremium) { toast('Нужен премиум-пропуск', 'bad'); return; }
  if (arr.includes(lvl)) return;
  arr.push(lvl);
  grantReward(premium ? bpRewardPrem(lvl) : bpRewardFree(lvl));
  save();
}

export function buyPremiumPass() {
  if (state.bpPremium) return;
  state.bpPremium = true;
  toast('✨ Премиум-пропуск активирован! (демо — без оплаты)', 'good');
  save();
}

// ---------- выдача наград ----------
export function grantReward(r = {}) {
  if (!r) return;
  if (r.money) addMoney(r.money);
  if (r.tokens) addTokens(r.tokens);
  if (r.respect) addRespect(r.respect);
  if (r.energy) restoreEnergy(r.energy);
  if (r.cosmetic && !state.cosmetics.includes(r.cosmetic)) state.cosmetics.push(r.cosmetic);
  if (r.frame && !state.cosmetics.includes(r.frame)) state.cosmetics.push(r.frame);
  if (r.title) { state.titles = state.titles || []; if (!state.titles.includes(r.title)) state.titles.push(r.title); }
  save();
}

// ---------- ежедневные награды ----------
export function canClaimDaily() { return state.lastDailyDay !== state.day; }
export function claimDaily() {
  if (!canClaimDaily()) { toast('Сегодня уже забрал. Возвращайся завтра!', 'info'); return; }
  const idx = clamp(state.dailyStreak, 0, DAILY_REWARDS.length - 1);
  const r = DAILY_REWARDS[idx];
  grantReward(r);
  addSxp(150);
  state.dailyStreak = (state.dailyStreak + 1) % DAILY_REWARDS.length;
  state.lastDailyDay = state.day;
  save();
  const parts = [];
  if (r.money) parts.push(fmtMoney(r.money));
  if (r.tokens) parts.push(`🎫${r.tokens}`);
  if (r.respect) parts.push(`🤝${r.respect}`);
  if (r.energy) parts.push(`⚡${r.energy}`);
  if (r.cosmetic || r.frame) parts.push('🎁 косметика');
  if (r.booster) parts.push('⏩ ускоритель');
  toast(`🎁 День ${idx + 1}: ${parts.join(' · ') || 'награда'}`, 'good');
}

// ---------- магазин косметики ----------
export function shopItem(id) { return DATA.shop.find(s => s.id === id); }
export function isOwned(id) { return state.cosmetics.includes(id); }
export function buyCosmetic(id) {
  const it = shopItem(id);
  if (!it) return;
  if (isOwned(id)) { equipCosmetic(id); return; }
  const cur = it.currency; const price = it.price;
  const have = cur === 'rub' ? Infinity : (cur === 'tokens' ? state.tokens : cur === 'respect' ? state.respect : state.money);
  if (cur === 'rub') { /* демо: «реал» бесплатно с пометкой */ }
  else if (have < price) { toast(`Не хватает (${cur === 'tokens' ? 'жетонов' : cur === 'respect' ? 'уважения' : 'денег'})`, 'bad'); return; }
  if (cur === 'tokens') addTokens(-price);
  else if (cur === 'respect') addRespect(-price);
  else if (cur === 'money') addMoney(-price);
  state.cosmetics.push(id);
  save();
  toast(`🛍️ Куплено: ${it.name}${cur === 'rub' ? ' (демо)' : ''}`, 'good');
  equipCosmetic(id);
  checkAchievements();
}

export function equipCosmetic(id) {
  const it = shopItem(id);
  if (!it || !isOwned(id)) return;
  const slot = { clothing: 'clothing', avatar: 'avatar', phone: 'phone', animation: 'animation' }[it.cat];
  if (!slot) { toast('Надето!', 'good'); return; }
  state.equipped[slot] = id;
  save();
  applyCosmetics();
  toast(`✅ Надето: ${it.name}`, 'good');
}

// применить визуал косметики
export function applyCosmetics() {
  // тема телефона → акцент интерфейса
  const themeColors = {
    phone_neon: '#1b6cff', phone_gold: '#ffd60a', phone_dark: '#8b92a7', phone_latte: '#c8a27a',
    phone_retro90: '#ff5d8f', phone_glossy: '#cdd2df', phone_morozko: '#7fd0ff', phone_holo: '#a06bff',
  };
  const ph = state.equipped?.phone;
  if (ph && themeColors[ph]) document.documentElement.style.setProperty('--accent', themeColors[ph]);
  // одежда → цвет костюма 3D-персонажа
  const suitColors = {
    wear_suit: '#222a36', wear_tux: '#15131c', wear_fur: '#6b4a2a', wear_hoodie: '#3a3f47',
    wear_winter: '#3a5a7a', wear_gold_chain: '#1a1622', wear_vatnik: '#4a5a3a', wear_summer: '#2a9ac9',
  };
  const cl = state.equipped?.clothing;
  if (cl && suitColors[cl] && window.__setSuitColor) window.__setSuitColor(suitColors[cl]);
}

// ---------- достижения (100) ----------
export function achValue(cond) {
  switch (cond.type) {
    case 'total_earned': return state.totalEarned;
    case 'stage': return state.stage;
    case 'reputation': return state.reputation;
    case 'prestige': return state.prestige || 0;
    case 'social_capital': return socialCapital();
    case 'mentors': return state.mentors.length;
    case 'npcs_met': return state.metNpcs.length;
    case 'businesses': return state.businesses.length;
    case 'themes_done': return state.doneThemes.length + state.activeThemes.length;
    case 'courses': return state.courses.length;
    case 'jobs_done': return state.jobsDone || 0;
    case 'contacts': return state.contacts.length;
    case 'bp_level': return bpLevel();
    case 'seasons_played': return 1;
    case 'titles': return (state.titles || []).length;
    case 'collections_full': return state.collectionsDone.length;
    case 'legendary_owned': return state.cosmetics.filter(c => shopItem(c)?.rarity === 'legendary').length;
    case 'friends_level': return Object.values(state.relationships).filter(r => r.level >= (cond.level || 3)).length;
    case 'friends': return Object.keys(state.relationships).length;
    case 'team_joined': return state.team ? 1 : 0;
    default: return null; // неподдерживаемое условие — остаётся закрытым
  }
}

export function achDone(a) {
  if (state.achieved.includes(a.id)) return true;
  const v = achValue(a.condition);
  if (v === null) return false;
  if (a.condition.value !== undefined) return v >= a.condition.value;
  return !!v;
}

export function checkAchievements() {
  let any = false;
  DATA.achievements.forEach(a => {
    if (!state.achieved.includes(a.id) && achDone(a)) {
      state.achieved.push(a.id);
      grantReward(a.reward || {});
      any = true;
      toast(`🏆 Достижение: ${a.name}`, 'good');
    }
  });
  if (any) save();
  checkCollections();
}

// ---------- коллекции ----------
export function collectionProgress(col) {
  if (col.id === 'npc_hall') return { have: state.metNpcs.length, total: 40 };
  if (col.id === 'titles') return { have: (state.titles || []).length, total: 15 };
  if (col.id === 'districts') return { have: state.districtId ? 1 : 0, total: 8 };
  const have = col.members.filter(m => state.cosmetics.includes(m)).length;
  return { have, total: col.members.length || 1 };
}
export function checkCollections() {
  COLLECTIONS.forEach(col => {
    if (state.collectionsDone.includes(col.id)) return;
    const p = collectionProgress(col);
    if (p.total > 0 && p.have >= p.total) {
      state.collectionsDone.push(col.id);
      addTokens(100);
      toast(`📦 Коллекция собрана: ${col.name}! +100🎫`, 'good');
      save();
    }
  });
}

// ---------- районы ----------
export function chooseDistrict(id) {
  state.districtId = id;
  save();
  const d = DATA.districts.find(x => x.id === id);
  toast(`🏙️ Прописка: ${d?.name}`, 'good');
  checkAchievements();
}
export function districtMult() {
  const d = DATA.districts.find(x => x.id === state.districtId);
  return d ? { income: d.incomeMult, cost: d.costMult, rep: d.repMult } : { income: 1, cost: 1, rep: 1 };
}
function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000; return h; }
export function playerInfluence() {
  const perDay = state.totalEarned / Math.max(1, state.day);
  return Math.round(Math.log10(perDay + 1) * 10 + 0.5 * state.businesses.length + 0.3 * socialCapital() / 10);
}
export function districtLeaderboard() {
  const list = DATA.districts.map(d => {
    let score = 300 + hashStr(d.id) % 600;
    if (d.id === state.districtId) score += playerInfluence() * 8;
    return { id: d.id, name: d.name, score: Math.round(score), mine: d.id === state.districtId };
  });
  list.sort((a, b) => b.score - a.score);
  list.forEach((x, i) => x.rank = i + 1);
  return list;
}

// ---------- команды (симуляция) ----------
export function joinTeam() {
  if (state.team) return;
  const members = [];
  const n = rand(5, 9);
  const pool = [...BOT_NAMES];
  for (let i = 0; i < n; i++) {
    const name = pool.splice(rand(0, pool.length - 1), 1)[0] || 'Боец';
    members.push({ name, cp: rand(200, 1500) });
  }
  state.team = {
    id: 'team_' + rand(1000, 9999),
    name: BOT_TEAMS[rand(0, BOT_TEAMS.length - 1)],
    level: 2, cp: 0, members,
    projectId: null, projectProgress: 0,
  };
  save();
  toast(`🤝 Вступил в команду «${state.team.name}»`, 'good');
  checkAchievements();
}
export function leaveTeam() { state.team = null; save(); toast('Покинул команду', 'info'); }

export function contributeTeam() {
  if (!state.team) return;
  const cost = energyCost(10);
  if (state.energy < cost) { toast('Нет сил на вклад 😴', 'bad'); return; }
  spendEnergy(cost);
  const cp = rand(40, 90);
  state.team.cp += cp;
  // боты тоже вкладываются
  state.team.members.forEach(m => m.cp += rand(0, 40));
  if (state.team.projectId) {
    state.team.projectProgress = clamp(state.team.projectProgress + rand(6, 14), 0, 100);
  }
  addRespect(2);
  save();
  toast(`🏗 Вклад в команду: +${cp} CP`, 'good');
}

export function startTeamProject(projectId) {
  if (!state.team) return;
  state.team.projectId = projectId;
  state.team.projectProgress = 0;
  save();
  const p = DATA.projects.find(x => x.id === projectId);
  toast(`🚀 Запущен проект: ${p?.name}`, 'good');
}
export function claimTeamProject() {
  if (!state.team || state.team.projectProgress < 100) return;
  const p = DATA.projects.find(x => x.id === state.team.projectId);
  if (p?.rewards) {
    if (p.rewards.tokens) addTokens(p.rewards.tokens);
    if (p.rewards.respect) addRespect(p.rewards.respect);
    if (p.rewards.cosmetic) grantReward({ cosmetic: p.rewards.cosmetic });
    if (p.rewards.title) grantReward({ title: p.rewards.title });
  }
  toast(`🎉 Проект «${p?.name}» завершён! Награды получены`, 'good');
  state.team.projectId = null;
  state.team.projectProgress = 0;
  save();
}

// прогресс команды/боты за новый день
export function liveopsNewDay() {
  if (state.team && state.team.projectId && state.team.projectProgress < 100) {
    state.team.projectProgress = clamp(state.team.projectProgress + rand(3, 8), 0, 100);
  }
  // конверсия жетонов в конце "сезона" опускаем (демо)
  save();
}
