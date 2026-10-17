import { parseSignalExpression, SignalSyntaxError } from './parser.js';
import { astToBlocks, blocksToAst, presetToAst } from './signalModels.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

function astToFormula(ast, parentPrecedence = 0) {
  if (ast.type === 'number') return Number(ast.value.toFixed?.(6) ?? ast.value).toString();
  if (ast.type === 'symbol') return ast.name;
  if (ast.type === 'call') return `${ast.name}(${ast.args.map((argument) => astToFormula(argument)).join(', ')})`;
  if (ast.type === 'unary') return `${ast.operator}${astToFormula(ast.argument, 4)}`;
  if (ast.type === 'binary') {
    const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }[ast.operator];
    const text = `${astToFormula(ast.left, precedence)} ${ast.operator} ${astToFormula(ast.right, ast.operator === '^' ? precedence - 1 : precedence)}`;
    return precedence < parentPrecedence ? `(${text})` : text;
  }
  return '0';
}

function synchronizedState(ast, formula, preset = null) {
  const blockResult = astToBlocks(ast);
  return {
    ast,
    lastValidAst: ast,
    formula,
    preset,
    blocks: blockResult.ok ? blockResult.blocks : null,
    blocksAvailable: blockResult.ok,
    blockReason: blockResult.ok ? '' : blockResult.reason,
    error: null,
  };
}

export function createPlaygroundState(starter = {}) {
  const normalizedStarter = {
    preset: clone(starter.preset ?? { type: 'sine', amplitude: 1, frequency: 1, phase: 0 }),
    operations: clone(starter.operations ?? []),
    domain: clone(starter.domain ?? [-1, 1]),
    resolution: starter.resolution ?? 512,
  };
  const ast = presetToAst(normalizedStarter.preset);
  return {
    ...synchronizedState(ast, astToFormula(ast), normalizedStarter.preset),
    editorMode: 'preset',
    operations: normalizedStarter.operations,
    domain: normalizedStarter.domain,
    resolution: normalizedStarter.resolution,
    starter: normalizedStarter,
    nextOperationId: normalizedStarter.operations.length + 1,
  };
}

export function playgroundReducer(state, action) {
  switch (action.type) {
    case 'selectEditor': return { ...state, editorMode: action.mode };
    case 'selectPreset': {
      const preset = clone(action.preset);
      const ast = presetToAst(preset);
      return { ...state, ...synchronizedState(ast, astToFormula(ast), preset), editorMode: 'preset' };
    }
    case 'setFormula': {
      try {
        const ast = parseSignalExpression(action.value);
        return { ...state, ...synchronizedState(ast, action.value), editorMode: 'formula' };
      } catch (error) {
        if (!(error instanceof SignalSyntaxError)) throw error;
        return {
          ...state,
          formula: action.value,
          editorMode: 'formula',
          ast: state.lastValidAst,
          error: {
            message: error.message,
            index: error.index,
            suggestion: error.suggestion,
            announcement: `${error.message} At position ${error.index}.`,
          },
        };
      }
    }
    case 'setBlocks': {
      const ast = blocksToAst(action.blocks);
      return {
        ...state,
        ...synchronizedState(ast, astToFormula(ast)),
        blocks: clone(action.blocks),
        blocksAvailable: true,
        blockReason: '',
        editorMode: 'blocks',
      };
    }
    case 'addOperation': {
      const operation = clone(action.operation);
      operation.id ??= `operation-${state.nextOperationId}`;
      operation.enabled ??= true;
      operation.params ??= {};
      return { ...state, operations: [...state.operations, operation], nextOperationId: state.nextOperationId + 1 };
    }
    case 'moveOperation': {
      const from = state.operations.findIndex(({ id }) => id === action.id);
      if (from < 0) return state;
      const to = Math.max(0, Math.min(state.operations.length - 1, from + action.direction));
      if (to === from) return state;
      const operations = [...state.operations];
      const [operation] = operations.splice(from, 1);
      operations.splice(to, 0, operation);
      return { ...state, operations };
    }
    case 'toggleOperation': return {
      ...state,
      operations: state.operations.map((operation) => operation.id === action.id ? { ...operation, enabled: !operation.enabled } : operation),
    };
    case 'updateOperation': return {
      ...state,
      operations: state.operations.map((operation) => operation.id === action.id ? { ...operation, params: { ...operation.params, ...action.params } } : operation),
    };
    case 'removeOperation': return { ...state, operations: state.operations.filter((operation) => operation.id !== action.id) };
    case 'setDomain': return { ...state, domain: action.domain };
    case 'setResolution': return { ...state, resolution: action.resolution };
    case 'reset': return createPlaygroundState(state.starter);
    default: return state;
  }
}

export { astToFormula };
