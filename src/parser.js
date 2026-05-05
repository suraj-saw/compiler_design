// ============================================================
// SYNTAX ANALYZER
// Builds AST, detects parse errors, checks grammar rules
// ============================================================

function syntaxAnalyzer(tokens, language) {
  const errors = [];
  const warnings = [];
  const OPERATOR_PRECEDENCE = {
    '||': 1,
    '&&': 2,
    '==': 3,
    '!=': 3,
    '<': 4,
    '<=': 4,
    '>': 4,
    '>=': 4,
    '+': 5,
    '-': 5,
    '*': 6,
    '/': 6,
    '%': 6
  };

  // Filter out non-essential tokens
  const filtered = tokens.filter(t => !['WHITESPACE', 'COMMENT'].includes(t.type));
  const requiresSemicolon = ['c', 'java'].includes(language);

  let pos = 0;
  const peek = () => filtered[pos] || { type: 'EOF', value: 'EOF' };
  const consume = () => filtered[pos++] || { type: 'EOF', value: 'EOF' };
  const expect = (val) => {
    const t = peek();
    if (t.value === val) { consume(); return t; }
    errors.push({ message: `Expected '${val}' but found '${t.value}'`, line: t.line, col: t.col });
    return null;
  };

  // Build a simplified but realistic AST
  function parseProgram() {
    const node = { type: 'Program', children: [], line: 1 };
    while (peek().type !== 'EOF') {
      const child = parseTopLevel();
      if (child) node.children.push(child);
      else break;
    }
    return node;
  }

  function parseTopLevel() {
    const t = peek();
    if (t.type === 'PREPROCESSOR') {
      return { type: 'Preprocessor', value: consume().value };
    }
    if (t.type === 'KEYWORD' && t.value === 'class') {
      return parseClass();
    }
    if (t.type === 'KEYWORD' && t.value === 'def') {
      return parsePythonFunc();
    }
    if (t.type === 'KEYWORD' && ['import', 'from'].includes(t.value)) {
      return parseImport();
    }
    // Try to detect function or variable declaration
    const saved = pos;
    const decl = parseDeclaration();
    if (decl) return decl;
    pos = saved;
    // skip unknown token to avoid infinite loop
    const tok = consume();
    errors.push({ message: `Unexpected token '${tok.value}'`, line: tok.line, col: tok.col });
    return { type: 'Unknown', value: tok.value, line: tok.line };
  }

  function parseImport() {
    const t = consume();
    const node = { type: 'ImportDeclaration', keyword: t.value, modules: [] };
    while (peek().type !== 'EOF' && peek().value !== '\n' && peek().type !== 'PUNCTUATION') {
      node.modules.push(consume().value);
    }
    return node;
  }

  function parseClass() {
    const keyword = consume(); // class
    const name = consume();
    const node = { type: 'ClassDeclaration', name: name.value, body: [], line: keyword.line };
    // skip extends/implements
    while (peek().value !== '{' && peek().value !== ':' && peek().type !== 'EOF') consume();
    if (peek().value === '{' || peek().value === ':') {
      consume(); // { or :
      while (peek().value !== '}' && peek().type !== 'EOF') {
        const mem = parseDeclaration();
        if (mem) node.body.push(mem);
        else { consume(); }
      }
      if (peek().value === '}') consume();
    }
    return node;
  }

  function parsePythonFunc() {
    const keyword = consume(); // def
    const name = consume();
    const node = { type: 'FunctionDeclaration', name: name.value, params: [], body: [], line: keyword.line };
    if (peek().value === '(') {
      consume();
      while (peek().value !== ')' && peek().type !== 'EOF') {
        if (peek().type === 'IDENTIFIER') node.params.push({ name: consume().value, paramType: 'any' });
        else consume();
      }
      if (peek().value === ')') consume();
    }
    if (peek().value === ':') consume();
    return node;
  }

  function parseDeclaration() {
    const t = peek();
    // Java/C style: type name ...
    if (t.type === 'KEYWORD' && isTypeKeyword(t.value)) {
      const typeToken = consume();
      if (peek().type !== 'IDENTIFIER') return null;
      const name = consume();
      // Function
      if (peek().value === '(') {
        const node = { type: 'FunctionDeclaration', returnType: typeToken.value, name: name.value, params: [], body: [], line: typeToken.line };
        consume(); // (
        while (peek().value !== ')' && peek().type !== 'EOF') {
          if (isTypeKeyword(peek().value) || peek().type === 'KEYWORD') {
            const pt = consume().value;
            const pn = peek().type === 'IDENTIFIER' ? consume().value : '?';
            node.params.push({ paramType: pt, name: pn });
          } else if (peek().value === ',') consume();
          else consume();
        }
        if (peek().value === ')') consume();
        // body
        if (peek().value === '{') {
          node.body = parseBlock();
        } else if (peek().value === ';') {
          consume();
        }
        return node;
      }
      // Variable
      const node = { type: 'VariableDeclaration', varType: typeToken.value, name: name.value, line: typeToken.line };
      if (peek().value === '=') {
        consume();
        node.initializer = parseExpression();
      }
      consumeStatementSemicolon(name, 'declaration');
      return node;
    }
    // Assignment or expression statement
    if (t.type === 'IDENTIFIER') {
      const name = consume();
      if (peek().value === '=') {
        consume();
        const val = parseExpression();
        consumeStatementSemicolon(name, 'assignment');
        return {
          type: 'AssignmentStatement',
          target: { type: 'Identifier', name: name.value, line: name.line },
          value: val,
          line: name.line
        };
      }
      if (peek().value === '(') {
        const node = { type: 'FunctionCall', name: name.value, args: [], line: name.line };
        consume();
        while (peek().value !== ')' && peek().type !== 'EOF') {
          node.args.push(parseExpression());
          if (peek().value === ',') consume();
        }
        if (peek().value === ')') consume();
        consumeStatementSemicolon(name, 'function call');
        return node;
      }
    }
    if (t.type === 'KEYWORD' && t.value === 'if') return parseIf();
    if (t.type === 'KEYWORD' && t.value === 'for') return parseFor();
    if (t.type === 'KEYWORD' && t.value === 'while') return parseWhile();
    if (t.type === 'KEYWORD' && t.value === 'return') return parseReturn();
    return null;
  }

  function parseBlock() {
    const stmts = [];
    if (peek().value === '{') consume();
    while (peek().value !== '}' && peek().type !== 'EOF') {
      const s = parseDeclaration();
      if (s) stmts.push(s);
      else consume();
    }
    if (peek().value === '}') consume();
    return stmts;
  }

  function parseIf() {
    const kw = consume();
    const node = { type: 'IfStatement', condition: null, consequent: [], alternate: [], line: kw.line };
    if (peek().value === '(') { consume(); node.condition = parseExpression(); if (peek().value === ')') consume(); }
    node.consequent = parseBlock();
    if (peek().value === 'else') { consume(); node.alternate = parseBlock(); }
    return node;
  }

  function parseFor() {
    const kw = consume();
    const node = { type: 'ForStatement', init: null, condition: null, update: null, body: [], line: kw.line };
    if (peek().value === '(') consume();
    node.init = parseExpression(); if (peek().value === ';') consume();
    node.condition = parseExpression(); if (peek().value === ';') consume();
    node.update = parseExpression(); if (peek().value === ')') consume();
    node.body = parseBlock();
    return node;
  }

  function parseWhile() {
    const kw = consume();
    const node = { type: 'WhileStatement', condition: null, body: [], line: kw.line };
    if (peek().value === '(') { consume(); node.condition = parseExpression(); if (peek().value === ')') consume(); }
    node.body = parseBlock();
    return node;
  }

  function parseReturn() {
    const kw = consume();
    const node = { type: 'ReturnStatement', value: null, line: kw.line };
    if (peek().value !== ';' && peek().type !== 'EOF') node.value = parseExpression();
    consumeStatementSemicolon(kw, 'return');
    return node;
  }

  function consumeStatementSemicolon(token, context) {
    if (!requiresSemicolon) {
      if (peek().value === ';') consume();
      return;
    }

    if (peek().value === ';') {
      consume();
      return;
    }

    const loc = token || peek();
    // If the next token starts on a new line or a block end, avoid eating it.
    if (token && peek().line > token.line || peek().value === '}' || peek().type === 'EOF') {
      errors.push({ message: `Missing ';' after ${context}`, line: loc.line, col: loc.col });
      return;
    }

    // Same-line recovery: consume until semicolon to avoid cascaded errors.
    while (peek().type !== 'EOF' && peek().value !== ';' && peek().value !== '}') {
      consume();
    }
    if (peek().value === ';') {
      consume();
    }

    errors.push({ message: `Missing ';' after ${context}`, line: loc.line, col: loc.col });
  }

  function parseExpression(minPrec = 0) {
    let left = parsePrimary();

    while (peek().type === 'OPERATOR') {
      const opTok = peek();
      const prec = OPERATOR_PRECEDENCE[opTok.value];

      // This parser currently supports only listed binary operators.
      // Treat unsupported operators (e.g. '~') as syntax errors.
      if (prec === undefined) {
        errors.push({ message: `Unexpected token '${opTok.value}' in expression`, line: opTok.line, col: opTok.col });
        consume();
        recoverExpression();
        return { type: 'InvalidExpression', operator: opTok.value };
      }

      if (prec < minPrec) break;

      consume();
      const right = parseExpression(prec + 1);
      left = { type: 'BinaryExpression', operator: opTok.value, left, right };
    }

    return left;
  }

  function recoverExpression() {
    while (peek().type !== 'EOF' && ![';', ')', '}', ','].includes(peek().value)) {
      consume();
    }
  }

  function parsePrimary() {
    const t = peek();
    if (t.type === 'INT_LITERAL' || t.type === 'FLOAT_LITERAL' || t.type === 'STRING_LITERAL' || t.type === 'CHAR_LITERAL') {
      consume();
      return { type: 'Literal', value: t.value, kind: t.type };
    }
    if (t.type === 'KEYWORD' && ['True','False','None','true','false','null'].includes(t.value)) {
      consume();
      return { type: 'Literal', value: t.value, kind: 'boolean' };
    }
    if (t.type === 'IDENTIFIER') {
      const name = consume();
      if (peek().value === '(') {
        const node = { type: 'FunctionCall', name: name.value, args: [] };
        consume();
        while (peek().value !== ')' && peek().type !== 'EOF') {
          node.args.push(parseExpression());
          if (peek().value === ',') consume();
        }
        if (peek().value === ')') consume();
        return node;
      }
      return { type: 'Identifier', name: name.value };
    }
    if (t.value === '(') {
      consume();
      const expr = parseExpression();
      if (peek().value === ')') consume();
      return expr;
    }
    if (t.type !== 'EOF') {
      errors.push({ message: `Unexpected token '${t.value}' in expression`, line: t.line, col: t.col });
      consume();
      recoverExpression();
      return { type: 'InvalidExpression', value: t.value };
    }
    return { type: 'Unknown', value: t.value };
  }

  function isTypeKeyword(v) {
    return ['int','float','double','char','void','boolean','long','short','byte','string','String','auto'].includes(v);
  }

  // Balance check
  function checkBalance(tokens) {
    const stack = [];
    const pairs = { ')': '(', '}': '{', ']': '[' };
    for (const t of tokens) {
      if (['(', '{', '['].includes(t.value)) stack.push(t);
      else if ([')', '}', ']'].includes(t.value)) {
        if (!stack.length || stack[stack.length - 1].value !== pairs[t.value]) {
          errors.push({ message: `Mismatched '${t.value}'`, line: t.line, col: t.col });
        } else stack.pop();
      }
    }
    for (const t of stack) {
      errors.push({ message: `Unclosed '${t.value}'`, line: t.line, col: t.col });
    }
  }

  checkBalance(filtered);
  const ast = parseProgram();

  return { ast, errors, warnings };
}

module.exports = { syntaxAnalyzer };
