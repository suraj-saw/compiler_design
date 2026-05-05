import { escHtml, show, hide } from '../utils/dom.js';

export function renderSemantic(sem) {
  hide('semantic-empty');
  show('semantic-results');

  const { errors, warnings, typeMap, declaredSymbols, scopeLog } = sem;

  if (errors.length) {
    show('badge-sem-errs');
    document.getElementById('badge-sem-errs').textContent = `${errors.length} err`;
    show('sem-errors-card');
    document.getElementById('sem-errors-body').innerHTML = errors.map(e =>
      `<div class="error-item"><span class="error-icon">✗</span><div><div class="error-msg">${escHtml(e.message)}</div><div class="error-loc">${e.type || 'SEMANTIC_ERROR'}</div></div></div>`
    ).join('');
  } else {
    hide('sem-errors-card');
    hide('badge-sem-errs');
  }

  if (warnings.length) {
    show('sem-warnings-card');
    document.getElementById('sem-warnings-body').innerHTML = warnings.map(w =>
      `<div class="warning-item"><span class="error-icon">⚡</span><div><div class="error-msg">${escHtml(w.message)}</div><div class="error-loc">${w.type || 'WARNING'}</div></div></div>`
    ).join('');
  } else {
    hide('sem-warnings-card');
  }

  const types = Object.entries(typeMap).filter(([key]) => !key.endsWith('_ret'));
  document.getElementById('type-map-grid').innerHTML = types.length
    ? types.map(([name, type]) =>
      `<div class="type-chip"><span class="chip-name">${escHtml(name)}</span><span class="chip-sep">:</span><span class="chip-type">${escHtml(type)}</span></div>`
    ).join('')
    : '<span style="color:var(--text3)">No type information available</span>';

  document.getElementById('sem-sym-tbody').innerHTML = declaredSymbols.length
    ? declaredSymbols.map(symbol =>
      `<tr>
        <td style="color:var(--text)">${escHtml(symbol.name)}</td>
        <td class="kind-${symbol.kind || 'variable'}">${symbol.kind || 'unknown'}</td>
        <td style="color:var(--number)">${symbol.type || '—'}</td>
        <td style="color:var(--text3);font-size:11px">${escHtml(symbol.scope || 'global')}</td>
      </tr>`
    ).join('')
    : '<tr><td colspan="4" style="color:var(--text3);text-align:center;padding:12px">No declared symbols</td></tr>';

  document.getElementById('scope-log').innerHTML = scopeLog.length
    ? scopeLog.map(entry =>
      `<div class="scope-badge scope-${entry.action}">
        ${entry.action === 'enter' ? '→' : '←'} ${escHtml(entry.name)} <span style="opacity:0.6;font-size:10px">[L${entry.level}]</span>
      </div>`
    ).join('')
    : '<span style="color:var(--text3)">No scope changes detected</span>';
}
