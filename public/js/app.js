import { SAMPLES } from './constants/samples.js';
import { createCodeEditor } from './editor/codeEditor.js';
import { renderLexical } from './renderers/lexical.js';
import { renderSyntax, setupSyntaxInteractions } from './renderers/syntax.js';
import { renderSemantic } from './renderers/semantic.js';
import { renderICG } from './renderers/icg.js';

const STORAGE_THEME_KEY = 'compilerviz-theme';

function getPreferredTheme() {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

const state = {
  currentLang: 'c',
  analysisResult: null,
  theme: getPreferredTheme()
};

const editor = createCodeEditor('code-editor', state.currentLang, state.theme);
setupSyntaxInteractions();

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  editor.setTheme(theme);
  localStorage.setItem(STORAGE_THEME_KEY, theme);

  const button = document.getElementById('theme-toggle');
  if (button) {
    button.textContent = `Theme: ${theme === 'dark' ? 'Dark' : 'Light'}`;
  }
}

function wireThemeToggle() {
  const button = document.getElementById('theme-toggle');
  if (!button) return;

  button.addEventListener('click', () => {
    const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
  });
}

function updateLineCount() {
  const lineCount = editor.getValue().split('\n').length;
  document.getElementById('line-count').textContent = `${lineCount} line${lineCount !== 1 ? 's' : ''}`;
}

function resetResults() {
  ['lexical', 'syntax', 'semantic', 'icg'].forEach(phase => {
    document.getElementById(`${phase}-empty`).style.display = '';
    document.getElementById(`${phase}-results`).style.display = 'none';
  });

  document.getElementById('badge-tokens').textContent = '-';
  document.getElementById('badge-tac').textContent = '-';
  document.getElementById('badge-syntax-errs').style.display = 'none';
  document.getElementById('badge-sem-errs').style.display = 'none';
}

function renderAll(data) {
  renderLexical(data.lexResult);
  renderSyntax(data.parseResult);
  renderSemantic(data.semResult);
  renderICG(data.icgResult);
}

function wireLanguageButtons() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lang-btn').forEach(other => other.classList.remove('active'));
      btn.classList.add('active');

      state.currentLang = btn.dataset.lang;
      editor.setLanguage(state.currentLang);
      editor.setValue(SAMPLES[state.currentLang].factorial);
      updateLineCount();
      resetResults();
    });
  });
}

function wireSampleButtons() {
  ['factorial', 'fibonacci', 'class', 'errors'].forEach(key => {
    const button = document.getElementById(`sample-${key}`);
    if (!button) return;

    button.addEventListener('click', () => {
      editor.setValue(SAMPLES[state.currentLang][key]);
      updateLineCount();
      resetResults();
    });
  });
}

function wireTabs() {
  document.querySelectorAll('.phase-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.phase-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.phase-pane').forEach(pane => pane.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`pane-${tab.dataset.pane}`).classList.add('active');
    });
  });
}

function setAnalyzeButtonLoading(loading) {
  const button = document.getElementById('analyze-btn');
  if (!button) return;

  if (loading) {
    button.classList.add('loading');
    button.innerHTML = '<div class="spinner"></div> Analyzing...';
    return;
  }

  button.classList.remove('loading');
  button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"/></svg> Analyze Code';
}

function wireAnalyze() {
  const button = document.getElementById('analyze-btn');
  if (!button) return;

  button.addEventListener('click', async () => {
    const code = editor.getValue().trim();
    if (!code) return;

    setAnalyzeButtonLoading(true);
    try {
      const response = await fetch('/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language: state.currentLang })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      state.analysisResult = data;
      renderAll(data);
    } catch (error) {
      alert(`Analysis error: ${error.message}`);
    } finally {
      setAnalyzeButtonLoading(false);
    }
  });
}

function init() {
  applyTheme(state.theme);

  wireLanguageButtons();
  wireSampleButtons();
  wireTabs();
  wireThemeToggle();
  wireAnalyze();

  editor.onChange(updateLineCount);
  editor.setValue(SAMPLES.c.factorial);
  updateLineCount();
  resetResults();
  editor.focus();
}

init();
