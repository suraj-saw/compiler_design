// ============================================================
// INTERMEDIATE CODE GENERATOR
// Generates Three Address Code (TAC), quadruples, and basic blocks
// ============================================================

function intermediateCodeGenerator(ast, semResult, language) {
  let tempCount = 0;
  let labelCount = 0;
  const tac = []; // Three Address Code instructions
  const quadruples = [];
  const basicBlocks = [];

  function newTemp() { return `t${++tempCount}`; }
  function newLabel() { return `L${++labelCount}`; }

  function emit(op, arg1, arg2, result) {
    const instr = { op, arg1: arg1 ?? '-', arg2: arg2 ?? '-', result: result ?? '-' };
    tac.push(instr);
    quadruples.push([op, arg1 ?? '-', arg2 ?? '-', result ?? '-']);
    return instr;
  }

  function emitLabel(label) {
    tac.push({ op: 'LABEL', arg1: '-', arg2: '-', result: label });
    quadruples.push(['LABEL', '-', '-', label]);
  }

  function generateExpr(node) {
    if (!node) return '?';
    switch (node.type) {
      case 'Literal':
        return node.value;
      case 'Identifier':
        return node.name;
      case 'BinaryExpression': {
        const l = generateExpr(node.left);
        const r = generateExpr(node.right);
        const t = newTemp();
        emit(node.operator, l, r, t);
        return t;
      }
      case 'FunctionCall': {
        if (node.args) node.args.forEach(a => { const arg = generateExpr(a); emit('PARAM', arg, '-', '-'); });
        const t = newTemp();
        emit('CALL', node.name, node.args ? node.args.length : 0, t);
        return t;
      }
      default:
        return '?';
    }
  }

  function generateNode(node) {
    if (!node) return;
    switch (node.type) {
      case 'Program':
        node.children.forEach(generateNode);
        break;

      case 'FunctionDeclaration': {
        emit('FUNC_BEGIN', node.name, '-', '-');
        node.params && node.params.forEach(p => emit('PARAM_DECL', p.name, p.paramType || 'any', '-'));
        if (Array.isArray(node.body)) node.body.forEach(generateNode);
        emit('FUNC_END', node.name, '-', '-');
        break;
      }

      case 'ClassDeclaration':
        emit('CLASS_BEGIN', node.name, '-', '-');
        node.body.forEach(generateNode);
        emit('CLASS_END', node.name, '-', '-');
        break;

      case 'VariableDeclaration': {
        emit('DECL', node.varType || 'auto', node.name, '-');
        if (node.initializer) {
          const val = generateExpr(node.initializer);
          emit('ASSIGN', val, '-', node.name);
        }
        break;
      }

      case 'AssignmentStatement': {
        const val = generateExpr(node.value);
          const targetName = node.target?.type === 'Identifier' ? node.target.name : node.target;
          emit('ASSIGN', val, '-', targetName || '?');
        break;
      }

      case 'FunctionCall': {
        node.args && node.args.forEach(a => { const arg = generateExpr(a); emit('PARAM', arg, '-', '-'); });
        emit('CALL', node.name, node.args ? node.args.length : 0, '-');
        break;
      }

      case 'IfStatement': {
        const cond = generateExpr(node.condition);
        const falseLabel = newLabel();
        const endLabel = newLabel();
        emit('IF_FALSE', cond, '-', falseLabel);
        node.consequent.forEach(generateNode);
        if (node.alternate.length > 0) {
          emit('GOTO', '-', '-', endLabel);
          emitLabel(falseLabel);
          node.alternate.forEach(generateNode);
          emitLabel(endLabel);
        } else {
          emitLabel(falseLabel);
        }
        break;
      }

      case 'ForStatement': {
        const startLabel = newLabel();
        const endLabel = newLabel();
        if (node.init) generateNode(node.init);
        emitLabel(startLabel);
        if (node.condition) {
          const cond = generateExpr(node.condition);
          emit('IF_FALSE', cond, '-', endLabel);
        }
        node.body.forEach(generateNode);
        if (node.update) generateExpr(node.update);
        emit('GOTO', '-', '-', startLabel);
        emitLabel(endLabel);
        break;
      }

      case 'WhileStatement': {
        const startLabel = newLabel();
        const endLabel = newLabel();
        emitLabel(startLabel);
        if (node.condition) {
          const cond = generateExpr(node.condition);
          emit('IF_FALSE', cond, '-', endLabel);
        }
        node.body.forEach(generateNode);
        emit('GOTO', '-', '-', startLabel);
        emitLabel(endLabel);
        break;
      }

      case 'ReturnStatement': {
        const val = node.value ? generateExpr(node.value) : '-';
        emit('RETURN', val, '-', '-');
        break;
      }

      case 'ImportDeclaration':
        emit('IMPORT', node.modules.join(','), '-', '-');
        break;

      case 'Preprocessor':
        emit('PREPROC', node.value, '-', '-');
        break;

      default:
        break;
    }
  }

  generateNode(ast);

  // Build basic blocks from TAC
  let currentBlock = null;
  let blockId = 0;

  for (let i = 0; i < tac.length; i++) {
    const instr = tac[i];
    const isLeader = i === 0 || instr.op === 'LABEL' || instr.op === 'FUNC_BEGIN'
      || (i > 0 && ['GOTO', 'IF_FALSE', 'RETURN'].includes(tac[i - 1].op));

    if (isLeader || !currentBlock) {
      currentBlock = { id: `B${++blockId}`, instructions: [], successors: [] };
      basicBlocks.push(currentBlock);
    }
    currentBlock.instructions.push(instr);

    if (['GOTO', 'IF_FALSE', 'RETURN', 'FUNC_END'].includes(instr.op)) {
      currentBlock = null;
    }
  }

  // Add successor info
  for (let i = 0; i < basicBlocks.length; i++) {
    const b = basicBlocks[i];
    const last = b.instructions[b.instructions.length - 1];
    if (last) {
      if (last.op === 'GOTO') b.successors.push(last.result);
      else if (last.op === 'IF_FALSE') { b.successors.push('fall-through'); b.successors.push(last.result); }
      else if (i + 1 < basicBlocks.length && last.op !== 'RETURN') b.successors.push(basicBlocks[i + 1].id);
    }
  }

  return { tac, quadruples, basicBlocks };
}

module.exports = { intermediateCodeGenerator };
