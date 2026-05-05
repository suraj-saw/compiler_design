import { escHtml, show, hide } from '../utils/dom.js';

function opClass(op) {
  const map = {
    LABEL: 'LABEL',
    FUNC_BEGIN: 'FUNC_BEGIN',
    FUNC_END: 'FUNC_END',
    ASSIGN: 'ASSIGN',
    CALL: 'CALL',
    RETURN: 'RETURN',
    IF_FALSE: 'IF_FALSE',
    GOTO: 'GOTO',
    PARAM: 'PARAM'
  };
  return `op-${map[op] || 'default'}`;
}

export function renderICG(icg) {
  hide('icg-empty');
  show('icg-results');

  const { tac, quadruples, basicBlocks } = icg;

  document.getElementById('badge-tac').textContent = tac.length;
  document.getElementById('tac-count-label').textContent = `${tac.length} instructions`;

  document.getElementById('tac-tbody').innerHTML = tac.map((instr, i) =>
    `<tr>
      <td style="color:var(--text3)">${i + 1}</td>
      <td class="${opClass(instr.op)}">${instr.op}</td>
      <td style="color:var(--text2)">${escHtml(String(instr.arg1))}</td>
      <td style="color:var(--text2)">${escHtml(String(instr.arg2))}</td>
      <td style="color:var(--accent3)">${escHtml(String(instr.result))}</td>
    </tr>`
  ).join('');

  document.getElementById('quad-tbody').innerHTML = quadruples.map((quad, i) =>
    `<tr>
      <td>${i}</td>
      <td class="${opClass(quad[0])}">${quad[0]}</td>
      <td style="color:var(--text2)">${escHtml(String(quad[1]))}</td>
      <td style="color:var(--text2)">${escHtml(String(quad[2]))}</td>
      <td style="color:var(--accent3)">${escHtml(String(quad[3]))}</td>
    </tr>`
  ).join('');

  document.getElementById('blocks-grid').innerHTML = basicBlocks.map(block =>
    `<div class="block-card">
      <div class="block-header">
        ${block.id}
        ${block.successors.length ? `<span class="block-succs">→ ${block.successors.join(', ')}</span>` : ''}
      </div>
      ${block.instructions.map(instr =>
        `<div class="block-instr">
          <span class="instr-op ${opClass(instr.op)}">${instr.op}</span>
          <span style="color:var(--text3)">${escHtml(String(instr.arg1))} ${escHtml(String(instr.arg2))} → ${escHtml(String(instr.result))}</span>
        </div>`
      ).join('')}
    </div>`
  ).join('');
}
