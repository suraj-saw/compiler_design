export function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function show(elementId) {
  const el = document.getElementById(elementId);
  if (el) el.style.display = '';
}

export function hide(elementId) {
  const el = document.getElementById(elementId);
  if (el) el.style.display = 'none';
}
