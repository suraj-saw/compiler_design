// ============================================================
// SEMANTIC ANALYZER
// Type checking, scope resolution, undeclared variable detection,
// type mismatch detection, function signature validation
// ============================================================

function semanticAnalyzer(tokens, ast, language) {
  const errors = [];
  const warnings = [];
  const scopeStack = [{ name: 'global', symbols: {}, level: 0 }];
  const typeMap = {};
  const scopeLog = [];

  function currentScope() { return scopeStack[scopeStack.length - 1]; }

  function enterScope(name) {
    const scope = { name, symbols: {}, level: scopeStack.length };
    scopeStack.push(scope);
    scopeLog.push({ action: 'enter', name, level: scope.level });
    return scope;
  }

  function exitScope() {
    const scope = scopeStack.pop();
    scopeLog.push({ action: 'exit', name: scope.name, level: scope.level });
    return scope;
  }

  function declare(name, info) {
    const scope = currentScope();
    if (scope.symbols[name]) {
      errors.push({ message: `'${name}' already declared in scope '${scope.name}'`, type: 'REDECLARATION' });
    } else {
      scope.symbols[name] = info;
      typeMap[name] = info.type;
    }
  }

  function lookup(name) {
    for (let i = scopeStack.length - 1; i >= 0; i--) {
      if (scopeStack[i].symbols[name]) return scopeStack[i].symbols[name];
    }
    return null;
  }

  // Infer type from literal/expression node
  function inferType(node) {
    if (!node) return 'unknown';
    if (node.type === 'Literal') {
      if (node.kind === 'INT_LITERAL') return 'int';
      if (node.kind === 'FLOAT_LITERAL') return 'float';
      if (node.kind === 'STRING_LITERAL') return 'string';
      if (node.kind === 'boolean') return 'boolean';
      return 'unknown';
    }
    if (node.type === 'Identifier') return typeMap[node.name] || 'unknown';
    if (node.type === 'BinaryExpression') {
      const lt = inferType(node.left);
      const rt = inferType(node.right);
      if (lt === rt) return lt;
      if ((lt === 'int' || lt === 'float') && (rt === 'int' || rt === 'float')) return 'float';
      return 'unknown';
    }
    if (node.type === 'FunctionCall') return typeMap[node.name + '_ret'] || 'unknown';
    return 'unknown';
  }

  function getTargetName(target) {
    if (!target) return null;
    if (typeof target === 'string') return target;
    if (typeof target === 'object' && target.type === 'Identifier') return target.name || null;
    return null;
  }

  function analyzeNode(node) {
    if (!node) return;
    switch (node.type) {
      case 'Program':
        node.children.forEach(analyzeNode);
        break;

      case 'FunctionDeclaration': {
        const retType = node.returnType || (language === 'python' ? 'any' : 'unknown');
        declare(node.name, { type: 'function', returnType: retType, params: node.params });
        typeMap[node.name + '_ret'] = retType;
        enterScope('function:' + node.name);
        node.params.forEach(p => declare(p.name, { type: p.paramType || 'any', kind: 'parameter' }));
        if (Array.isArray(node.body)) node.body.forEach(analyzeNode);
        exitScope();
        break;
      }

      case 'ClassDeclaration':
        declare(node.name, { type: 'class' });
        enterScope('class:' + node.name);
        node.body.forEach(analyzeNode);
        exitScope();
        break;

      case 'VariableDeclaration': {
        const declType = node.varType || 'unknown';
        declare(node.name, { type: declType, kind: 'variable' });
        typeMap[node.name] = declType;
        if (node.initializer) {
          analyzeNode(node.initializer);
          const initType = inferType(node.initializer);
          if (initType !== 'unknown' && declType !== 'unknown' && initType !== declType) {
            // Check known compatible assignments
            const compatible = (declType === 'float' && initType === 'int')
              || (declType === 'double' && (initType === 'int' || initType === 'float'))
              || (declType === 'long' && initType === 'int');
            if (!compatible) {
              warnings.push({ message: `Possible type mismatch: assigning '${initType}' to '${declType}' variable '${node.name}'`, type: 'TYPE_MISMATCH' });
            }
          }
        }
        break;
      }

      case 'AssignmentStatement': {
        const targetName = getTargetName(node.target);
        const sym = targetName ? lookup(targetName) : null;
        if (!sym) {
          // In Python, assignment can declare
          if (language === 'python') {
            const rtype = inferType(node.value);
            if (targetName) {
              declare(targetName, { type: rtype || 'any', kind: 'variable' });
              typeMap[targetName] = rtype || 'any';
            }
          } else {
            errors.push({ message: `Undeclared variable '${targetName || 'unknown'}'`, type: 'UNDECLARED' });
          }
        } else {
          const rtype = inferType(node.value);
          if (rtype !== 'unknown' && sym.type !== 'unknown' && rtype !== sym.type && sym.type !== 'any') {
            warnings.push({ message: `Type mismatch in assignment to '${targetName}': expected '${sym.type}', got '${rtype}'`, type: 'TYPE_MISMATCH' });
          }
        }
        if (node.value) analyzeNode(node.value);
        break;
      }

      case 'FunctionCall': {
        const sym = lookup(node.name);
        if (!sym && !isBuiltin(node.name, language)) {
          warnings.push({ message: `Function '${node.name}' may not be declared`, type: 'UNDECLARED_FUNCTION' });
        }
        if (sym && sym.type === 'function' && sym.params) {
          if (node.args.length !== sym.params.length) {
            errors.push({ message: `'${node.name}' expects ${sym.params.length} args but got ${node.args.length}`, type: 'ARG_COUNT_MISMATCH' });
          }
        }
        node.args && node.args.forEach(analyzeNode);
        break;
      }

      case 'IfStatement':
        analyzeNode(node.condition);
        enterScope('if');
        node.consequent.forEach(analyzeNode);
        exitScope();
        if (node.alternate.length) {
          enterScope('else');
          node.alternate.forEach(analyzeNode);
          exitScope();
        }
        break;

      case 'ForStatement':
        enterScope('for');
        analyzeNode(node.init);
        analyzeNode(node.condition);
        analyzeNode(node.update);
        node.body.forEach(analyzeNode);
        exitScope();
        break;

      case 'WhileStatement':
        enterScope('while');
        analyzeNode(node.condition);
        node.body.forEach(analyzeNode);
        exitScope();
        break;

      case 'ReturnStatement':
        analyzeNode(node.value);
        break;

      case 'BinaryExpression':
        analyzeNode(node.left);
        analyzeNode(node.right);
        break;

      case 'Identifier': {
        const sym = lookup(node.name);
        if (!sym && !isBuiltin(node.name, language)) {
          errors.push({ message: `Undeclared identifier '${node.name}'`, type: 'UNDECLARED' });
        }
        break;
      }

      default:
        if (node.children) node.children.forEach(analyzeNode);
        if (node.body && Array.isArray(node.body)) node.body.forEach(analyzeNode);
    }
  }

  function isBuiltin(name, lang) {
    const builtins = {
      c: ['printf','scanf','malloc','free','sizeof','strlen','strcpy','strcmp','fopen','fclose','fprintf','fscanf','exit','abs','sqrt','pow','main'],
      python: ['print','input','len','range','int','float','str','bool','list','dict','set','tuple','type','isinstance','hasattr','getattr','setattr','open','close','map','filter','zip','enumerate','sorted','reversed','sum','min','max','abs','round'],
      java: ['System','println','print','printf','Scanner','Math','String','Integer','Float','Double','Boolean','ArrayList','HashMap','main','toString','equals','length','size','add','get','put','contains','remove']
    };
    return (builtins[lang] || []).some(b => name.startsWith(b));
  }

  analyzeNode(ast);

  // Build final scope table from all scopes
  const scopeTable = {};
  for (const entry of scopeLog) {
    scopeTable[entry.name] = entry;
  }

  // Collect declared symbols
  const declaredSymbols = [];
  const collectSymbols = (scope, name) => {
    for (const [sym, info] of Object.entries(scope.symbols || {})) {
      declaredSymbols.push({ name: sym, scope: name, ...info });
    }
  };

  return { errors, warnings, scopeLog, typeMap, declaredSymbols };
}

module.exports = { semanticAnalyzer };
