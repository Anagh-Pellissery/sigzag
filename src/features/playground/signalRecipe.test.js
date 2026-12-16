import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateSignalAst } from './evaluate.js';
import { parseSignalExpression } from './parser.js';
import { presetToAst } from './signalModels.js';
import { astToFormula } from './playgroundReducer.js';
import { createLayer, createRecipe, presetFromRecipe, recipeFromPreset, recipeTemplates, recipeToAst, SHAPES } from './signalRecipe.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);
const times = [-0.9, -0.3, 0, 0.2, 0.55, 0.95];

test('a recipe is the sum of its waves plus offset, inside the optional window', () => {
  const recipe = { ...createRecipe([createLayer('a', 'sine', { frequency: 2 }), createLayer('b', 'sine', { frequency: 5, amplitude: 0.5, delay: 0.1 })]), offset: 0.3, windowOn: true, windowWidth: 1 };
  const ast = recipeToAst(recipe);
  for (const t of times) {
    const inside = Math.abs(t) <= 0.5 ? 1 : 0;
    near(evaluateSignalAst(ast, t), inside * (Math.sin(2 * Math.PI * 2 * t) + 0.5 * Math.sin(2 * Math.PI * 5 * (t - 0.1)) + 0.3));
  }
});

test('recipe formulas are readable and parse back to the same signal', () => {
  for (const shape of Object.keys(SHAPES)) {
    const ast = recipeToAst(createRecipe([createLayer('a', shape, { delay: -0.2, amplitude: 1.5 }), createLayer('b', 'sine', { frequency: 3 })]));
    const formula = astToFormula(ast);
    assert.doesNotMatch(formula, /\+ 0(?![.\d])|- -|\+ -/, formula);
    const reparsed = parseSignalExpression(formula);
    for (const t of times) near(evaluateSignalAst(reparsed, t), evaluateSignalAst(ast, t), 1e-4);
  }
});

test('presets with a block equivalent convert both ways without changing the signal', () => {
  const presets = [
    { type: 'sine', amplitude: 1.5, frequency: 2 }, { type: 'cosine', amplitude: 1, frequency: 3 }, { type: 'square', amplitude: 1, frequency: 1 },
    { type: 'pulse', amplitude: 1, width: 0.8 }, { type: 'gaussian', amplitude: 1, sigma: 0.3 }, { type: 'sinc', amplitude: 1, frequency: 4 }, { type: 'step', amplitude: 1 },
  ];
  for (const preset of presets) {
    const recipe = recipeFromPreset(preset);
    for (const t of times) near(evaluateSignalAst(recipeToAst(recipe), t), evaluateSignalAst(presetToAst(preset), t), 1e-3);
    assert.equal(presetFromRecipe(recipe).type, preset.type);
  }
  assert.equal(recipeFromPreset({ type: 'exponential' }), null);
});

test('templates build valid recipes', () => {
  for (const template of recipeTemplates) {
    const recipe = template.build();
    assert.ok(recipe.layers.length >= 2, template.id);
    assert.equal(new Set(recipe.layers.map(({ id }) => id)).size, recipe.layers.length);
    for (const t of times) assert.ok(Number.isFinite(evaluateSignalAst(recipeToAst(recipe), t)));
  }
});
