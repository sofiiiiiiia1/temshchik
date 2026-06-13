// ===== Тосты (всплывающие уведомления) =====
const layer = () => document.getElementById('toastLayer');

export function toast(text, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.textContent = text;
  layer().appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
