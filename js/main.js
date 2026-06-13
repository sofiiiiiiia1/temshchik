// ===== ТЕМЩИК — точка входа =====
import { CONFIG, STAT_INFO } from './config.js';
import { state, newGame, load, hasSave } from './state.js';
import { setTab, renderCurrent } from './ui/render.js';
import { showModal } from './ui/modal.js';
import { loadLiveData, applyCosmetics, checkAchievements } from './liveops.js';

const screen = () => document.getElementById('screen');

// часы статус-бара
function tickClock() {
  const d = new Date();
  document.getElementById('sbTime').textContent =
    `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}
setInterval(tickClock, 10000); tickClock();

// ---------- сплэш ----------
function showSplash() {
  document.getElementById('hud').hidden = true;
  document.getElementById('tabbar').hidden = true;
  screen().innerHTML = `
    <div class="splash">
      <div class="splash__art">🏙️</div>
      <div class="splash__logo">ТЕМЩИК</div>
      <div class="splash__slogan">С нуля до вершины.</div>
      <div class="btn-row" style="width:100%;max-width:300px">
        <button class="btn btn--gold" id="btnNew">🚀 Новая игра</button>
        ${hasSave() ? '<button class="btn btn--ghost" id="btnContinue">▶️ Продолжить</button>' : ''}
      </div>
      <div class="muted mt-lg" style="font-size:11px;max-width:280px">
        Симулятор жизни про путь к успеху. Все способы заработка легальны.
      </div>
    </div>`;
  document.getElementById('btnNew').onclick = showCreation;
  const cont = document.getElementById('btnContinue');
  if (cont) cont.onclick = startGame;
}

// ---------- создание персонажа ----------
const AVATARS = ['🧑', '👨', '👩', '🧔', '👱‍♀️', '👨‍🦱', '👩‍🦰', '🧑‍🦲'];
let creation = {
  name: '',
  avatar: '🧑',
  stats: { charisma: 5, intellect: 5, luck: 5, discipline: 5 },
};

function pointsLeft() {
  const used = Object.values(creation.stats).reduce((a, b) => a + b, 0)
    - CONFIG.charCreation.baseStat * 4;
  return CONFIG.charCreation.pointsToSpend - used;
}

function showCreation() {
  creation = { name: '', avatar: '🧑', stats: { charisma: 5, intellect: 5, luck: 5, discipline: 5 } };
  renderCreation();
}

function renderCreation() {
  const left = pointsLeft();
  const avatarChips = AVATARS.map(a =>
    `<button class="chip ${creation.avatar === a ? 'chip--active' : ''}" data-av="${a}">${a}</button>`).join('');

  const statLines = Object.entries(STAT_INFO).map(([key, info]) => {
    const v = creation.stats[key];
    return `
      <div class="statline">
        <div class="statline__name">${info.icon} ${info.name}<small>${info.desc}</small></div>
        <div class="stepper">
          <button data-dec="${key}" ${v <= CONFIG.charCreation.minStat ? 'disabled' : ''}>−</button>
          <span class="stepper__val">${v}</span>
          <button data-inc="${key}" ${(left <= 0 || v >= CONFIG.charCreation.maxStat) ? 'disabled' : ''}>+</button>
        </div>
      </div>`;
  }).join('');

  screen().innerHTML = `
    <div class="screen__title">Создание темщика</div>
    <div class="screen__sub">Кто ты и с чем начинаешь путь?</div>

    <div class="field">
      <label class="field__label">Имя</label>
      <input class="input" id="nameInput" maxlength="16" placeholder="Например: Артём" value="${creation.name}">
    </div>

    <div class="field">
      <label class="field__label">Аватар</label>
      <div class="chip-row">${avatarChips}</div>
    </div>

    <div class="field">
      <label class="field__label">Характеристики</label>
      ${statLines}
      <div class="points-left">Осталось очков: ${left}</div>
    </div>

    <div class="btn-row">
      <button class="btn btn--gold" id="btnStart" ${left !== 0 ? 'disabled' : ''}>
        ${left !== 0 ? `Распредели ещё ${left} очк.` : '✅ В путь!'}
      </button>
      <button class="btn btn--ghost" id="btnBack">← Назад</button>
    </div>
  `;

  // привязка
  document.getElementById('nameInput').addEventListener('input', e => { creation.name = e.target.value; });
  document.querySelectorAll('[data-av]').forEach(b =>
    b.onclick = () => { creation.avatar = b.dataset.av; renderCreation(); });
  document.querySelectorAll('[data-inc]').forEach(b =>
    b.onclick = () => { if (pointsLeft() > 0) { creation.stats[b.dataset.inc]++; renderCreation(); } });
  document.querySelectorAll('[data-dec]').forEach(b =>
    b.onclick = () => { if (creation.stats[b.dataset.dec] > CONFIG.charCreation.minStat) { creation.stats[b.dataset.dec]--; renderCreation(); } });
  document.getElementById('btnBack').onclick = showSplash;
  document.getElementById('btnStart').onclick = () => {
    if (pointsLeft() !== 0) return;
    newGame({
      name: creation.name.trim() || 'Темщик',
      avatar: creation.avatar,
      stats: creation.stats,
    });
    startGame();
    showWelcome();
  };
}

// приветственное окно (первый дофамин)
function showWelcome() {
  showModal({
    icon: '🛏️', title: 'День 1',
    text: `Ты просыпаешься в съёмной комнате.\n\nВ кармане ${CONFIG.start.money} ₽. На телефоне три уведомления.\n\nС нуля до вершины — погнали.`,
    choices: [{ label: 'Посмотреть телефон 📲', cls: 'btn--gold' }],
  });
}

// ---------- старт игры ----------
function startGame() {
  if (!state) {
    const loaded = load();
    if (!loaded) { showSplash(); return; }
  }
  document.getElementById('hud').hidden = false;
  document.getElementById('tabbar').hidden = false;
  bindTabs();
  setTab('home');
  // загрузка данных live-service (Часть III) + применение косметики
  loadLiveData().then(() => {
    applyCosmetics();
    checkAchievements();
    renderCurrent();
  });
}

function bindTabs() {
  document.querySelectorAll('.tab').forEach(t =>
    t.onclick = () => setTab(t.dataset.tab));
}

// ---------- запуск ----------
showSplash();
