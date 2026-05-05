const ACE_MODES = {
  c: 'ace/mode/c_cpp',
  java: 'ace/mode/java',
  python: 'ace/mode/python'
};

const ACE_THEMES = {
  dark: 'ace/theme/tomorrow_night_eighties',
  light: 'ace/theme/chrome'
};

function getMode(language) {
  return ACE_MODES[language] || ACE_MODES.c;
}

function getTheme(theme) {
  return ACE_THEMES[theme] || ACE_THEMES.dark;
}

export function createCodeEditor(elementId, language, theme = 'dark') {
  window.ace.config.set('basePath', 'https://cdnjs.cloudflare.com/ajax/libs/ace/1.35.4/');
  window.ace.config.set('modePath', 'https://cdnjs.cloudflare.com/ajax/libs/ace/1.35.4/');
  window.ace.config.set('themePath', 'https://cdnjs.cloudflare.com/ajax/libs/ace/1.35.4/');

  const editor = window.ace.edit(elementId);
  editor.setTheme(getTheme(theme));
  editor.session.setMode(getMode(language));
  editor.session.setTabSize(4);
  editor.session.setUseSoftTabs(true);
  editor.setShowPrintMargin(false);
  editor.setHighlightActiveLine(true);
  editor.setOptions({
    fontFamily: 'JetBrains Mono',
    fontSize: '15px',
    wrap: true,
    showLineNumbers: true,
    enableBasicAutocompletion: true,
    enableLiveAutocompletion: true,
    enableSnippets: true,
    behavioursEnabled: true,
    displayIndentGuides: true
  });

  editor.renderer.setPadding(10);
  editor.renderer.setScrollMargin(8, 8, 0, 0);

  return {
    getValue: () => editor.getValue(),
    setValue: (value) => editor.setValue(value, -1),
    setLanguage: (lang) => editor.session.setMode(getMode(lang)),
    setTheme: (currentTheme) => {
      editor.setTheme(getTheme(currentTheme));
      editor.renderer.updateFull();
    },
    onChange: (handler) => editor.session.on('change', handler),
    focus: () => editor.focus()
  };
}
