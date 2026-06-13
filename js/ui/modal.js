// ===== Модальные окна (события, диалоги, награды) =====
const layer = () => document.getElementById('modalLayer');

// options: { icon, title, text, choices:[{label, cls, onClick, disabled, hint}] , dismissable }
export function showModal(options) {
  const l = layer();
  l.hidden = false;
  l.innerHTML = '';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const choicesHtml = (options.choices || []).map((c, i) => {
    const cls = c.cls || 'btn--ghost';
    const dis = c.disabled ? 'disabled' : '';
    const hint = c.hint ? `<div class="muted" style="font-size:11px;margin-top:2px">${c.hint}</div>` : '';
    return `<div><button class="btn ${cls}" data-i="${i}" ${dis}>${c.label}</button>${hint}</div>`;
  }).join('');

  modal.innerHTML = `
    ${options.icon ? `<div class="modal__icon">${options.icon}</div>` : ''}
    ${options.title ? `<div class="modal__title">${options.title}</div>` : ''}
    ${options.text ? `<div class="modal__text">${options.text}</div>` : ''}
    <div class="modal__choices">${choicesHtml}</div>
  `;
  l.appendChild(modal);

  modal.querySelectorAll('button[data-i]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = +btn.dataset.i;
      const choice = options.choices[i];
      if (choice.disabled) return;
      if (choice.onClick) choice.onClick();
      if (!choice.keepOpen) closeModal();
    });
  });

  if (options.dismissable) {
    l.onclick = (e) => { if (e.target === l) closeModal(); };
  } else {
    l.onclick = null;
  }
}

export function closeModal() {
  const l = layer();
  l.hidden = true;
  l.innerHTML = '';
  l.onclick = null;
}
