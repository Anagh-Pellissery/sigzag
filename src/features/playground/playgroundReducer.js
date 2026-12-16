import { parseSignalExpression, SignalSyntaxError } from './parser.js';
import { presetToAst } from './signalModels.js';
import { createRecipe, presetFromRecipe, recipeFromPreset, recipeToAst } from './signalRecipe.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

function normalizeOperation(operation) {
  const normalized = clone(operation);
  if (normalized.params?.formula) {
    try { normalized.params.ast = parseSignalExpression(normalized.params.formula); } catch { /* retain legacy starter text */ }
    normalized.draftFormula = normalized.params.formula;
  }
  if (Array.isArray(normalized.params?.kernel)) normalized.draftKernel = normalized.params.kernel.join(', ');
  return normalized;
}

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
  return { ast, lastValidAst: ast, formula, preset, error: null };
}

// Blocks mirror the signal only when it was made from a preset or the blocks themselves.
function recipeState(state, preset) {
  const recipe = recipeFromPreset(preset);
  return recipe ? { recipe, recipeInSync: true } : { recipe: state?.recipe ?? createRecipe(), recipeInSync: false };
}

export function createPlaygroundState(starter = {}) {
  const normalizedStarter = {
    preset: clone(starter.preset ?? { type: 'sine', amplitude: 1, frequency: 1, phase: 0 }),
    operations: (starter.operations ?? []).map((operation, index) => {
      const normalized = normalizeOperation(operation);
      normalized.id ??= `operation-${index + 1}`;
      return normalized;
    }),
    domain: clone(starter.domain ?? [-1, 1]),
    resolution: starter.resolution ?? 512,
  };
  const ast = presetToAst(normalizedStarter.preset);
  return {
    ...synchronizedState(ast, astToFormula(ast), normalizedStarter.preset),
    ...recipeState(null, normalizedStarter.preset),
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
      return { ...state, ...synchronizedState(ast, astToFormula(ast), preset), ...recipeState(state, preset), editorMode: action.mode ?? 'preset' };
    }
    case 'setFormula': {
      try {
        const ast = parseSignalExpression(action.value);
        return { ...state, ...synchronizedState(ast, action.value), recipeInSync: false, editorMode: 'formula' };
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
    case 'setRecipe': {
      const recipe = clone(action.recipe ?? state.recipe);
      if (!recipe?.layers?.length) return state;
      const ast = recipeToAst(recipe);
      return { ...state, ...synchronizedState(ast, astToFormula(ast), presetFromRecipe(recipe)), recipe, recipeInSync: true, editorMode: 'blocks' };
    }
    case 'addOperation': {
      const operation = normalizeOperation(action.operation);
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
    case 'updateOperationFormula': return {
      ...state,
      operations: state.operations.map((operation) => {
        if (operation.id !== action.id) return operation;
        try {
          const ast = parseSignalExpression(action.value);
          return { ...operation, params: { ...operation.params, formula: action.value, ast }, draftFormula: action.value, error: null };
        } catch (error) {
          return { ...operation, draftFormula: action.value, error: error.message };
        }
      }),
    };
    case 'updateOperationKernel': return {
      ...state,
      operations: state.operations.map((operation) => {
        if (operation.id !== action.id) return operation;
        const entries = action.value.split(',').map((entry) => Number(entry.trim()));
        const valid = entries.length > 0 && entries.every(Number.isFinite);
        return valid
          ? { ...operation, params: { ...operation.params, kernel: entries }, draftKernel: action.value, error: null }
          : { ...operation, draftKernel: action.value, error: 'Enter kernel coefficients as comma-separated numbers.' };
      }),
    };
    case 'removeOperation': return { ...state, operations: state.operations.filter((operation) => operation.id !== action.id) };
    case 'setDomain': return { ...state, domain: action.domain };
    case 'setResolution': return { ...state, resolution: action.resolution };
    case 'loadExperiment': {
      const { experiment } = action;
      if (!experiment) return state;
      const next = createPlaygroundState({ preset: experiment.preset, operations: experiment.operations, domain: state.domain, resolution: state.resolution });
      return { ...next, starter: state.starter, experimentId: experiment.id };
    }
    case 'clearExperiment': return { ...state, experimentId: null };
    case 'reset': return createPlaygroundState(state.starter);
    default: return state;
  }
}

export { astToFormula };
