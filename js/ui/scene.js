// ===== Визуальная сцена: комната + персонаж + беспорядок =====
import { state } from '../state.js';
import { CONFIG } from '../config.js';

// уровень комнаты зависит от этапа прогрессии (с нуля до вершины — и визуально)
function roomTier() {
  if (state.stage >= 6) return 4; // пентхаус
  if (state.stage >= 4) return 3; // квартира
  if (state.stage >= 2) return 2; // студия
  return 1;                       // съёмная комната
}

const TIER_NAME = { 1: 'Съёмная комната', 2: 'Студия', 3: 'Квартира', 4: 'Пентхаус' };

// разбросанные вещи (позиции в %, повороты) — рисуем state.mess штук
const CLOTHES = [
  { x: 52, type: 'sock',  rot: -20 },
  { x: 66, type: 'shirt', rot: 15 },
  { x: 44, type: 'shirt', rot: 40 },
  { x: 88, type: 'can',   rot: 0 },
  { x: 60, type: 'sock',  rot: -35 },
];

export function renderRoom() {
  const tier = roomTier();
  const night = state._sleeping ? 'room--night' : '';
  const mess = Math.min(state.mess || 0, CLOTHES.length);

  const clothesHtml = CLOTHES.slice(0, mess).map((c, i) => `
    <div class="clutter clutter--${c.type}" style="left:${c.x}%; transform:rotate(${c.rot}deg); animation-delay:${i * 0.3}s"></div>
  `).join('');

  // частицы пыли/настроения
  const dust = Array.from({ length: 5 }, (_, i) =>
    `<span class="dust" style="left:${10 + i * 18}%; animation-delay:${i * 1.1}s"></span>`).join('');

  return `
    <div class="room room--tier${tier} ${night}" id="room">
      <div class="room__wall">
        <div class="room__window">
          <div class="room__sky"></div>
          <div class="room__sun"></div>
        </div>
        ${tier >= 3 ? '<div class="room__art">🖼️</div>' : '<div class="room__poster"></div>'}
        ${tier >= 2 ? '<div class="room__shelf"><span>🏆</span><span>📚</span></div>' : ''}
      </div>
      <div class="room__floor"></div>

      <!-- мебель -->
      <div class="furn furn--bed furn--bed-t${tier}">
        <div class="furn__pillow"></div>
      </div>
      ${tier >= 2 ? '<div class="furn furn--lamp">💡</div>' : '<div class="furn furn--bulb"></div>'}
      ${tier >= 3 ? '<div class="furn furn--plant">🪴</div>' : ''}
      ${tier >= 4 ? '<div class="furn furn--gold">💰</div>' : ''}

      <!-- беспорядок -->
      ${clothesHtml}
      ${dust}

      <!-- персонаж: 3D (Three.js) монтируется сюда; CSS-фигура — фолбэк -->
      <div class="stage3d" id="stage3d"></div>
      <div class="char__zzz char__zzz--3d" id="zzz3d">Z<span>z</span><span>z</span></div>

      <!-- табличка локации -->
      <div class="room__label">🏠 ${TIER_NAME[tier]}</div>
    </div>
  `;
}

// ленивое подключение 3D-движка (с фолбэком на CSS-фигуру)
let three = null, threeFailed = false;
function cssCharFallback() {
  return `<div class="char" id="char">
    <div class="char__shadow"></div>
    <div class="char__body">
      <div class="char__head"><span>${state.avatar}</span></div>
      <div class="char__torso"></div>
      <div class="char__legs"><i></i><i></i></div>
    </div>
  </div>`;
}

export async function mountStage() {
  const el = document.getElementById('stage3d');
  if (!el) return;
  if (threeFailed) { el.innerHTML = cssCharFallback(); return; }
  try {
    if (!three) three = await import('./scene3d.js');
    await three.mount(el, state.stage);
  } catch (e) {
    threeFailed = true;
    console.warn('3D недоступен, включаю CSS-персонажа:', e);
    el.innerHTML = cssCharFallback();
  }
}

// реакция персонажа на действие ('earn' | 'fail')
export function charReact(type) {
  if (three && !threeFailed) three.react(type);
}

// проиграть анимацию сна, затем колбэк
export function playSleep(done) {
  state._sleeping = true;
  const room = document.getElementById('room');
  if (room) room.classList.add('room--night');
  const zzz = document.getElementById('zzz3d');
  if (zzz) zzz.classList.add('zzz--active');
  if (three && !threeFailed) three.setSleeping(true);
  else { const c = document.getElementById('char'); if (c) c.classList.add('char--sleep'); }
  setTimeout(() => {
    state._sleeping = false;
    if (three && !threeFailed) three.setSleeping(false);
    done();
  }, 1400);
}
