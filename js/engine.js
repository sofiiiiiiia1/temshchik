// ===== Игровой движок: формулы, действия, прогрессия =====
import { CONFIG } from './config.js';
import { state, save } from './state.js';
import { toast } from './ui/toast.js';
import { checkStage } from './ui/render.js';
import { NPCS } from './data/npcs.js';
import { BUSINESSES } from './data/businesses.js';

// ---------- утилиты ----------
export function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function fmtMoney(n) {
  return new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' ₽';
}

// ---------- формулы характеристик (GDD) ----------
export function socialSuccess(base = 0.5) {
  // base шанс + бонус харизмы + бонус удачи
  const f = CONFIG.formulas;
  let chance = base
    + state.stats.charisma * f.charismaSuccessPerPoint
    + (state.stats.luck / 10) * f.luckRarePer10;
  return clamp(chance, 0.05, 0.95);
}

export function intellectMultiplier() {
  return 1 + (state.stats.intellect / 10) * CONFIG.formulas.intellectProfitPer10;
}

export function rareEventChance() {
  const f = CONFIG.formulas;
  return f.luckRareBase + (state.stats.luck / 10) * f.luckRarePer10;
}

export function energyCost(base) {
  // дисциплина снижает расход, проездной −1
  const save = (state.stats.discipline / 10) * CONFIG.formulas.disciplineEnergySavePer10;
  let cost = base * (1 - save);
  if (state.hasPass) cost -= 1;
  return Math.max(1, Math.round(cost));
}

// ---------- изменение ресурсов ----------
export function addMoney(n) {
  state.money += n;
  if (n > 0) { state.totalEarned += n; state.earnedToday += n; }
  save();
}

export function addRep(n) {
  state.reputation = clamp(state.reputation + n, CONFIG.reputation.min, CONFIG.reputation.max);
  save();
}

export function addRespect(n) {
  state.respect = Math.max(0, (state.respect || 0) + n);
  save();
}

// ========== СИСТЕМА ДРУЖБЫ (Часть II) ==========
export const FRIEND_LEVELS = [
  { lvl: 1, name: 'Знакомый',     trust: 0,  deals: 0,  affinity: -100 },
  { lvl: 2, name: 'Приятель',     trust: 20, deals: 2,  affinity: 0 },
  { lvl: 3, name: 'Друг',         trust: 40, deals: 5,  affinity: 20 },
  { lvl: 4, name: 'Близкий друг', trust: 60, deals: 10, affinity: 40 },
  { lvl: 5, name: 'Партнёр',      trust: 75, deals: 15, affinity: 50 },
  { lvl: 6, name: 'Наставник',    trust: 85, deals: 18, affinity: 60 },
];

export function getRel(npcId) {
  return state.relationships[npcId] || null;
}

export function ensureRel(npc) {
  if (!state.relationships[npc.id]) {
    state.relationships[npc.id] = {
      affinity: npc.startAffinity || 0,
      trust: npc.startTrust || 0,
      deals: 0,
      level: 1,
    };
  }
  return state.relationships[npc.id];
}

export function computeLevel(npc) {
  const r = state.relationships[npc.id];
  if (!r) return 0;
  let best = 1;
  for (const L of FRIEND_LEVELS) {
    if (L.lvl === 6 && !npc.canMentor) continue; // наставник только у избранных
    if (r.trust >= L.trust && r.deals >= L.deals && r.affinity >= L.affinity) best = L.lvl;
  }
  return best;
}

export function levelName(lvl) {
  return (FRIEND_LEVELS.find(L => L.lvl === lvl) || FRIEND_LEVELS[0]).name;
}

export function addTrust(npc, n) {
  const r = ensureRel(npc);
  r.trust = clamp(r.trust + n, 0, 100);
  refreshLevel(npc);
}
export function addAffinity(npc, n) {
  const r = ensureRel(npc);
  r.affinity = clamp(r.affinity + n, -100, 100);
  refreshLevel(npc);
}
export function addDeal(npc) {
  const r = ensureRel(npc);
  r.deals++;
  refreshLevel(npc);
}

function refreshLevel(npc) {
  const r = state.relationships[npc.id];
  const newLvl = computeLevel(npc);
  if (newLvl > r.level) {
    r.level = newLvl;
    // достижение наставника
    if (newLvl === 6 && !state.mentors.includes(npc.id)) {
      state.mentors.push(npc.id);
      toast(`🎓 ${npc.name} теперь твой НАСТАВНИК!`, 'good');
    } else {
      toast(`⭐ ${npc.name}: новый уровень — ${levelName(newLvl)}!`, 'good');
    }
  } else {
    r.level = newLvl;
  }
  save();
}

export function socialCapital() {
  let sum = 0;
  for (const [id, r] of Object.entries(state.relationships)) {
    sum += (r.level * r.level) * (1 + (r.affinity || 0) / 100);
  }
  return Math.round(sum + 5 * (state.mentors?.length || 0));
}

// суммарный бонус наставников к доходу (тема/бизнес)
export function mentorIncomeMult() {
  let bonus = 0;
  (state.mentors || []).forEach(id => {
    const npc = NPCS.find(n => n.id === id);
    if (npc?.mentorPerk?.value) bonus += npc.mentorPerk.value;
  });
  return 1 + Math.min(bonus, 0.5);
}

// ========== ПРЕДАТЕЛЬСТВО ==========
export function protectionLevel() {
  let p = 0;
  const lawyer = state.relationships['innokenty'];
  if (lawyer && lawyer.level >= 3) p = Math.max(p, 0.5);
  if (state.mentors?.includes('matvey')) p = Math.max(p, 0.2);
  return p;
}

export function betrayalChance(npc, greed = 0.3) {
  const r = ensureRel(npc);
  const base = npc.betrayalBase || 0.05;
  let chance = base * (1 - r.trust / 100) * (1 + greed) * (1 - protectionLevel());
  return clamp(chance, 0, 0.9);
}

// уровень дружбы достаточен для контента?
export function npcLevelOk(gate) {
  if (!gate) return true;
  const r = state.relationships[gate.id];
  return r && r.level >= (gate.minLevel || 1);
}

export function spendEnergy(n) {
  state.energy = clamp(state.energy - n, 0, state.energyMax);
  save();
}

export function restoreEnergy(n) {
  state.energy = clamp(state.energy + n, 0, state.energyMax);
  save();
}

export function addStat(stat, n) {
  if (state.stats[stat] === undefined) return;
  state.stats[stat] += n;
  state.goals.raisedStat = true;
  save();
}

// применить обобщённый эффект из событий
export function applyEffect(eff = {}) {
  if (eff.money) addMoney(eff.money);
  if (eff.rep) addRep(eff.rep);
  if (eff.energy) eff.energy < 0 ? spendEnergy(-eff.energy) : restoreEnergy(eff.energy);
  if (eff.energyMax) { state.energyMax += eff.energyMax; }
  if (eff.comfort) state.comfort += eff.comfort;
  ['charisma', 'intellect', 'luck', 'discipline'].forEach(s => {
    if (eff[s]) addStat(s, eff[s]);
  });
  save();
}

// ---------- учёт действия ----------
export function registerAction() {
  state.actionsToday++;
  if (state.actionsToday >= 5) state.goals.did5actions = true;
  if (state.earnedToday >= 3000) state.goals.earn3000 = true;
  save();
}

// ---------- проверка требований доступа ----------
export function meetsReq(req = {}) {
  if (req.money && state.money < req.money) return { ok: false, why: `Нужно ${fmtMoney(req.money)} вложений` };
  if (req.gear && !state.gear.includes(req.gear)) return { ok: false, why: `Нужно: ${req.gear}` };
  if (req.course && !state.courses.includes(req.course)) return { ok: false, why: 'Нужно обучение' };
  if (req.stat) {
    for (const [s, v] of Object.entries(req.stat)) {
      if (state.stats[s] < v) return { ok: false, why: `Нужно ${s} ${v}+` };
    }
  }
  return { ok: true };
}

// ---------- прогрессия этапа ----------
export function recalcStage() {
  let best = 1;
  for (const st of CONFIG.stages) {
    const okMoney = state.totalEarned >= st.reqMoney;
    const okRep = state.reputation >= st.reqRep;
    const okNpc = (state.metNpcs.length) >= st.reqNpc;
    if (okMoney && okRep && okNpc) best = st.id;
  }
  if (best > state.stage) {
    state.stage = best;
    save();
    const stg = CONFIG.stages.find(s => s.id === best);
    return stg; // новый этап достигнут
  }
  state.stage = Math.max(state.stage, best);
  save();
  return null;
}

// ---------- новый день ----------
export function nextDay() {
  state.day++;
  state.energy = state.energyMax;
  state.actionsToday = 0;
  state.earnedToday = 0;
  state.trainedToday = {};

  // быт: со стажем накапливается беспорядок; с 3-го этапа можешь позволить клининг
  if (state.stage >= 3) state.mess = 0;
  else state.mess = Math.min(5, (state.mess || 0) + 1);

  const mentorMult = mentorIncomeMult();

  // пассивный доход от авто-тем
  let passive = 0;
  state.activeThemes.forEach(t => {
    const theme = window.__THEMES?.find(x => x.id === t.id);
    if (theme && theme.auto && theme.autoIncome) {
      const inc = Math.round(rand(theme.autoIncome[0], theme.autoIncome[1]) * intellectMultiplier() * mentorMult);
      passive += inc;
    }
  });
  if (passive > 0) {
    addMoney(passive);
    toast(`💤 Пассив с тем: +${fmtMoney(passive)}`, 'good');
  }

  // доход бизнесов (Часть II): доход − расходы
  const marina = state.relationships['marina'];
  const expenseMult = (marina && marina.level >= 3) ? 0.9 : 1.0; // перк бухгалтера
  let bizNet = 0;
  (state.businesses || []).forEach(b => {
    const biz = BUSINESSES.find(x => x.id === b.id);
    if (!biz) return;
    const inc = Math.round(rand(biz.income[0], biz.income[1]) * mentorMult);
    const exp = Math.round(rand(biz.expense[0], biz.expense[1]) * expenseMult);
    bizNet += (inc - exp);
  });
  if (bizNet !== 0) {
    addMoney(bizNet);
    toast(`💼 Бизнесы за сутки: ${bizNet >= 0 ? '+' : ''}${fmtMoney(bizNet)}`, bizNet >= 0 ? 'good' : 'bad');
  }

  save();
  checkStage();
}
