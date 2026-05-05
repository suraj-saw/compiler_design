// ============================================================
// LEXICAL ANALYZER
// Performs: Tokenization, Symbol Table Generation, Error Detection
// ============================================================

const TOKEN_DEFS = {
  c: [
    { type: 'PREPROCESSOR', pattern: /^#\s*(include|define|ifdef|ifndef|endif|pragma)\b.*/ },
    { type: 'KEYWORD', pattern: /^(int|float|double|char|void|if|else|for|while|do|return|struct|typedef|switch|case|break|continue|const|unsigned|long|short|static|extern|sizeof|enum|union|goto|default|register|volatile|auto)\b/ },
    { type: 'IDENTIFIER', pattern: /^[a-zA-Z_][a-zA-Z0-9_]*/ },
    { type: 'INVALID_IDENTIFIER', pattern: /^\d+[a-zA-Z_][a-zA-Z0-9_]*/ },
    { type: 'FLOAT_LITERAL', pattern: /^\d+\.\d+([eE][+-]?\d+)?[fF]?/ },
    { type: 'INT_LITERAL', pattern: /^(0x[0-9a-fA-F]+|\d+)/ },
    { type: 'CHAR_LITERAL', pattern: /^'(\\.|[^\\'])+'/ },
    { type: 'STRING_LITERAL', pattern: /^"(\\.|[^\\"])*"/ },
    { type: 'COMMENT', pattern: /^(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/ },
    { type: 'OPERATOR', pattern: /^(->|==|!=|<=|>=|&&|\|\||<<|>>|\+\+|--|[+\-*/%=<>&|^!~])/ },
    { type: 'PUNCTUATION', pattern: /^[(){}\[\];,.]/ },
    { type: 'WHITESPACE', pattern: /^\s+/ },
  ],
  python: [
    { type: 'KEYWORD', pattern: /^(def|class|if|elif|else|for|while|return|import|from|as|in|not|and|or|is|True|False|None|try|except|finally|with|pass|break|continue|lambda|yield|global|nonlocal|del|raise|assert)\b/ },
    { type: 'IDENTIFIER', pattern: /^[a-zA-Z_][a-zA-Z0-9_]*/ },
    { type: 'INVALID_IDENTIFIER', pattern: /^\d+[a-zA-Z_][a-zA-Z0-9_]*/ },
    { type: 'FLOAT_LITERAL', pattern: /^\d+\.\d+/ },
    { type: 'INT_LITERAL', pattern: /^\d+/ },
    { type: 'STRING_LITERAL', pattern: /^("""[\s\S]*?"""|'''[\s\S]*?'''|"(\\.|[^\\"])*"|'(\\.|[^\\'])*')/ },
    { type: 'OPERATOR', pattern: /^(==|!=|<=|>=|->|[+\-*/%=<>&|^!~@])/ },
    { type: 'PUNCTUATION', pattern: /^[(){}\[\]:,.]/ },
    { type: 'WHITESPACE', pattern: /^\s+/ },
    { type: 'COMMENT', pattern: /^#[^\n]*/ },
  ],
  java: [
    { type: 'KEYWORD', pattern: /^(public|private|protected|class|interface|extends|implements|new|this|super|return|if|else|for|while|do|switch|case|break|continue|void|int|float|double|char|boolean|long|short|byte|static|final|abstract|synchronized|try|catch|finally|throw|throws|import|package|enum|instanceof)\b/ },
    { type: 'IDENTIFIER', pattern: /^[a-zA-Z_$][a-zA-Z0-9_$]*/ },
    { type: 'INVALID_IDENTIFIER', pattern: /^\d+[a-zA-Z_$][a-zA-Z0-9_$]*/ },
    { type: 'FLOAT_LITERAL', pattern: /^\d+\.\d+[fFdD]?/ },
    { type: 'INT_LITERAL', pattern: /^(0x[0-9a-fA-F]+|\d+)[lL]?/ },
    { type: 'CHAR_LITERAL', pattern: /^'(\\.|[^\\'])+'/ },
    { type: 'STRING_LITERAL', pattern: /^"(\\.|[^\\"])*"/ },
    { type: 'COMMENT', pattern: /^(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/ },
    { type: 'OPERATOR', pattern: /^(==|!=|<=|>=|&&|\|\||<<|>>|\+\+|--|[+\-*/%=<>&|^!~])/ },
    { type: 'PUNCTUATION', pattern: /^[(){}\[\];,.]/ },
    { type: 'WHITESPACE', pattern: /^\s+/ },
  ]
};

const BUILTIN_FUNCTIONS = {
  c: {
    printf: 'int',
    scanf: 'int',
    malloc: 'void*',
    free: 'void',
    strlen: 'size_t',
    strcpy: 'char*',
    strcmp: 'int',
    fopen: 'FILE*',
    fclose: 'int',
    fprintf: 'int',
    fscanf: 'int',
    exit: 'void',
    abs: 'int',
    sqrt: 'double',
    pow: 'double'
  },
  python: {
    print: 'None',
    input: 'str',
    len: 'int',
    range: 'range'
  },
  java: {
    println: 'void',
    print: 'void',
    printf: 'PrintStream'
  }
};

function lexicalAnalyzer(code, language) {
  const defs = TOKEN_DEFS[language] || TOKEN_DEFS['c'];
  const builtins = BUILTIN_FUNCTIONS[language] || BUILTIN_FUNCTIONS.c;
  const tokens = [];
  const errors = [];
  const symbolTable = {};
  let pos = 0;
  let line = 1;
  let col = 1;
  let remaining = code;

  while (remaining.length > 0) {
    let matched = false;
    for (const def of defs) {
      const match = remaining.match(def.pattern);
      if (match) {
        const value = match[0];
        if (def.type === 'WHITESPACE') {
          const newlines = (value.match(/\n/g) || []).length;
          line += newlines;
          if (newlines > 0) col = value.length - value.lastIndexOf('\n');
          else col += value.length;
        } else if (def.type === 'INVALID_IDENTIFIER') {
          errors.push({ message: `Invalid identifier (${value})`, line, col });
          col += value.length;
        } else if (def.type !== 'COMMENT') {
          const token = { type: def.type, value, line, col, pos };
          tokens.push(token);
          // Build symbol table
          if (def.type === 'IDENTIFIER') {
            if (!symbolTable[value]) {
              symbolTable[value] = { name: value, type: 'IDENTIFIER', occurrences: [], scope: 'global' };
            }
            symbolTable[value].occurrences.push({ line, col });
          }
          col += value.length;
        } else {
          col += value.length;
        }
        pos += value.length;
        remaining = remaining.slice(value.length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      errors.push({ message: `Unexpected character '${remaining[0]}'`, line, col });
      remaining = remaining.slice(1);
      col++;
      pos++;
    }
  }

  // Annotate symbol table with type hints from context
  const typeKeywords = ['int', 'float', 'double', 'char', 'void', 'boolean', 'long', 'short', 'byte', 'def', 'class'];

  // Pass 1: detect function declarations and their parameter lists.
  for (let i = 0; i < tokens.length - 2; i++) {
    const t = tokens[i];
    const nameTok = tokens[i + 1];
    const openParen = tokens[i + 2];

    if (t.type === 'KEYWORD' && typeKeywords.includes(t.value) && nameTok?.type === 'IDENTIFIER' && openParen?.value === '(') {
      if (symbolTable[nameTok.value]) {
        symbolTable[nameTok.value].declaredType = t.value;
        symbolTable[nameTok.value].kind = 'function';
      }

      let j = i + 3;
      while (j < tokens.length && tokens[j].value !== ')') {
        const pt = tokens[j];
        const pn = tokens[j + 1];
        if (pt?.type === 'KEYWORD' && typeKeywords.includes(pt.value) && pn?.type === 'IDENTIFIER' && symbolTable[pn.value]) {
          symbolTable[pn.value].declaredType = pt.value;
          symbolTable[pn.value].kind = 'parameter';
          j += 2;
          continue;
        }
        j++;
      }
    }
  }

  // Pass 2: classify remaining identifiers.
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'IDENTIFIER' && symbolTable[t.value]) {
      const prev = tokens[i - 1];
      const next = tokens[i + 1];

      if (symbolTable[t.value].kind) {
        continue;
      }

      if (prev && prev.type === 'KEYWORD' && typeKeywords.includes(prev.value)) {
        symbolTable[t.value].declaredType = prev.value;
        symbolTable[t.value].kind = next && next.value === '(' ? 'function' : 'variable';
      } else if (next && next.value === '(') {
        if (builtins[t.value]) {
          symbolTable[t.value].kind = 'library function';
          symbolTable[t.value].declaredType = builtins[t.value];
        } else {
          symbolTable[t.value].kind = 'function-call';
        }
      } else {
        symbolTable[t.value].kind = 'variable';
      }
    }
  }

  const stats = {
    totalTokens: tokens.length,
    keywords: tokens.filter(t => t.type === 'KEYWORD').length,
    identifiers: tokens.filter(t => t.type === 'IDENTIFIER').length,
    literals: tokens.filter(t => t.type.includes('LITERAL')).length,
    operators: tokens.filter(t => t.type === 'OPERATOR').length,
    punctuation: tokens.filter(t => t.type === 'PUNCTUATION').length,
  };

  return { tokens, symbolTable, errors, stats };
}

module.exports = { lexicalAnalyzer };
