import { escHtml, show, hide } from '../utils/dom.js';

export function renderLexical(lex) {
  hide('lexical-empty');
  show('lexical-results');

  const { tokens, symbolTable, errors, stats } = lex;

  document.getElementById('badge-tokens').textContent = tokens.length;
  const statsHtml = [
    ['Total Tokens', stats.totalTokens],
    ['Keywords', stats.keywords],
    ['Identifiers', stats.identifiers],
    ['Literals', stats.literals],
    ['Operators', stats.operators],
    ['Punctuation', stats.punctuation]
  ].map(([label, val]) => `<div class="stat-card"><div class="stat-val">${val}</div><div class="stat-label">${label}</div></div>`).join('');
  document.getElementById('lex-stats').innerHTML = statsHtml;

  document.getElementById('token-count-label').textContent = `${tokens.length} tokens`;
  const shown = tokens.slice(0, 200);
  document.getElementById('token-tbody').innerHTML = shown.map((t, i) =>
    `<tr><td style="color:var(--text3)">${i + 1}</td>
     <td class="tok-${t.type}">${t.type}</td>
     <td style="color:var(--text)">${escHtml(t.value)}</td>
     <td style="color:var(--text3)">${t.line}</td>
     <td style="color:var(--text3)">${t.col}</td></tr>`
  ).join('') + (tokens.length > 200 ? `<tr><td colspan="5" style="color:var(--text3);text-align:center;padding:10px">... ${tokens.length - 200} more tokens</td></tr>` : '');

  const syms = Object.values(symbolTable);
  document.getElementById('sym-tbody').innerHTML = syms.length ? syms.map(s =>
    `<tr>
      <td style="color:var(--text)">${s.name}</td>
      <td class="kind-${s.kind || 'variable'}">${s.kind || 'identifier'}</td>
      <td style="color:var(--number)">${s.declaredType || '—'}</td>
      <td style="color:var(--text3)">${s.occurrences.length} time(s)</td>
    </tr>`
  ).join('') : '<tr><td colspan="4" style="color:var(--text3);text-align:center;padding:12px">No symbols found</td></tr>';

  if (errors.length) {
    show('lex-errors-card');
    document.getElementById('lex-errors-body').innerHTML = errors.map(e =>
      `<div class="error-item"><span class="error-icon">✗</span><div><div class="error-msg">${escHtml(e.message)}</div><div class="error-loc">Line ${e.line}, Col ${e.col}</div></div></div>`
    ).join('');
  } else {
    hide('lex-errors-card');
  }
}
