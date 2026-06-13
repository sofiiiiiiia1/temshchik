// ===== UI live-service (Часть III): город-хаб и подэкраны =====
import { state } from '../state.js';
import { fmtMoney } from '../engine.js';
import { showModal } from './modal.js';
import { COLLECTIONS } from '../data/liveops_static.js';
import * as LO from '../liveops.js';

const CITY_TABS = ['city', 'daily', 'season', 'shop', 'achievements', 'collections', 'district', 'team'];
export function isCityTab(t) { return CITY_TABS.includes(t); }

function back(to = 'city') { return `<button class="btn btn--ghost btn--sm" data-tab="${to}">← Назад</button>`; }
function wallet() {
  return `<div class="row-split" style="margin-bottom:12px">
    <span class="pill">💵 ${fmtMoney(state.money)}</span>
    <span class="pill">🤝 ${state.respect}</span>
    <span class="pill">🎫 ${state.tokens}</span>
  </div>`;
}

export function viewCity(tab) {
  switch (tab) {
    case 'city': return viewHub();
    case 'daily': return viewDaily();
    case 'season': return viewSeason();
    case 'shop': return viewShop();
    case 'achievements': return viewAch();
    case 'collections': return viewCollections();
    case 'district': return viewDistrict();
    case 'team': return viewTeam();
  }
  return '';
}

// ---------- ХАБ ----------
function viewHub() {
  const d = LO.getData();
  const season = d.seasons.find(s => s.id === state.seasonId);
  const district = d.districts.find(x => x.id === state.districtId);
  const dailyDot = LO.canClaimDaily() ? '🔴' : '';
  const tiles = [
    { tab: 'daily', icon: '🎁', name: `Ежедневная награда ${dailyDot}`, sub: `День цепочки: ${state.dailyStreak + 1}/30` },
    { tab: 'season', icon: '🎫', name: `Сезон: ${season?.name || '—'}`, sub: `Battle Pass ур.${LO.bpLevel()}/50 ${state.bpPremium ? '· премиум ✓' : ''}` },
    { tab: 'shop', icon: '🛍️', name: 'Магазин косметики', sub: `${state.cosmetics.length} предметов в гардеробе` },
    { tab: 'achievements', icon: '🏆', name: 'Достижения', sub: `${state.achieved.length}/${d.achievements.length || 100}` },
    { tab: 'collections', icon: '📦', name: 'Коллекции', sub: `${state.collectionsDone.length}/${COLLECTIONS.length}` },
    { tab: 'district', icon: '🏙️', name: 'Район', sub: district ? district.name : 'не выбран' },
    { tab: 'team', icon: '👥', name: 'Команда', sub: state.team ? state.team.name : 'не в команде' },
  ];
  return `
    <div class="screen__title">🏙️ Город</div>
    <div class="screen__sub">Live-сервис: сезоны, команды, район, награды.</div>
    ${wallet()}
    ${tiles.map(t => `
      <div class="list-item" data-tab="${t.tab}">
        <div class="li__icon">${t.icon}</div>
        <div class="li__body"><div class="li__title">${t.name}</div><div class="li__meta"><span>${t.sub}</span></div></div>
        <div class="li__right"><span class="pill">→</span></div>
      </div>`).join('')}
    <div class="muted center mt" style="font-size:11px">Районы и команды — одиночная симуляция. В релизе — настоящий мультиплеер (Firebase).</div>
  `;
}

// ---------- ДЕЙЛИКИ ----------
function viewDaily() {
  const cells = LO.getData(); // not used, kept for parity
  const grid = Array.from({ length: 30 }, (_, i) => {
    const claimed = i < state.dailyStreak;
    const isNext = i === state.dailyStreak && LO.canClaimDaily();
    return `<div class="stat-box" style="text-align:center;padding:8px;${isNext ? 'border-color:var(--accent);' : ''}${claimed ? 'opacity:.45;' : ''}">
      <div class="muted" style="font-size:10px">День</div>
      <div class="stat-box__val" style="font-size:16px">${i + 1}</div>
      <div style="font-size:14px">${claimed ? '✅' : (isNext ? '🎁' : '🔒')}</div>
    </div>`;
  }).join('');
  return `
    ${back()}
    <div class="screen__title mt">🎁 Ежедневные награды</div>
    <div class="screen__sub">Заходи каждый день — награды растут. Цепочка: ${state.dailyStreak}/30</div>
    <div class="stat-grid" style="grid-template-columns:repeat(5,1fr)">${grid}</div>
    <div class="btn-row mt">
      <button class="btn ${LO.canClaimDaily() ? 'btn--gold' : ''}" data-act="cdaily" ${LO.canClaimDaily() ? '' : 'disabled'}>
        ${LO.canClaimDaily() ? '🎁 Забрать награду дня' : '✅ Сегодня уже забрал'}
      </button>
    </div>
  `;
}

// ---------- СЕЗОН / BATTLE PASS ----------
function viewSeason() {
  const d = LO.getData();
  const season = d.seasons.find(s => s.id === state.seasonId);
  const lvl = LO.bpLevel();
  const milestones = [5, 10, 20, 30, 40, 50];
  const rows = milestones.map(m => {
    const reached = lvl >= m;
    const fClaimed = state.bpClaimed.includes(m);
    const pClaimed = state.bpClaimedP.includes(m);
    const fr = LO.bpRewardFree(m), pr = LO.bpRewardPrem(m);
    const rname = (r) => r.cosmetic ? '🎁 косметика' : r.title ? `🎖️ ${r.title}` : r.respect ? `🤝${r.respect}` : r.booster ? '⏩ ускоритель' : `🎫${r.tokens || 0}`;
    return `<div class="card">
      <div class="row-split"><b>Уровень ${m}</b><span class="pill">${reached ? 'открыт' : '🔒'}</span></div>
      <div class="row-split mt"><span class="muted">Free: ${rname(fr)}</span>
        <button class="btn btn--ghost btn--sm" data-act="cbpf:${m}" ${(!reached || fClaimed) ? 'disabled' : ''}>${fClaimed ? '✓' : 'Забрать'}</button></div>
      <div class="row-split mt"><span class="muted">Премиум: ${rname(pr)}</span>
        <button class="btn btn--gold btn--sm" data-act="cbpp:${m}" ${(!reached || pClaimed || !state.bpPremium) ? 'disabled' : ''}>${pClaimed ? '✓' : 'Забрать'}</button></div>
    </div>`;
  }).join('');
  return `
    ${back()}
    <div class="screen__title mt">🎫 ${season?.name || 'Сезон'}</div>
    <div class="screen__sub">Battle Pass — только косметика и ускорители. Никакого pay-to-win.</div>
    ${wallet()}
    <div class="card">
      <div class="row-split"><b>Уровень ${lvl}/50</b><span class="muted">${state.sxp} SXP</span></div>
      <div class="progress mt"><div class="progress__fill" style="width:${Math.round(LO.bpProgress() * 100)}%"></div></div>
      <div class="muted mt" style="font-size:11px">SXP за дейлики, темы, работу, сделки.</div>
    </div>
    ${!state.bpPremium ? `<div class="btn-row"><button class="btn btn--gold" data-act="cprem">✨ Купить премиум-пропуск (демо)</button></div>` : '<div class="center muted">Премиум активен ✓</div>'}
    <div class="section-label">Награды</div>
    ${rows}
  `;
}

// ---------- МАГАЗИН ----------
function viewShop() {
  const d = LO.getData();
  const cats = [['clothing', '👕 Одежда'], ['avatar', '🧑 Аватары'], ['phone', '📱 Темы телефона'], ['animation', '🎬 Анимации'], ['emote', '😎 Эмоции и прочее'], ['frame', '🖼️ Рамки'], ['pet', '🐾 Питомцы'], ['emblem', '🏴 Эмблемы']];
  const curIcon = { rub: '💳', tokens: '🎫', respect: '🤝', money: '💵' };
  let html = '';
  cats.forEach(([cat, label]) => {
    const items = d.shop.filter(s => s.cat === cat);
    if (!items.length) return;
    html += `<div class="section-label">${label}</div>`;
    html += items.map(it => {
      const owned = state.cosmetics.includes(it.id);
      const equipped = Object.values(state.equipped).includes(it.id);
      const act = owned ? `cequip:${it.id}` : `cbuy:${it.id}`;
      return `<div class="list-item" data-act="${act}">
        <div class="li__icon">${label.split(' ')[0]}</div>
        <div class="li__body"><div class="li__title">${it.name} ${it.rarity === 'legendary' ? '🌟' : it.rarity === 'epic' ? '💜' : ''}</div>
          <div class="li__meta"><span>${owned ? (equipped ? '✅ надето' : 'в гардеробе') : `${curIcon[it.currency]} ${it.price}`}</span></div></div>
        <div class="li__right"><span class="pill">${owned ? (equipped ? 'надето' : 'надеть') : 'купить'}</span></div>
      </div>`;
    }).join('');
  });
  return `${back()}<div class="screen__title mt">🛍️ Магазин</div>
    <div class="screen__sub">Только косметика. На баланс игры не влияет.</div>${wallet()}${html}`;
}

// ---------- ДОСТИЖЕНИЯ ----------
function viewAch() {
  const d = LO.getData();
  const cats = [['career', '🚀 Карьера'], ['friendship', '🤝 Дружба'], ['business', '💼 Бизнес'], ['collections', '🏆 Коллекции']];
  let html = '';
  cats.forEach(([cat, label]) => {
    const items = d.achievements.filter(a => a.category === cat);
    const done = items.filter(a => state.achieved.includes(a.id)).length;
    html += `<div class="section-label">${label} <span class="muted" style="text-transform:none">${done}/${items.length}</span></div>`;
    html += items.map(a => {
      const got = state.achieved.includes(a.id);
      const rar = { bronze: '🥉', silver: '🥈', gold: '🥇', platinum: '💎' }[a.rarity] || '';
      return `<div class="list-item ${got ? '' : 'list-item--locked'}">
        <div class="li__icon">${got ? '🏆' : '🔒'}</div>
        <div class="li__body"><div class="li__title">${a.name} ${rar}</div><div class="li__meta"><span>${a.desc}</span></div></div>
        <div class="li__right"><span class="pill">${got ? '✓' : ''}</span></div>
      </div>`;
    }).join('');
  });
  return `${back()}<div class="screen__title mt">🏆 Достижения</div>
    <div class="screen__sub">Выполнено: ${state.achieved.length}/${d.achievements.length}</div>${html}`;
}

// ---------- КОЛЛЕКЦИИ ----------
function viewCollections() {
  const html = COLLECTIONS.map(col => {
    const p = LO.collectionProgress(col);
    const done = state.collectionsDone.includes(col.id) || p.have >= p.total;
    const pct = Math.round((p.have / Math.max(1, p.total)) * 100);
    return `<div class="card">
      <div class="row-split"><b>${col.icon} ${col.name} ${done ? '✅' : ''}</b><span class="muted">${p.have}/${p.total}</span></div>
      <div class="progress mt"><div class="progress__fill" style="width:${pct}%"></div></div>
    </div>`;
  }).join('');
  return `${back()}<div class="screen__title mt">📦 Коллекции</div>
    <div class="screen__sub">Собрано: ${state.collectionsDone.length}/${COLLECTIONS.length}. Награда — жетоны и статус.</div>${html}`;
}

// ---------- РАЙОН ----------
function viewDistrict() {
  const d = LO.getData();
  let html;
  if (!state.districtId) {
    html = `<div class="section-label">Выбери район прописки</div>` + d.districts.map(x => `
      <div class="list-item" data-act="cdistrict:${x.id}">
        <div class="li__icon">🏙️</div>
        <div class="li__body"><div class="li__title">${x.name}</div>
          <div class="li__meta"><span>💰 доход ×${x.incomeMult}</span><span>🏷️ косты ×${x.costMult}</span></div></div>
        <div class="li__right"><span class="pill">выбрать</span></div>
      </div>`).join('');
  } else {
    const lb = LO.districtLeaderboard();
    const mine = d.districts.find(x => x.id === state.districtId);
    html = `<div class="card">
      <div class="row-split"><b>${mine.name}</b><span class="pill">твой район</span></div>
      <div class="li__meta mt"><span>💰 доход ×${mine.incomeMult}</span><span>🏷️ косты ×${mine.costMult}</span><span>⭐ реп ×${mine.repMult}</span></div>
      <div class="muted mt" style="font-size:11px">Твой вклад влияния: ${LO.playerInfluence()}</div>
    </div>
    <div class="section-label">🏆 Рейтинг районов (симуляция)</div>` +
    lb.map(r => `<div class="card" style="${r.mine ? 'border-color:var(--accent)' : ''}">
      <div class="row-split"><b>${r.rank}. ${r.name} ${r.mine ? '⭐' : ''}</b><span class="pill">${r.score}</span></div></div>`).join('');
  }
  return `${back()}<div class="screen__title mt">🏙️ Район</div>
    <div class="screen__sub">Район даёт экономические бонусы. Развивай его влиянием.</div>${html}`;
}

// ---------- КОМАНДА ----------
function viewTeam() {
  const d = LO.getData();
  if (!state.team) {
    return `${back()}<div class="screen__title mt">👥 Команда</div>
      <div class="screen__sub">Объединяйся для совместных проектов и наград.</div>
      <div class="card center"><div style="font-size:40px">🤝</div><div class="mt">Ты пока не в команде</div></div>
      <div class="btn-row mt"><button class="btn btn--gold" data-act="cjoin">Вступить в команду</button></div>
      <div class="muted center mt" style="font-size:11px">Симуляция с ботами. В релизе — реальные игроки (Firebase).</div>`;
  }
  const t = state.team;
  const roster = [{ name: state.name + ' (ты)', cp: t.cp, me: true }, ...t.members]
    .sort((a, b) => b.cp - a.cp);
  const rosterHtml = roster.map((m, i) => `<div class="card" style="${m.me ? 'border-color:var(--accent)' : ''}">
    <div class="row-split"><b>${i + 1}. ${m.name}</b><span class="pill">${m.cp} CP</span></div></div>`).join('');

  let projectHtml;
  if (t.projectId) {
    const p = d.projects.find(x => x.id === t.projectId);
    const done = t.projectProgress >= 100;
    projectHtml = `<div class="card">
      <div class="row-split"><b>🏗 ${p?.name}</b><span class="pill">${t.projectProgress}%</span></div>
      <div class="progress mt"><div class="progress__fill" style="width:${t.projectProgress}%"></div></div>
      <div class="btn-row mt">
        ${done ? `<button class="btn btn--gold" data-act="cclaimproj">🎉 Забрать награды</button>`
               : `<button class="btn" data-act="ccontrib">🏗 Внести вклад (−10⚡)</button>`}
      </div>
    </div>`;
  } else {
    const avail = d.projects.filter(p => (p.reqTeamLevel || 1) <= t.level).slice(0, 5);
    projectHtml = `<div class="section-label">Запустить проект</div>` + avail.map(p => `
      <div class="list-item" data-act="cstartproj:${p.id}">
        <div class="li__icon">🏗</div>
        <div class="li__body"><div class="li__title">${p.name}</div><div class="li__meta"><span>${p.durationDays} дн</span><span>мин. ${p.minParticipants} чел</span></div></div>
        <div class="li__right"><span class="pill">старт</span></div>
      </div>`).join('');
  }

  return `${back()}<div class="screen__title mt">👥 ${t.name}</div>
    <div class="screen__sub">Уровень команды: ${t.level} • твой вклад: ${t.cp} CP</div>
    ${projectHtml}
    <div class="section-label">Доска вклада</div>
    ${rosterHtml}
    <div class="btn-row mt"><button class="btn btn--ghost btn--sm" data-act="cleave">Покинуть команду</button></div>
  `;
}

// ============ ДЕЙСТВИЯ ГОРОДА ============
// возвращает true, если действие обработано
export function cityAction(act) {
  const [type, arg] = act.split(':');
  switch (type) {
    case 'cdaily': LO.claimDaily(); return true;
    case 'cbpf': LO.claimBp(+arg, false); return true;
    case 'cbpp': LO.claimBp(+arg, true); return true;
    case 'cprem': LO.buyPremiumPass(); return true;
    case 'cbuy': LO.buyCosmetic(arg); return true;
    case 'cequip': LO.equipCosmetic(arg); return true;
    case 'cdistrict': LO.chooseDistrict(arg); return true;
    case 'cjoin': LO.joinTeam(); return true;
    case 'cleave': LO.leaveTeam(); return true;
    case 'ccontrib': LO.contributeTeam(); return true;
    case 'cstartproj': LO.startTeamProject(arg); return true;
    case 'cclaimproj': LO.claimTeamProject(); return true;
  }
  return false;
}
