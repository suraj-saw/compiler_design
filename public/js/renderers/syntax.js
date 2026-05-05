import { escHtml, show, hide } from '../utils/dom.js';

const CHILD_KEYS = ['children', 'body', 'condition', 'consequent', 'alternate', 'params', 'args', 'left', 'right', 'target', 'init', 'update', 'value', 'initializer'];

const AST_ZOOM = {
  scale: 1,
  min: 0.4,
  max: 2.5,
  step: 0.1
};

export function setupSyntaxInteractions() {
  const visualBtn = document.getElementById('ast-view-visual');
  const textBtn = document.getElementById('ast-view-text');
  const visualWrap = document.getElementById('ast-visual-wrap');
  const textWrap = document.getElementById('ast-container');
  const expandAllBtn = document.getElementById('ast-expand-all');
  const zoomInBtn = document.getElementById('ast-zoom-in');
  const zoomOutBtn = document.getElementById('ast-zoom-out');
  const zoomResetBtn = document.getElementById('ast-zoom-reset');

  function setView(view) {
    if (!visualBtn || !textBtn || !visualWrap || !textWrap) return;

    const visualActive = view === 'visual';
    visualWrap.style.display = visualActive ? '' : 'none';
    textWrap.style.display = visualActive ? 'none' : '';
    visualBtn.classList.toggle('active', visualActive);
    textBtn.classList.toggle('active', !visualActive);

    if (visualActive) {
      applyAstZoom(AST_ZOOM.scale);
    }
  }

  if (visualBtn) {
    visualBtn.addEventListener('click', () => setView('visual'));
  }

  if (textBtn) {
    textBtn.addEventListener('click', () => setView('text'));
  }

  setView('visual');

  if (expandAllBtn) {
    expandAllBtn.addEventListener('click', () => {
      setView('text');
      document.querySelectorAll('.ast-children').forEach(el => {
        el.style.display = 'block';
      });
      document.querySelectorAll('.ast-expand').forEach(el => {
        el.textContent = '▼';
      });
    });
  }

  if (zoomInBtn) {
    zoomInBtn.addEventListener('click', () => {
      applyAstZoom(AST_ZOOM.scale + AST_ZOOM.step);
    });
  }

  if (zoomOutBtn) {
    zoomOutBtn.addEventListener('click', () => {
      applyAstZoom(AST_ZOOM.scale - AST_ZOOM.step);
    });
  }

  if (zoomResetBtn) {
    zoomResetBtn.addEventListener('click', () => {
      resetAstZoomToFit();
    });
  }

  if (visualWrap) {
    visualWrap.addEventListener('wheel', event => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const direction = event.deltaY < 0 ? 1 : -1;
      const rect = visualWrap.getBoundingClientRect();
      const anchor = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      };
      applyAstZoom(AST_ZOOM.scale + direction * AST_ZOOM.step, anchor);
    }, { passive: false });
  }
}

export function renderSyntax(parse) {
  hide('syntax-empty');
  show('syntax-results');

  const { ast, errors } = parse;

  if (errors.length) {
    show('badge-syntax-errs');
    document.getElementById('badge-syntax-errs').textContent = `${errors.length} err`;
    show('syntax-errors-card');
    document.getElementById('syntax-errors-body').innerHTML = errors.map(e =>
      `<div class="error-item"><span class="error-icon">✗</span><div><div class="error-msg">${escHtml(e.message)}</div><div class="error-loc">Line ${e.line || '?'}, Col ${e.col || '?'}</div></div></div>`
    ).join('');

    document.getElementById('ast-container').innerHTML = '<div style="color:var(--text3)">AST not generated due to syntax errors.</div>';
    document.getElementById('ast-visual-container').innerHTML = '<div style="padding:18px;color:var(--text3)">AST not generated due to syntax errors.</div>';
    return;
  } else {
    hide('syntax-errors-card');
    hide('badge-syntax-errs');
  }

  document.getElementById('ast-container').innerHTML = renderASTNode(ast);
  document.getElementById('ast-visual-container').innerHTML = renderASTVisual(ast);
  attachASTToggle();
  resetAstZoomToFit();
}

function applyAstZoom(scale, anchor) {
  const clamped = Math.max(AST_ZOOM.min, Math.min(AST_ZOOM.max, scale));
  const previousScale = AST_ZOOM.scale;
  AST_ZOOM.scale = clamped;

  const svg = getAstSvg();
  const wrap = document.getElementById('ast-visual-wrap');
  if (!svg) {
    updateAstZoomLabel();
    return;
  }

  const viewBox = svg.getAttribute('viewBox');
  if (!viewBox) {
    updateAstZoomLabel();
    return;
  }

  const parts = viewBox.split(/\s+/).map(Number);
  if (parts.length < 4 || !Number.isFinite(parts[2]) || !Number.isFinite(parts[3])) {
    updateAstZoomLabel();
    return;
  }

  const baseWidth = parts[2];
  const baseHeight = parts[3];

  let centerX = 0;
  let centerY = 0;
  if (wrap && previousScale) {
    if (anchor && Number.isFinite(anchor.x) && Number.isFinite(anchor.y)) {
      centerX = (wrap.scrollLeft + anchor.x) / previousScale;
      centerY = (wrap.scrollTop + anchor.y) / previousScale;
    } else {
      centerX = (wrap.scrollLeft + wrap.clientWidth / 2) / previousScale;
      centerY = (wrap.scrollTop + wrap.clientHeight / 2) / previousScale;
    }
  }

  svg.style.width = `${baseWidth * AST_ZOOM.scale}px`;
  svg.style.height = `${baseHeight * AST_ZOOM.scale}px`;

  if (wrap && previousScale) {
    const targetX = anchor && Number.isFinite(anchor.x) ? anchor.x : wrap.clientWidth / 2;
    const targetY = anchor && Number.isFinite(anchor.y) ? anchor.y : wrap.clientHeight / 2;
    wrap.scrollLeft = Math.max(0, centerX * AST_ZOOM.scale - targetX);
    wrap.scrollTop = Math.max(0, centerY * AST_ZOOM.scale - targetY);
  }
  updateAstZoomLabel();
}

function resetAstZoomToFit() {
  const wrap = document.getElementById('ast-visual-wrap');
  const svg = getAstSvg();
  if (!wrap || !svg) {
    AST_ZOOM.scale = 1;
    updateAstZoomLabel();
    return;
  }

  const viewBox = svg.getAttribute('viewBox');
  if (!viewBox) {
    AST_ZOOM.scale = 1;
    updateAstZoomLabel();
    return;
  }

  const parts = viewBox.split(/\s+/).map(Number);
  if (parts.length < 4 || !Number.isFinite(parts[2])) {
    AST_ZOOM.scale = 1;
    updateAstZoomLabel();
    return;
  }

  const availableWidth = Math.max(1, wrap.clientWidth - 20);
  const fitScale = Math.min(1, availableWidth / parts[2]);
  applyAstZoom(fitScale);
}

function updateAstZoomLabel() {
  const label = document.getElementById('ast-zoom-label');
  if (label) {
    label.textContent = `${Math.round(AST_ZOOM.scale * 100)}%`;
  }
}

function getAstSvg() {
  return document.querySelector('#ast-visual-container .ast-svg');
}

function renderASTNode(node) {
  if (!node || typeof node !== 'object') {
    return `<span style="color:var(--string)">${escHtml(String(node))}</span>`;
  }

  const { type, ...rest } = node;
  const id = `ast-${Math.random().toString(36).slice(2, 8)}`;
  const children = CHILD_KEYS.flatMap(key => {
    if (!rest[key]) return [];
    const value = rest[key];
    if (Array.isArray(value)) {
      return value.filter(v => v && typeof v === 'object').map(v => ({ key, node: v }));
    }
    if (typeof value === 'object') return [{ key, node: value }];
    return [];
  });

  const attrs = Object.entries(rest).filter(([key, value]) => {
    return typeof value !== 'object' && value !== null && value !== undefined && !CHILD_KEYS.includes(key);
  });

  let html = '<div class="ast-node">';
  if (children.length) html += `<span class="ast-expand" data-target="${id}">▶</span>`;
  else html += '<span style="display:inline-block;width:14px"></span>';

  html += `<span class="ast-node-type">${escHtml(type || 'Node')}</span>`;
  attrs.forEach(([key, value]) => {
    html += ` <span class="ast-node-attr">${key}=</span><span class="ast-node-val">${escHtml(String(value))}</span>`;
  });

  if (children.length) {
    html += `<div class="ast-children" id="${id}" style="display:none">`;
    children.forEach(({ key, node: child }) => {
      html += `<div><span style="color:var(--text3);font-size:11px">${key}: </span>${renderASTNode(child)}</div>`;
    });
    html += '</div>';
  }

  html += '</div>';
  return html;
}

function attachASTToggle() {
  document.querySelectorAll('.ast-expand').forEach(el => {
    el.addEventListener('click', function onToggle() {
      const target = document.getElementById(this.dataset.target);
      if (!target) return;

      const open = target.style.display !== 'none';
      target.style.display = open ? 'none' : 'block';
      this.textContent = open ? '▶' : '▼';
    });
  });
}

function renderASTVisual(ast) {
  if (!ast || typeof ast !== 'object') {
    return '<div style="padding:20px;color:var(--text3)">No AST available</div>';
  }

  const visualRoot = pickVisualRoot(ast);
  const tree = toVisualNode(visualRoot);
  if (!tree) {
    return '<div style="padding:20px;color:var(--text3)">No AST available</div>';
  }

  const layoutState = { maxDepth: 0 };
  computeSubtreeLayout(tree, 0, layoutState);
  applyLayoutPositions(tree, 0, 0);

  const nodeRadius = 24;
  const marginX = 36;
  const marginY = 32;
  const width = Math.max(560, tree.subtreeWidth + marginX * 2);
  const height = Math.max(300, layoutState.maxDepth * 110 + marginY * 2 + nodeRadius * 2);

  const edges = [];
  const nodes = [];
  collectSvgElements(tree, edges, nodes, marginX, marginY, nodeRadius);

  return `
    <svg class="ast-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet">
      ${edges.join('')}
      ${nodes.join('')}
    </svg>
  `;
}

function toVisualNode(node) {
  if (!node || typeof node !== 'object') return null;

  const children = CHILD_KEYS.flatMap(key => {
    const value = node[key];
    if (!value) return [];
    if (Array.isArray(value)) return value.filter(v => v && typeof v === 'object');
    if (typeof value === 'object') return [value];
    return [];
  }).map(toVisualNode).filter(Boolean);

  return {
    label: getNodeLabel(node),
    sub: '',
    children,
    x: 0,
    y: 0,
    depth: 0,
    labelWidth: 0,
    subtreeWidth: 0
  };
}

function pickVisualRoot(ast) {
  let node = ast;

  if (node?.type === 'Program' && Array.isArray(node.children) && node.children.length === 1) {
    node = node.children[0];
  }

  if (node?.type === 'AssignmentStatement' && node.value) {
    node = node.value;
  }

  return node;
}

function getNodeLabel(node) {
  if (node.type === 'BinaryExpression') return String(node.operator || 'op');
  if (node.type === 'Identifier') return String(node.name || 'id');
  if (node.type === 'Literal') return String(node.value || 'lit');
  if (node.type === 'AssignmentStatement') return '=';
  if (node.type === 'FunctionCall') return String(node.name || 'call');
  return String(node.type || 'Node').replace(/Statement|Declaration|Expression/g, '');
}

function computeSubtreeLayout(node, depth, state) {
  const gap = 28;
  node.depth = depth;
  state.maxDepth = Math.max(state.maxDepth, depth);

  const label = String(node.label || '');
  node.labelWidth = Math.max(70, Math.min(220, label.length * 9 + 30));

  if (!node.children.length) {
    node.subtreeWidth = node.labelWidth;
    return node.subtreeWidth;
  }

  const childWidths = node.children.map(child => computeSubtreeLayout(child, depth + 1, state));
  const childrenWidth = childWidths.reduce((sum, w) => sum + w, 0) + gap * (childWidths.length - 1);
  node.subtreeWidth = Math.max(node.labelWidth, childrenWidth);
  return node.subtreeWidth;
}

function applyLayoutPositions(node, left, depth) {
  const gap = 28;
  node.y = depth * 110;

  if (!node.children.length) {
    node.x = left + node.subtreeWidth / 2;
    return;
  }

  const totalChildrenWidth = node.children.reduce((sum, child) => sum + child.subtreeWidth, 0) + gap * (node.children.length - 1);
  let childLeft = left + (node.subtreeWidth - totalChildrenWidth) / 2;

  node.children.forEach(child => {
    applyLayoutPositions(child, childLeft, depth + 1);
    childLeft += child.subtreeWidth + gap;
  });

  const first = node.children[0];
  const last = node.children[node.children.length - 1];
  node.x = (first.x + last.x) / 2;
}

function collectSvgElements(node, edges, nodes, marginX, marginY, radius) {
  const x = node.x + marginX + radius;
  const y = node.y + marginY + radius;

  node.children.forEach(child => {
    const cx = child.x + marginX + radius;
    const cy = child.y + marginY + radius;
    edges.push(`<line class="ast-edge" x1="${x}" y1="${y}" x2="${cx}" y2="${cy}" />`);
    collectSvgElements(child, edges, nodes, marginX, marginY, radius);
  });

  const safeLabel = escHtml(node.label);
  const safeSub = escHtml(node.sub);
  const fontSize = getLabelFontSize(node.label);
  const displayLabel = trimLabel(node.label);
  nodes.push(`
    <g>
      <circle class="ast-vnode" cx="${x}" cy="${y}" r="${radius}" />
      <text class="ast-vlabel" x="${x}" y="${y}" font-size="${fontSize}">${escHtml(displayLabel)}</text>
      <title>${safeLabel}</title>
      ${safeSub ? `<text class="ast-vsub" x="${x}" y="${y + radius + 16}">${safeSub}</text>` : ''}
    </g>
  `);
}

function getLabelFontSize(label) {
  const length = String(label || '').length;
  if (length > 14) return 12;
  if (length > 10) return 14;
  return 16;
}

function trimLabel(label) {
  const text = String(label || '');
  if (text.length <= 12) return text;
  return `${text.slice(0, 10)}…`;
}
