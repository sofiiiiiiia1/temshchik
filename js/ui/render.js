// ===== Рендер интерфейса: HUD, экраны, действия =====
import { CONFIG, STAT_INFO } from '../config.js';
import { state, save } from '../state.js';
import { JOBS, RISK_LABEL } from '../data/jobs.js';
import { THEMES } from '../data/themes.js';
import { EVENTS } from '../data/events.js';
import { NPCS, RANDOM_CONTACTS } from '../data/npcs.js';
import { BUSINESSES } from '../data/businesses.js';
import {
  rand, clamp, fmtMoney, socialSuccess, intellectMultiplier, rareEventChance,
  energyCost, addMoney, addRep, spendEnergy, restoreEnergy, addStat, applyEffect,
  registerAction, meetsReq, recalcStage, nextDay,
  addRespect, getRel, ensureRel, computeLevel, levelName, addTrust, addAffinity,
  addDeal, socialCapital, betrayalChance, npcLevelOk, mentorIncomeMult,
} from '../engine.js';

const npcById = (id) => NPCS.find(n => n.id === id);
import { showModal, closeModal } from './modal.js';
import { toast } from './toast.js';
import { renderRoom, playSleep, mountStage, charReact } from './scene.js';
import { viewCity, cityAction, isCityTab } from './city.js';
import { addSxp, checkAchievements, districtMult, liveopsNewDay } from '../liveops.js';

window.__THEMES = THEMES; // для engine.nextDay (пассивный доход)

// ежедневное саморазвитие
const TRAININGS = [
  { stat: 'intellect',  icon: '📖', name: 'Читать книгу',     energy: 12 },
  { stat: 'charisma',   icon: '🪞', name: 'Работа над собой', energy: 12 },
  { stat: 'discipline', icon: '🏃', name: 'Утренняя пробежка', energy: 12 },
];

let currentTab = 'home';

// ---------- HUD ----------
export function renderHUD() {
  document.getElementById('hudMoney').textContent = fmtMoney(state.money);
  document.getElementById('hudStage').textContent = CONFIG.stages.find(s => s.id === state.stage).name;
  document.getElementById('hudDay').textContent = `День ${state.day}`;

  const ePct = clamp((state.energy / state.energyMax) * 100, 0, 100);
  document.getElementById('energyFill').style.width = ePct + '%';
  document.getElementById('energyVal').textContent = state.energy;

  const rPct = ((state.reputation - CONFIG.reputation.min) / (CONFIG.reputation.max - CONFIG.reputation.min)) * 100;
  document.getElementById('repFill').style.width = rPct + '%';
  document.getElementById('repVal').textContent = state.reputation;
}

// ---------- переключение вкладок ----------
export function setTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t =>
    t.classList.toggle('tab--active', t.dataset.tab === tab));
  renderCurrent();
}

export function renderCurrent() {
  renderHUD();
  const screen = document.getElementById('screen');
  screen.scrollTop = 0;
  switch (currentTab) {
    case 'home':   screen.innerHTML = viewHome(); break;
    case 'work':   screen.innerHTML = viewWork(); break;
    case 'themes': screen.innerHTML = viewThemes(); break;
    case 'business': screen.innerHTML = viewBusiness(); break;
    case 'people': screen.innerHTML = viewPeople(); break;
    case 'me':     screen.innerHTML = viewMe(); break;
    default:
      if (isCityTab(currentTab)) screen.innerHTML = viewCity(currentTab);
      else screen.innerHTML = viewHome();
  }
  bindScreen();
  if (currentTab === 'home') mountStage();
}

// ============ ЭКРАН: ДОМ ============
function viewHome() {
  const stg = CONFIG.stages.find(s => s.id === state.stage);
  const next = CONFIG.stages.find(s => s.id === state.stage + 1);

  // прогресс к следующему этапу
  let stageBlock = '';
  if (next) {
    const pMoney = clamp(state.totalEarned / next.reqMoney, 0, 1);
    const pct = Math.round(pMoney * 100);
    const repOk = state.reputation >= next.reqRep;
    const npcOk = state.metNpcs.length >= next.reqNpc;
    stageBlock = `
      <div class="stage-card">
        <div class="stage-card__top">
          <span class="stage-card__name">${stg.name}</span>
          <span class="stage-card__income">${stg.income}</span>
        </div>
        <div class="progress"><div class="progress__fill" style="width:${pct}%"></div></div>
        <div class="muted" style="font-size:11px;margin-top:6px">До «${next.name}»: ${fmtMoney(state.totalEarned)} / ${fmtMoney(next.reqMoney)}</div>
        <div class="req ${repOk ? 'req--done' : ''}">${repOk ? '✓' : '○'} Репутация ${next.reqRep}+ (${state.reputation})</div>
        <div class="req ${npcOk ? 'req--done' : ''}">${npcOk ? '✓' : '○'} Связи: ${state.metNpcs.length}/${next.reqNpc} ключевых</div>
      </div>`;
  } else {
    stageBlock = `<div class="stage-card"><div class="stage-card__name">👑 ${stg.name}</div><div class="muted mt">Ты на вершине. Город твой.</div></div>`;
  }

  // цели первого дня (показываем пока день 1 или не выполнены)
  const g = state.goals;
  const goalsList = [
    ['earn3000', `Заработать 3 000 ₽ (${Math.min(state.earnedToday,3000)}/3000)`],
    ['metDimon', 'Познакомиться с Димоном'],
    ['raisedStat', 'Повысить характеристику'],
    ['did5actions', `Выполнить 5 действий (${Math.min(state.actionsToday,5)}/5)`],
    ['firstReward', 'Получить первую награду'],
  ];
  const allDone = goalsList.every(([k]) => g[k]);
  let goalsBlock = '';
  if (!allDone || state.day === 1) {
    goalsBlock = `
      <div class="section-label">🎯 Цели дня</div>
      <div class="card">
        ${goalsList.map(([k, t]) => `
          <div class="goal ${g[k] ? 'goal--done' : ''}">
            <div class="goal__check">${g[k] ? '✓' : ''}</div>
            <div class="goal__text">${t}</div>
          </div>`).join('')}
      </div>`;
  }

  // уведомления телефона
  const notifs = buildNotifications();

  // кнопка уборки, если есть беспорядок
  const cleanBtn = (state.mess > 0)
    ? `<div style="text-align:right;margin:-6px 0 14px">
         <button class="btn btn--ghost btn--sm" data-act="clean">🧹 Прибраться (−8⚡)</button>
       </div>`
    : '';

  return `
    <div class="screen__title">Привет, ${state.name} 👋</div>
    <div class="screen__sub">${state.mess > 0 ? 'В комнате бардак. Не дело темщика так жить.' : 'Чисто и уютно. Можно работать.'}</div>
    ${renderRoom()}
    ${cleanBtn}
    ${stageBlock}
    <div class="list-item" data-tab="city" style="border-color:var(--accent)">
      <div class="li__icon">🏙️</div>
      <div class="li__body"><div class="li__title">Город</div>
        <div class="li__meta"><span>Сезон · Battle Pass · команда · район · магазин</span></div></div>
      <div class="li__right"><span class="pill">${state.tokens} 🎫</span></div>
    </div>
    <div class="section-label">📲 Уведомления</div>
    ${notifs}
    ${goalsBlock}
    <div class="btn-row mt">
      <button class="btn btn--gold" data-act="sleep">😴 Лечь спать (новый день)</button>
    </div>
    <div class="muted center mt" style="font-size:11px">Сон восстанавливает энергию и приносит пассивный доход</div>
  `;
}

function buildNotifications() {
  const items = [];
  // работа рядом
  items.push({ icon: '💼', title: 'Работа рядом', text: 'Открой вкладку «Работа» и заработай первые деньги', tab: 'work' });

  // Димон — если не встречен и подходит репутация
  if (!state.metNpcs.includes('dimon')) {
    items.push({ icon: '🧢', title: 'Сообщение от Димона', text: '«Слышь, есть тема...»', act: 'meet:dimon' });
  }
  // доступные ключевые NPC (показываем до 3, чтобы не засорять)
  let shown = 0;
  NPCS.forEach(n => {
    if (n.id === 'dimon') return;
    if (shown >= 3) return;
    if (!state.metNpcs.includes(n.id) && state.reputation >= n.rep) {
      items.push({ icon: n.icon, title: `Сообщение: ${n.name}`, text: `«${n.lines.meet}»`, act: `meet:${n.id}` });
      shown++;
    }
  });
  // предложение подработки (тема)
  if (state.metNpcs.includes('dimon')) {
    items.push({ icon: '🔥', title: 'Новые темы доступны', text: 'Загляни во вкладку «Темы»', tab: 'themes' });
  }

  return items.map(n => `
    <div class="notif" ${n.tab ? `data-tab="${n.tab}"` : ''} ${n.act ? `data-act="${n.act}"` : ''}>
      <div class="notif__icon">${n.icon}</div>
      <div class="notif__body">
        <div class="notif__title">${n.title}</div>
        <div class="notif__text">${n.text}</div>
      </div>
    </div>`).join('');
}

// ============ ЭКРАН: РАБОТА ============
function viewWork() {
  const cards = JOBS.map(job => {
    const req = meetsReq(job.req);
    const risk = RISK_LABEL[job.risk];
    const locked = !req.ok;
    const payText = job.pay[0] === 0 ? `0–${fmtMoney(job.pay[1])}` : `${fmtMoney(job.pay[0])}–${fmtMoney(job.pay[1])}`;
    return `
      <div class="list-item ${locked ? 'list-item--locked' : ''}" ${locked ? '' : `data-act="job:${job.id}"`}>
        <div class="li__icon">${job.icon}</div>
        <div class="li__body">
          <div class="li__title">${job.name}</div>
          <div class="li__meta">
            <span>⚡ ${energyCost(job.energy)}</span>
            <span>⭐ +${job.rep}</span>
            ${locked ? `<span style="color:var(--danger)">🔒 ${req.why}</span>` : ''}
          </div>
          <span class="li__tag ${risk.cls}">${risk.text}</span>
        </div>
        <div class="li__right">
          <div class="li__pay">${payText.split('–')[1] || payText}</div>
          <div class="muted" style="font-size:10px">${payText}</div>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="screen__title">💼 Подработки</div>
    <div class="screen__sub">Без работы нет денег. Энергия: ${state.energy}/${state.energyMax}</div>
    ${cards}
  `;
}

// ============ ЭКРАН: ТЕМЫ ============
function viewThemes() {
  const active = state.activeThemes.length
    ? `<div class="section-label">⚙️ Активные темы (пассив)</div>` +
      state.activeThemes.map(t => {
        const th = THEMES.find(x => x.id === t.id);
        return `<div class="card"><div class="row-split"><b>${th.icon} ${th.name}</b>
          <span class="pill">+${fmtMoney(th.autoIncome[0])}–${fmtMoney(th.autoIncome[1])}/день</span></div></div>`;
      }).join('')
    : '';

  // показываем только темы текущего и предыдущих этапов + ближайшего следующего
  const visibleThemes = THEMES.filter(th => th.reqStage <= state.stage + 1);

  const cards = visibleThemes.map(th => {
    const owned = state.activeThemes.some(t => t.id === th.id);
    const stageOk = state.stage >= th.reqStage;
    const npcOk = npcLevelOk(th.npc);
    const moneyOk = state.money >= th.invest;
    const npc = npcById(th.npc.id);
    const locked = !stageOk || !npcOk;
    const scaleStars = '★'.repeat(th.scale) + '☆'.repeat(5 - th.scale);
    const success = themeSuccess(th);

    let metaLock = '';
    if (!stageOk) metaLock = `<span style="color:var(--danger)">🔒 Этап ${th.reqStage}</span>`;
    else if (!npcOk) metaLock = `<span style="color:var(--danger)">🔒 ${npc.icon}${npc.name}: ур.${th.npc.minLevel}</span>`;
    else if (!moneyOk) metaLock = `<span style="color:var(--warn)">Нужно ${fmtMoney(th.invest)}</span>`;

    return `
      <div class="list-item ${locked || owned ? 'list-item--locked' : ''}" ${(!locked && !owned) ? `data-act="theme:${th.id}"` : ''}>
        <div class="li__icon">${th.icon}</div>
        <div class="li__body">
          <div class="li__title">${th.name} ${owned ? '✅' : ''}</div>
          <div class="li__meta">
            <span>💰 ${fmtMoney(th.invest)}</span>
            ${th.auto ? '<span>♾️ пассив</span>' : '<span>⚡ разово</span>'}
            <span title="шанс успеха">🎯 ${success}%</span>
          </div>
          <div class="li__meta">
            <span title="масштаб">📈 ${scaleStars}</span>
            <span class="muted">${npc.icon} ${npc.name}</span>
            ${metaLock}
          </div>
        </div>
        <div class="li__right">
          <div class="li__pay">${th.auto ? `+${fmtMoney(th.autoIncome[1])}/д` : `+${fmtMoney(th.payout[1])}`}</div>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="screen__title">🔥 Темы</div>
    <div class="screen__sub">Темы открывают люди. Дружи с нужным NPC — снижается риск.</div>
    ${active}
    <div class="section-label">💡 Доступные темы</div>
    ${cards}
  `;
}

// ============ ЭКРАН: СВЯЗИ ============
function hearts(lvl) {
  return '❤'.repeat(lvl) + '♡'.repeat(6 - lvl);
}

function npcCardMet(n) {
  const r = state.relationships[n.id];
  const lvl = r ? r.level : 1;
  const trustPct = r ? r.trust : 0;
  const greed = 0.4;
  const betrayP = Math.round(betrayalChance(n, greed) * 100);
  const riskCls = betrayP >= 18 ? 'tag--high' : betrayP >= 8 ? 'tag--mid' : 'tag--low';
  const isMentor = state.mentors.includes(n.id);
  return `
    <div class="card">
      <div class="row-split">
        <b>${n.icon} ${n.name} ${isMentor ? '🎓' : ''}</b>
        <span class="pill">${hearts(lvl)} ${levelName(lvl)}</span>
      </div>
      <div class="muted" style="font-size:11px;margin:6px 0 4px">${n.tag} · ${n.archetype}</div>
      <div class="bar"><span class="bar__icon">🤝</span>
        <div class="bar__track"><div class="bar__fill" style="width:${trustPct}%;background:linear-gradient(90deg,#00b37e,#00e5a0)"></div></div>
        <span class="bar__val">${trustPct}</span>
      </div>
      <div class="row-split mt">
        <span class="li__tag ${riskCls}">⚠ кидок ${betrayP}%</span>
        <span style="display:flex;gap:8px">
          <button class="btn btn--ghost btn--sm" data-act="chat:${n.id}">💬</button>
          <button class="btn btn--ghost btn--sm" data-act="gift:${n.id}">🎁 −2 000₽</button>
        </span>
      </div>
    </div>`;
}

function viewPeople() {
  const met = NPCS.filter(n => state.metNpcs.includes(n.id))
    .sort((a, b) => (state.relationships[b.id]?.level || 0) - (state.relationships[a.id]?.level || 0));
  const avail = NPCS.filter(n => !state.metNpcs.includes(n.id) && state.reputation >= n.rep);
  const locked = NPCS.filter(n => !state.metNpcs.includes(n.id) && state.reputation < n.rep);

  const metHtml = met.length ? met.map(npcCardMet).join('') : '<div class="muted center">Пока никого. Знакомься!</div>';

  const availHtml = avail.map(n => `
    <div class="list-item" data-act="meet:${n.id}">
      <div class="li__icon">${n.icon}</div>
      <div class="li__body">
        <div class="li__title">${n.name}</div>
        <div class="li__meta"><span>${n.tag}</span></div>
      </div>
      <div class="li__right"><span class="pill">Написать</span></div>
    </div>`).join('');

  const nextLocked = locked.sort((a, b) => a.rep - b.rep).slice(0, 3).map(n => `
    <div class="list-item list-item--locked">
      <div class="li__icon">${n.icon}</div>
      <div class="li__body">
        <div class="li__title">${n.name}</div>
        <div class="li__meta"><span>${n.tag}</span><span style="color:var(--danger)">🔒 репутация ${n.rep}+</span></div>
      </div>
    </div>`).join('');

  return `
    <div class="screen__title">👥 Связи</div>
    <div class="screen__sub">Соц. капитал: ${socialCapital()} ⭐ • наставников: ${state.mentors.length} • уважение: ${state.respect}</div>
    ${avail.length ? `<div class="section-label">📨 Хотят познакомиться</div>${availHtml}` : ''}
    <div class="section-label">🤝 В твоём кругу (${met.length})</div>
    ${metHtml}
    ${locked.length ? `<div class="section-label">🔒 Откроются с репутацией</div>${nextLocked}<div class="muted center" style="font-size:11px">…и ещё ${Math.max(0, locked.length - 3)}</div>` : ''}
    <div class="btn-row mt">
      <button class="btn btn--ghost" data-act="socialize">🍻 Сходить в люди (−15⚡)</button>
    </div>
    <div class="muted center mt" style="font-size:11px">Дружба растёт от совместных «тем» и подарков. Доверие снижает риск кидка.</div>
  `;
}

// ============ ЭКРАН: Я ============
function viewMe() {
  const s = state.stats;
  const statBoxes = Object.entries(STAT_INFO).map(([key, info]) => `
    <div class="stat-box">
      <div class="stat-box__icon">${info.icon}</div>
      <div class="stat-box__val">${s[key]}</div>
      <div class="stat-box__name">${info.name}</div>
    </div>`).join('');

  const courses = CONFIG.courses.map(c => {
    const done = state.courses.includes(c.id);
    const canBuy = state.money >= c.price && !done;
    return `
      <div class="list-item ${done ? 'list-item--locked' : ''}" ${canBuy ? `data-act="course:${c.id}"` : ''}>
        <div class="li__icon">${c.icon}</div>
        <div class="li__body">
          <div class="li__title">${c.name} ${done ? '✅' : ''}</div>
          <div class="li__meta"><span>${c.desc}</span></div>
        </div>
        <div class="li__right"><div class="li__pay">${done ? 'Пройден' : fmtMoney(c.price)}</div></div>
      </div>`;
  }).join('');

  const gear = CONFIG.gear.map(g => {
    const owned = !g.consumable && state.gear.includes(g.id);
    const canBuy = state.money >= g.price && !owned;
    return `
      <div class="list-item ${owned ? 'list-item--locked' : ''}" ${canBuy ? `data-act="gear:${g.id}"` : ''}>
        <div class="li__icon">${g.icon}</div>
        <div class="li__body">
          <div class="li__title">${g.name} ${owned ? '✅' : ''}</div>
          <div class="li__meta"><span>${g.desc}</span></div>
        </div>
        <div class="li__right"><div class="li__pay">${owned ? 'Есть' : fmtMoney(g.price)}</div></div>
      </div>`;
  }).join('');

  return `
    <div class="screen__title">${state.avatar} ${state.name}</div>
    <div class="screen__sub">Этап: ${CONFIG.stages.find(s2 => s2.id === state.stage).name} • Комфорт: ${state.comfort}</div>
    <div class="stat-grid">${statBoxes}</div>
    <div class="section-label">🏋️ Саморазвитие <span class="muted" style="text-transform:none;font-weight:400">(1 раз в день)</span></div>
    ${TRAININGS.map(t => {
      const done = state.trainedToday[t.stat];
      const cost = energyCost(t.energy);
      const can = !done && state.energy >= cost;
      return `
        <div class="list-item ${done ? 'list-item--locked' : ''}" ${can ? `data-act="train:${t.stat}"` : ''}>
          <div class="li__icon">${t.icon}</div>
          <div class="li__body">
            <div class="li__title">${t.name} ${done ? '✅' : ''}</div>
            <div class="li__meta"><span>⚡ ${cost}</span><span>${STAT_INFO[t.stat].icon} +1 ${STAT_INFO[t.stat].name.toLowerCase()}</span></div>
          </div>
          <div class="li__right"><div class="li__pay">${done ? 'Сделано' : '+1'}</div></div>
        </div>`;
    }).join('')}
    <div class="card mt">
      <div class="row-split"><span class="muted">Всего заработано</span><b>${fmtMoney(state.totalEarned)}</b></div>
      <div class="row-split mt"><span class="muted">Репутация</span><b>${state.reputation}</b></div>
      <div class="row-split mt"><span class="muted">🤝 Уважение</span><b>${state.respect}</b></div>
      <div class="row-split mt"><span class="muted">⭐ Соц. капитал</span><b>${socialCapital()}</b></div>
      <div class="row-split mt"><span class="muted">🎓 Наставники</span><b>${state.mentors.length}</b></div>
      <div class="row-split mt"><span class="muted">🏢 Бизнесов</span><b>${(state.businesses||[]).length}</b></div>
      <div class="row-split mt"><span class="muted">Достижений</span><b>${state.achievements.length}</b></div>
    </div>
    <div class="section-label">🎓 Обучение</div>
    ${courses}
    <div class="section-label">🛒 Имущество</div>
    ${gear}
    <div class="btn-row mt-lg">
      <button class="btn btn--danger" data-act="reset">🗑️ Начать заново</button>
    </div>
  `;
}

// ============ ЭКРАН: БИЗНЕС ============
function viewBusiness() {
  const owned = state.businesses || [];
  // оценка чистого дохода/день
  let est = 0;
  owned.forEach(b => {
    const biz = BUSINESSES.find(x => x.id === b.id);
    if (biz) est += ((biz.income[0] + biz.income[1]) / 2 - (biz.expense[0] + biz.expense[1]) / 2);
  });
  const marina = state.relationships['marina'];
  const marinaPerk = (marina && marina.level >= 3) ? ' (бухгалтер Марина: −10% расходов ✓)' : '';

  const ownedHtml = owned.length ? owned.map(b => {
    const biz = BUSINESSES.find(x => x.id === b.id);
    if (!biz) return '';
    const net = `${fmtMoney(biz.income[0] - biz.expense[1])}…${fmtMoney(biz.income[1] - biz.expense[0])}`;
    return `<div class="card"><div class="row-split"><b>${biz.icon} ${biz.name}</b><span class="pill">👥 ${biz.staff}</span></div>
      <div class="muted" style="font-size:11px;margin-top:4px">Чистыми/день: ${net} • доход капает во сне</div></div>`;
  }).join('') : '<div class="muted center">Пока нет бизнесов. Открой первый!</div>';

  const visible = BUSINESSES.filter(b => b.reqStage <= state.stage + 1 && !owned.some(o => o.id === b.id));
  const buyHtml = visible.map(b => {
    const npc = npcById(b.npc.id);
    const stageOk = state.stage >= b.reqStage;
    const repOk = state.reputation >= b.reqRep;
    const npcOk = npcLevelOk(b.npc);
    const moneyOk = state.money >= b.startCost;
    const locked = !stageOk || !repOk || !npcOk;
    let why = '';
    if (!stageOk) why = `<span style="color:var(--danger)">🔒 Этап ${b.reqStage}</span>`;
    else if (!repOk) why = `<span style="color:var(--danger)">🔒 Репутация ${b.reqRep}+</span>`;
    else if (!npcOk) why = `<span style="color:var(--danger)">🔒 ${npc.icon}${npc.name} ур.${b.npc.minLevel}</span>`;
    else if (!moneyOk) why = `<span style="color:var(--warn)">Нужно ${fmtMoney(b.startCost)}</span>`;
    return `
      <div class="list-item ${locked ? 'list-item--locked' : ''}" ${(!locked && moneyOk) ? `data-act="biz:${b.id}"` : ''}>
        <div class="li__icon">${b.icon}</div>
        <div class="li__body">
          <div class="li__title">${b.name}</div>
          <div class="li__meta"><span>💰 ${fmtMoney(b.startCost)}</span><span>👥 ${b.staff}</span><span class="muted">${npc.icon}${npc.name}</span></div>
          <div class="li__meta">${why || `<span style="color:var(--accent-2)">Готов к запуску ✓</span>`}</div>
        </div>
        <div class="li__right"><div class="li__pay">+${fmtMoney(b.income[1] - b.expense[0])}/д</div></div>
      </div>`;
  }).join('');

  return `
    <div class="screen__title">🏢 Бизнес</div>
    <div class="screen__sub">Бизнес = пассив каждый день. Доход капает во сне.${marinaPerk}</div>
    <div class="card"><div class="row-split"><span class="muted">Бизнесов</span><b>${owned.length}/20</b></div>
      <div class="row-split mt"><span class="muted">~ Чистыми в день</span><b style="color:var(--accent-2)">${fmtMoney(est)}</b></div></div>
    <div class="section-label">📦 Твои бизнесы</div>
    ${ownedHtml}
    <div class="section-label">🛒 Открыть бизнес</div>
    ${buyHtml || '<div class="muted center">Расти дальше — откроются крупные бизнесы.</div>'}
  `;
}

function buyBusiness(id) {
  const biz = BUSINESSES.find(b => b.id === id);
  if (!biz) return;
  if ((state.businesses || []).some(b => b.id === id)) { toast('Уже есть такой бизнес', 'info'); return; }
  if (state.stage < biz.reqStage) { toast('Рано — нужен этап выше', 'bad'); return; }
  if (state.reputation < biz.reqRep) { toast('Маловато репутации', 'bad'); return; }
  if (!npcLevelOk(biz.npc)) { const n = npcById(biz.npc.id); toast(`Нужна дружба с ${n.name} ур.${biz.npc.minLevel}`, 'bad'); return; }
  if (state.money < biz.startCost) { toast('Не хватает денег 💸', 'bad'); return; }

  const npc = npcById(biz.npc.id);
  showModal({
    icon: biz.icon, title: biz.name,
    text: `Запустить бизнес через ${npc.icon} ${npc.name}?\n\nСтоимость: ${fmtMoney(biz.startCost)}\nСотрудники: ${biz.staff}\nДоход: ${fmtMoney(biz.income[0])}–${fmtMoney(biz.income[1])}/день\nРасходы: ${fmtMoney(biz.expense[0])}–${fmtMoney(biz.expense[1])}/день\n\nДоход начисляется каждое утро.`,
    choices: [
      { label: `🚀 Запустить (−${fmtMoney(biz.startCost)})`, cls: 'btn--gold', onClick: () => {
        addMoney(-biz.startCost);
        state.businesses.push({ id: biz.id, startedDay: state.day });
        addDeal(npc); addTrust(npc, 4);
        addRespect(5);
        registerAction();
        state.achievements.push('biz_' + biz.id);
        toast(`${biz.icon} Бизнес «${biz.name}» открыт! 🎉`, 'good');
        charReact('earn');
        save(); afterAction();
      } },
      { label: 'Передумать', cls: 'btn--ghost' },
    ],
  });
}

// ============ ОБРАБОТКА ДЕЙСТВИЙ ============
function bindScreen() {
  document.querySelectorAll('[data-tab]').forEach(el => {
    if (el.classList.contains('tab')) return;
    el.addEventListener('click', () => setTab(el.dataset.tab));
  });
  document.querySelectorAll('[data-act]').forEach(el => {
    el.addEventListener('click', () => handleAction(el.dataset.act));
  });
}

function handleAction(act) {
  // действия live-service (Часть III)
  if (cityAction(act)) { renderHUD(); checkAchievements(); renderCurrent(); return; }
  const [type, arg] = act.split(':');
  switch (type) {
    case 'job':       doJob(arg); break;
    case 'theme':     doTheme(arg); break;
    case 'meet':      meetNpc(arg); break;
    case 'chat':      chatNpc(arg); break;
    case 'gift':      doGift(arg); break;
    case 'biz':       buyBusiness(arg); break;
    case 'socialize': doSocialize(); break;
    case 'clean':     doClean(); break;
    case 'train':     doTrain(arg); break;
    case 'course':    buyCourse(arg); break;
    case 'gear':      buyGear(arg); break;
    case 'sleep':     doSleep(); break;
    case 'reset':     doReset(); break;
  }
}

// ---- работа ----
function doJob(id) {
  const job = JOBS.find(j => j.id === id);
  const cost = energyCost(job.energy);
  if (state.energy < cost) { toast('Недостаточно энергии 😴', 'bad'); return; }

  spendEnergy(cost);

  // высокий риск: шанс провала (0 ₽)
  let pay = rand(job.pay[0], job.pay[1]);
  let repChange = job.rep;
  let failed = false;
  if (job.risk === 'high') {
    const success = socialSuccess(0.55);
    if (Math.random() > success) {
      pay = job.pay[0]; // минимальный (часто 0)
      repChange = job.repNeg || 0;
      failed = true;
    }
  }
  // интеллектоёмкие работы умножаются на интеллект
  if (['copywriter', 'editor', 'consultant', 'tutor'].includes(id)) {
    pay = Math.round(pay * intellectMultiplier());
  }
  pay = Math.round(pay * districtMult().income); // бонус района

  addMoney(pay);
  addRep(repChange);
  registerAction();
  state.jobsDone = (state.jobsDone || 0) + 1;
  if (!failed) addSxp(30);

  if (pay > 0) toast(`${job.icon} +${fmtMoney(pay)}${repChange ? ` • ⭐${repChange > 0 ? '+' : ''}${repChange}` : ''}`, failed ? 'bad' : 'good');
  else toast(`${job.icon} Не зашло... 0 ₽`, 'bad');

  charReact(pay > 0 && !failed ? 'earn' : 'fail');
  afterAction();
}

// успех темы с учётом дружбы и удачи
function themeSuccess(th) {
  const lvl = th.npc ? (getRel(th.npc.id)?.level || 0) : 0;
  return Math.round(clamp(th.baseSuccess + 2 * Math.max(0, lvl - 1) + state.stats.luck / 20, 5, 99));
}

// ---- тема ----
function doTheme(id) {
  const th = THEMES.find(t => t.id === id);
  if (state.money < th.invest) { toast('Не хватает на вложения 💸', 'bad'); return; }
  const cost = energyCost(th.energy);
  if (state.energy < cost) { toast('Недостаточно энергии 😴', 'bad'); return; }

  const npc = npcById(th.npc.id);
  const success = themeSuccess(th);
  const greed = clamp(th.invest / 200000, 0.2, 0.9);
  const betrayP = Math.round(betrayalChance(npc, greed) * 100);
  const riskLine = betrayP >= 15 ? `\n⚠️ Риск кидка от ${npc.name}: ${betrayP}%` : '';

  showModal({
    icon: th.icon,
    title: th.name,
    text: `${th.desc}\n\nЧерез: ${npc.icon} ${npc.name}\nВложения: ${fmtMoney(th.invest)}\n${th.auto ? `Пассив: +${fmtMoney(th.autoIncome[0])}–${fmtMoney(th.autoIncome[1])}/день` : `Возврат: +${fmtMoney(th.payout[0])}–${fmtMoney(th.payout[1])}`}\nШанс успеха: ${success}%${riskLine}`,
    choices: [
      { label: `🚀 Замутить (−${fmtMoney(th.invest)})`, cls: 'btn--gold', onClick: () => launchTheme(th, cost) },
      { label: 'Передумать', cls: 'btn--ghost' },
    ],
  });
}

function launchTheme(th, cost) {
  const npc = npcById(th.npc.id);
  addMoney(-th.invest);
  spendEnergy(cost);
  registerAction();

  // сделка укрепляет отношения
  addDeal(npc);
  addTrust(npc, 5);
  addAffinity(npc, 2);
  addSxp(150);

  // предательство?
  const greed = clamp(th.invest / 200000, 0.2, 0.9);
  const betrayed = Math.random() < betrayalChance(npc, greed);
  // успех?
  const success = Math.random() * 100 < themeSuccess(th);
  const mult = intellectMultiplier() * mentorIncomeMult() * districtMult().income;

  if (betrayed) {
    addTrust(npc, -25);
    addAffinity(npc, -20);
    const lost = Math.round(th.invest * 0.5);
    toast(`${npc.icon} ${npc.name} кинул на сделке! −${fmtMoney(lost)} 😡`, 'bad');
    showModal({
      icon: '😡', title: 'Тебя кинули!',
      text: `${npc.name}: «${npc.lines.conflict}»\n\nПоловина вложений потеряна. Доверие подорвано.\nПовышай доверие или бери юриста (Иннокентий), чтобы защититься.`,
      choices: [{ label: 'Запомню...', cls: 'btn--danger' }],
    });
    charReact('fail');
    save(); afterAction(); return;
  }

  if (th.auto) {
    if (!state.activeThemes.some(t => t.id === th.id)) state.activeThemes.push({ id: th.id, startedDay: state.day });
    const first = Math.round(rand(th.autoIncome[0], th.autoIncome[1]) * mult);
    addMoney(first); addRep(th.rep);
    toast(`${th.icon} Тема запущена! +${fmtMoney(first)}, дальше пассив`, 'good');
    state.achievements.push('theme_' + th.id);
    charReact('earn');
  } else if (success) {
    const payout = Math.round(rand(th.payout[0], th.payout[1]) * mult);
    addMoney(payout); addRep(th.rep);
    if (!state.doneThemes.includes(th.id)) state.doneThemes.push(th.id);
    toast(`${th.icon} Тема выгорела! +${fmtMoney(payout)}`, 'good');
    charReact('earn');
  } else {
    const payout = Math.round(th.payout[0] * 0.3 * mult);
    addMoney(payout);
    toast(`${th.icon} Не выстрелило... вернул ${fmtMoney(payout)}`, 'bad');
    charReact('fail');
  }
  save();
  afterAction();
}

// ---- знакомство с NPC ----
function meetNpc(id) {
  const npc = npcById(id);
  if (!npc) return;
  if (state.reputation < npc.rep) { toast('Пока тебя не знают 🤷', 'bad'); return; }
  showNpcChat(npc, true);
}

function chatNpc(id) {
  const npc = npcById(id);
  showNpcChat(npc, false);
}

function showNpcChat(npc, firstTime) {
  const lvl = state.relationships[npc.id]?.level || 1;
  let line = npc.lines.meet;
  if (!firstTime) line = lvl >= 3 ? npc.lines.friend : npc.lines.meet;
  const themesList = (npc.themes || []).map(tid => THEMES.find(t => t.id === tid)?.name).filter(Boolean);
  const bizList = (npc.businesses || []).map(bid => BUSINESSES.find(b => b.id === bid)?.name).filter(Boolean);
  const opensText = (themesList.length || bizList.length)
    ? `<div class="muted" style="font-size:11px;margin-top:8px">Открывает: ${[...themesList, ...bizList].slice(0,4).join(', ')}</div>` : '';

  showModal({
    title: `${npc.icon} ${npc.name}`,
    text: '',
    icon: '',
    choices: firstTime
      ? [{ label: '🤝 Познакомиться', cls: 'btn--gold', onClick: () => completeMeet(npc) }, { label: 'Позже', cls: 'btn--ghost' }]
      : [{ label: '🎁 Подарок (−2 000₽)', cls: 'btn--gold', onClick: () => doGift(npc.id) }, { label: 'Ок', cls: 'btn--ghost' }],
  });
  const modal = document.querySelector('.modal');
  const chatWrap = document.createElement('div');
  chatWrap.className = 'chat';
  chatWrap.style.marginBottom = '16px';
  chatWrap.innerHTML = `<div class="chat__name">${npc.tag} · ${npc.archetype}</div><div class="bubble bubble--them">${line}</div>${opensText}`;
  modal.insertBefore(chatWrap, modal.querySelector('.modal__choices'));
}

function completeMeet(npc) {
  if (state.metNpcs.includes(npc.id)) return;
  state.metNpcs.push(npc.id);
  ensureRel(npc);
  if (npc.id === 'dimon') state.goals.metDimon = true;

  if (npc.reward?.money) { addMoney(npc.reward.money); toast(`💰 +${fmtMoney(npc.reward.money)} от ${npc.name}`, 'good'); }
  if (npc.reward?.rep) addRep(npc.reward.rep);
  if (npc.reward?.respect) { addRespect(npc.reward.respect); toast(`🤝 +${npc.reward.respect} уважения`, 'good'); }
  state.achievements.push('met_' + npc.id);

  toast(`🤝 ${npc.name} теперь в твоём кругу!`, 'good');
  save();
  afterAction();
}

// ---- подарок NPC ----
function doGift(id) {
  const npc = npcById(id);
  if (!npc) return;
  if (state.money < 2000) { toast('Не хватает на подарок 💸', 'bad'); return; }
  const cost = energyCost(5);
  if (state.energy < cost) { toast('Нет сил даже на подарок 😴', 'bad'); return; }
  addMoney(-2000);
  spendEnergy(cost);
  addAffinity(npc, 6);
  addTrust(npc, 2);
  registerAction();
  toast(`🎁 ${npc.name} оценил подарок! +симпатия`, 'good');
  save();
  afterAction();
}

// ---- сходить в люди (случайный контакт) ----
function doSocialize() {
  const cost = energyCost(15);
  if (state.energy < cost) { toast('Нет сил на тусовки 😴', 'bad'); return; }
  spendEnergy(cost);
  registerAction();

  const success = socialSuccess(0.6);
  const avail = RANDOM_CONTACTS.filter(c => !state.contacts.includes(c.id));
  if (avail.length && Math.random() < success) {
    const c = avail[rand(0, avail.length - 1)];
    state.contacts.push(c.id);
    addRep(1);
    toast(`${c.icon} Познакомился: ${c.name} (${c.tag}) • ⭐+1`, 'good');
  } else {
    toast('Тусовка не задалась 🤷 Зато развеялся', 'info');
  }
  save();
  afterAction();
}

// ---- уборка ----
function doClean() {
  if (state.mess <= 0) return;
  const cost = energyCost(8);
  if (state.energy < cost) { toast('Нет сил даже носки поднять 😴', 'bad'); return; }
  spendEnergy(cost);
  state.mess = Math.max(0, state.mess - 1);
  state.comfort++;
  registerAction();
  toast(state.mess === 0 ? '🧹 Идеальная чистота! +комфорт' : '🧹 Убрал часть бардака', 'good');
  save();
  afterAction();
}

// ---- саморазвитие ----
function doTrain(stat) {
  const t = TRAININGS.find(x => x.stat === stat);
  if (!t || state.trainedToday[stat]) return;
  const cost = energyCost(t.energy);
  if (state.energy < cost) { toast('Недостаточно энергии 😴', 'bad'); return; }
  spendEnergy(cost);
  addStat(stat, 1);
  state.trainedToday[stat] = true;
  registerAction();
  toast(`${t.icon} ${STAT_INFO[stat].name} +1`, 'good');
  save();
  afterAction();
}

// ---- курсы ----
function buyCourse(id) {
  const c = CONFIG.courses.find(x => x.id === id);
  if (state.money < c.price) { toast('Не хватает денег 💸', 'bad'); return; }
  if (state.courses.includes(id)) return;
  addMoney(-c.price);
  state.courses.push(id);
  addStat(c.stat, c.bonus);
  registerAction();
  toast(`🎓 ${c.name}: +${c.bonus} ${STAT_INFO[c.stat].name.toLowerCase()}`, 'good');
  save();
  afterAction();
}

// ---- имущество ----
function buyGear(id) {
  const g = CONFIG.gear.find(x => x.id === id);
  if (state.money < g.price) { toast('Не хватает денег 💸', 'bad'); return; }
  addMoney(-g.price);
  if (g.consumable) {
    if (g.restore) restoreEnergy(g.restore);
    toast(`${g.icon} ${g.name}: +${g.restore || 0}⚡`, 'good');
  } else {
    state.gear.push(id);
    if (g.id === 'pass') state.hasPass = true;
    toast(`${g.icon} Куплено: ${g.name}`, 'good');
  }
  save();
  afterAction();
}

// ---- сон / новый день ----
function doSleep() {
  showModal({
    icon: '😴', title: 'Лечь спать?',
    text: 'Энергия восстановится до максимума. Активные темы принесут пассивный доход.',
    choices: [
      { label: 'Спокойной ночи 🌙', cls: 'btn--gold', onClick: () => {
        playSleep(() => { nextDay(); liveopsNewDay(); checkAchievements(); renderCurrent(); });
      } },
      { label: 'Ещё дела есть', cls: 'btn--ghost' },
    ],
  });
}

// ---- сброс ----
function doReset() {
  showModal({
    icon: '⚠️', title: 'Начать заново?',
    text: 'Весь прогресс будет удалён. С нуля до вершины — снова?',
    choices: [
      { label: 'Да, обнулиться', cls: 'btn--danger', onClick: () => { localStorage.removeItem(CONFIG.saveKey); location.reload(); } },
      { label: 'Нет', cls: 'btn--ghost' },
    ],
  });
}

// ============ ПОСЛЕ ЛЮБОГО ДЕЙСТВИЯ ============
function afterAction() {
  renderHUD();
  checkGoals();
  checkStage();
  checkAchievements();
  // шанс случайного события
  maybeEvent();
  renderCurrent();
}

// проверка завершения целей первого дня → первая награда
function checkGoals() {
  const g = state.goals;
  const coreDone = g.earn3000 && g.metDimon && g.raisedStat && g.did5actions;
  if (coreDone && !g.firstReward) {
    g.firstReward = true;
    addMoney(2000);
    state.achievements.push('first_day');
    save();
    showModal({
      icon: '🏆', title: 'Первая награда!',
      text: 'Ты выполнил все цели первого дня!\n\n+2 000 ₽ бонус\n🏅 Достижение «Первый шаг»\n\nТы почувствовал вкус. Это только начало.',
      choices: [{ label: 'Дальше — больше 🚀', cls: 'btn--gold' }],
    });
  }
}

// проверка нового этапа
export function checkStage() {
  const newStage = recalcStage();
  renderHUD();
  if (newStage) {
    showModal({
      icon: '🎉', title: `Новый этап: ${newStage.name}!`,
      text: `Доход: ${newStage.income}\n\nОткрылось: ${newStage.perk}`,
      choices: [{ label: 'Я расту 📈', cls: 'btn--gold' }],
    });
    state.achievements.push('stage_' + newStage.id);
    save();
  }
}

// случайное событие
function maybeEvent() {
  // не показываем поверх открытой модалки
  if (!document.getElementById('modalLayer').hidden) return;

  const pool = EVENTS.filter(e =>
    state.stage >= (e.minStage || 1) &&
    !state.seenEvents.includes(e.id));
  if (!pool.length) return;

  const ev = pool[rand(0, pool.length - 1)];
  const baseChance = ev.rare ? rareEventChance() : 0.16;
  if (Math.random() > baseChance) return;

  state.seenEvents.push(ev.id);
  save();
  showEvent(ev);
}

function showEvent(ev) {
  const choices = ev.choices.map(ch => {
    let disabled = false, hint = '';
    if (ch.need?.money && state.money < ch.need.money) { disabled = true; hint = `Нужно ${fmtMoney(ch.need.money)}`; }
    if (ch.need?.energy && state.energy < ch.need.energy) { disabled = true; hint = `Нужно ${ch.need.energy}⚡`; }
    return {
      label: ch.label, cls: 'btn--ghost', disabled, hint,
      onClick: () => resolveEventChoice(ev, ch),
    };
  });
  showModal({ icon: ev.icon, title: ev.title, text: ev.text, choices });
}

function resolveEventChoice(ev, ch) {
  // торг
  if (ch.haggle) {
    const success = socialSuccess(0.45);
    if (Math.random() < success) {
      addMoney(-ch.haggle.target);
      state.comfort++;
      toast(`Сторговался за ${fmtMoney(ch.haggle.target)}! 😎`, 'good');
    } else {
      addMoney(-ch.haggle.price);
      state.comfort++;
      toast(`Не вышло, взял за ${fmtMoney(ch.haggle.price)}`, 'info');
    }
    save(); renderHUD(); renderCurrent(); return;
  }
  // азартная ставка
  if (ch.gamble) {
    addMoney(-ch.gamble.stake);
    const success = socialSuccess(0.35); // удача влияет
    const win = success > Math.random() ? rand(ch.gamble.win[0], ch.gamble.win[1]) : 0;
    if (win > 0) { addMoney(win); toast(`🎰 Иксануло! +${fmtMoney(win)}`, 'good'); }
    else toast('🎰 Слив. Деньги сгорели', 'bad');
    save(); renderHUD(); renderCurrent(); return;
  }
  // обычный эффект
  if (ch.effect) applyEffect(ch.effect);
  if (ch.toast) toast(ch.toast, ch.effect?.money < 0 || ch.effect?.rep < 0 ? 'bad' : 'good');
  checkStage();
  renderHUD(); renderCurrent();
}
