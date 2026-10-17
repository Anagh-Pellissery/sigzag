# Unified Learning Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify every SigZag topic inside one Learning Studio, add local animated lessons, and provide a safe preset/block/formula signal playground with synchronized transformations and plots.

**Architecture:** A safe parser produces a shared signal AST consumed by preset, block, and formula editors. A pure transformation engine turns that model into time samples, spectra, metrics, and observations; React playground and lesson/studio modules consume only those stable interfaces. Existing topic visualizers keep their mathematical renderers and migrate behind thin studio adapters.

**Tech Stack:** React 19, React Router 7, Vite 8, Three.js / React Three Fiber, SVG/CSS, Node built-in test runner

**Spec:** `docs/superpowers/specs/2026-10-17-unified-learning-studio-design.md`

## Global Constraints

- Preserve the established black/glass visual identity and cyan, magenta, violet, amber, and green signal accents.
- Keep all lessons and computations local; add no backend, account, upload, analytics, or third-party video dependency.
- Never evaluate user input through `eval`, `Function`, script injection, or a browser scripting interface.
- Preserve existing public topic routes and `/communication/lab?chapter=<id>` links; add `/playground`.
- Respect keyboard navigation, captions, `aria-live` errors, plot descriptions, and `prefers-reduced-motion`.
- Inactive Three.js canvases must not continue rendering behind Learn or Your Turn modes.
- All local commits must use the existing `Anagh-Pellissery <anagh4ps@gmail.com>` author identity with no co-author trailers; do not push.

## Review Focus

- Deeply nested or very long formulas must fail with a bounded error instead of freezing the page; Task 1 tests maximum token and depth limits.
- Discontinuous/non-finite expressions such as `1/t` at zero and `sqrt(-1)` must produce plot gaps and warnings, never invalid SVG paths; Task 2 tests this result contract.
- Reordering non-commutative operations must change output deterministically and bypass must preserve surrounding order; Task 2 tests ordered pipeline composition.
- Formula edits that become invalid must retain the last valid signal and announce one location-aware error; Task 3 reducer tests this state transition.
- Switching away from a 3D simulation must unmount its canvas and keyboard focus must move to the active mode heading; Task 5 component/browser verification covers this lifecycle.

---

### Task 1: Safe signal expression language

**Files:**
- Create: `src/features/playground/tokenize.js`
- Create: `src/features/playground/parser.js`
- Create: `src/features/playground/evaluate.js`
- Create: `src/features/playground/signalLanguage.test.js`

**Interfaces:**
- Produces: `tokenize(source, limits?)`, `parseSignalExpression(source, limits?)`, `evaluateSignalAst(ast, t)`, and `SignalSyntaxError { message, index, suggestion? }`.

- [ ] **Step 1: Write failing tokenizer/parser tests** for precedence (`1 + 2 * 3`), right-associative powers, unary signs, parentheses, `t`, `pi`, `e`, every approved function/helper, and exact error indices for an unclosed parenthesis and unknown `sinn` suggestion.
- [ ] **Step 2: Write failing safety tests** that reject property access, brackets, semicolons, strings, `constructor`, unknown identifiers, more than 512 tokens, and AST depth above 48.
- [ ] **Step 3: Run `npm test -- src/features/playground/signalLanguage.test.js`** and verify failure because the language modules do not exist.
- [ ] **Step 4: Implement tokenization and recursive-descent parsing** for the exact grammar in the spec, producing plain serializable AST nodes without executing source text.
- [ ] **Step 5: Implement AST evaluation** for constants/operators/functions/helpers, returning numeric values while leaving non-finite handling to Task 2.
- [ ] **Step 6: Run `npm test`** and expect all language and existing tests to pass.
- [ ] **Step 7: Commit locally** with `feat: add safe signal expression language` and verify the commit author.

### Task 2: Signal models, transformations, and spectrum

**Files:**
- Create: `src/features/playground/signalModels.js`
- Create: `src/features/playground/transformPipeline.js`
- Create: `src/features/playground/spectrum.js`
- Create: `src/features/playground/signalEngine.js`
- Create: `src/features/playground/signalEngine.test.js`

**Interfaces:**
- Consumes: `parseSignalExpression` and `evaluateSignalAst` from Task 1.
- Produces: `presetToAst(preset)`, `blocksToAst(blocks)`, `astToBlocks(ast)`, `applyTransformPipeline(points, operations, context)`, `estimateSpectrum(points, sampleRate)`, and `runSignalEngine({ ast, domain, resolution, operations }) -> { inputPoints, outputPoints, spectrum, metrics, warnings, observation }`.

- [ ] **Step 1: Write failing equivalence tests** showing sine/Gaussian presets and supported block trees evaluate identically to their formula ASTs; unsupported AST-to-block conversion returns a reason rather than partial blocks.
- [ ] **Step 2: Write failing transformation tests** for amplitude, time shift/scale, add/multiply, deterministic seeded noise, sampling, quantization, AM/FM, convolution, bypass, and order-sensitive composition.
- [ ] **Step 3: Write failing numerical tests** asserting discontinuities become `[x, null]` gaps with warnings, resolution is clamped to 4096 points, and spectra of 3 Hz and 7 Hz tones peak in the correct bins.
- [ ] **Step 4: Run `npm test -- src/features/playground/signalEngine.test.js`** and verify failure because the engine modules do not exist.
- [ ] **Step 5: Implement models and ordered pipeline** using immutable serializable operation objects `{ id, type, enabled, params }`.
- [ ] **Step 6: Implement bounded spectrum estimation and engine orchestration** with deterministic metrics/observations and no React dependency.
- [ ] **Step 7: Run `npm test`** and expect all tests to pass.
- [ ] **Step 8: Commit locally** with `feat: add signal transformation engine` and verify the commit author.

### Task 3: Playground state and full workspace

**Files:**
- Create: `src/features/playground/playgroundReducer.js`
- Create: `src/features/playground/playgroundReducer.test.js`
- Create: `src/features/playground/SignalEditor.jsx`
- Create: `src/features/playground/BlockEditor.jsx`
- Create: `src/features/playground/PipelineEditor.jsx`
- Create: `src/features/playground/ComparisonPlots.jsx`
- Create: `src/pages/Playground.jsx`
- Modify: `src/App.jsx`
- Modify: `src/components/Layout.jsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: AST/model/engine interfaces from Tasks 1–2 and the existing `Plot` visual module.
- Produces: `createPlaygroundState(starter?)`, `playgroundReducer(state, action)`, `<Playground starter={...} embedded={false} />`, and route `/playground`.

- [ ] **Step 1: Write failing reducer tests** for preset→formula synchronization, supported formula→blocks synchronization, unsupported formula block explanation, add/reorder/bypass/remove operation actions, reset, and invalid formula preserving `lastValidAst` plus an error announcement.
- [ ] **Step 2: Run `npm test -- src/features/playground/playgroundReducer.test.js`** and verify failure because the reducer does not exist.
- [ ] **Step 3: Implement reducer and starter configurations** without persistence or browser globals.
- [ ] **Step 4: Build synchronized Preset, Blocks, and Formula editors** with examples, autocomplete suggestions, explicit labels, and an `aria-live="polite"` error region.
- [ ] **Step 5: Build the ordered pipeline editor** with keyboard-accessible move up/down, bypass, edit, and remove actions for every first-release transformation.
- [ ] **Step 6: Build synchronized input/output/spectrum plots** that expose warnings, metrics, reset, and topic starter configuration.
- [ ] **Step 7: Add `/playground` and global navigation**, then run `npm test`, `npm run lint`, and `npm run build`; expect all to pass.
- [ ] **Step 8: Commit locally** with `feat: add custom signal playground` and verify the commit author.

### Task 4: Animated lesson engine and topic catalog

**Files:**
- Create: `src/features/studio/lessonReducer.js`
- Create: `src/features/studio/lessonReducer.test.js`
- Create: `src/features/studio/LessonPlayer.jsx`
- Create: `src/features/studio/lessonVisuals.jsx`
- Create: `src/features/studio/topicCatalog.js`
- Create: `src/features/studio/topicCatalog.test.js`

**Interfaces:**
- Consumes: playground starter shapes from Task 3.
- Produces: `createLessonState(scenes, reducedMotion)`, `lessonReducer(state, action)`, `<LessonPlayer lesson={...} />`, `topics`, and `getTopicDefinition(id)` where each topic supplies metadata, route, subject, lesson, simulation key, playground starter, formula, prompts, and related concepts.

- [ ] **Step 1: Write failing lesson tests** for play/pause, elapsed scene advance, previous/next, checkpoint pause/completion, replay, and reduced-motion discrete scene behavior.
- [ ] **Step 2: Write failing catalog tests** requiring exactly the ten approved topic ids, stable existing routes, complete lesson scenes, simulation keys, and valid playground starters.
- [ ] **Step 3: Run the focused tests** and verify failure because lesson/catalog modules do not exist.
- [ ] **Step 4: Implement the pure lesson reducer** so timer events cannot skip an incomplete checkpoint or advance beyond the final scene.
- [ ] **Step 5: Implement reusable lesson visuals and controls** with captions, progress, pause/play, step controls, replay, visible focus, and reduced-motion state changes.
- [ ] **Step 6: Define the ten topic lessons** as scene data matching the approved learning sequences, with no external video/embed dependency.
- [ ] **Step 7: Run `npm test`, `npm run lint`, and `npm run build`** and expect all to pass.
- [ ] **Step 8: Commit locally** with `feat: add animated topic lessons` and verify the commit author.

### Task 5: Shared Learning Studio and Communication migration

**Files:**
- Create: `src/features/studio/LearningStudio.jsx`
- Create: `src/features/studio/StudioControls.jsx`
- Create: `src/features/studio/UnderstandDrawer.jsx`
- Create: `src/features/studio/EmbeddedPlayground.jsx`
- Modify: `src/pages/CommunicationLab.jsx`
- Modify: `src/features/communication/CommunicationSystemLab.jsx`
- Modify: `src/features/communication/AmplitudeModulationLab.jsx`
- Modify: `src/features/communication/SidebandsLab.jsx`
- Modify: `src/features/communication/AngleModulationLab.jsx`
- Modify: `src/features/communication/SamplingNoiseLab.jsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: `getTopicDefinition`, `LessonPlayer`, `Playground`, and existing communication simulation implementations.
- Produces: `<LearningStudio topicId simulation />` with modes `learn | simulate | playground`, stable communication URLs, and consistent studio control/explanation slots.

- [ ] **Step 1: Build the studio shell** with topic navigation, mode rail/tabs, stage, right controls, Understand drawer, previous/next links, and focus transfer to the active mode heading.
- [ ] **Step 2: Ensure only the active mode mounts** so hidden simulations and WebGL canvases cannot continue rendering.
- [ ] **Step 3: Adapt all five Communication labs** to provide simulation stage/controls/status to the shell instead of rendering independent frames.
- [ ] **Step 4: Connect each Communication lesson and topic-specific playground starter** while preserving invalid chapter fallback and direct query URLs.
- [ ] **Step 5: Add mobile bottom-sheet controls/Understand behavior** with focus trapping, escape/close, and restored trigger focus.
- [ ] **Step 6: Run `npm test`, `npm run lint`, and `npm run build`**, then verify all five Communication routes and mode switches in a browser.
- [ ] **Step 7: Commit locally** with `feat: unify communication learning studio` and verify the commit author.

### Task 6: Signals & Systems migration

**Files:**
- Create: `src/features/studio/SignalsStudioPage.jsx`
- Create: `src/features/studio/signalTopicAdapters.js`
- Modify: `src/pages/Convolution.jsx`
- Modify: `src/pages/Fourier.jsx`
- Modify: `src/pages/FourierSeries.jsx`
- Modify: `src/pages/Laplace.jsx`
- Modify: `src/pages/ZTransform.jsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: Learning Studio, topic catalog, and current mathematical visualizers.
- Produces: studio-backed versions of `/convolution`, `/fourier`, `/fourier-series`, `/laplace`, and `/ztransform` without changing route contracts or the underlying numerical/3D behavior.

- [ ] **Step 1: Extract each existing page's visual stage and controls** behind one adapter entry `{ topicId, Simulation, defaultState? }` without changing its calculation code.
- [ ] **Step 2: Render each adapter through `SignalsStudioPage`** so every page gains Learn, Simulate, Your Turn, Understand, shared chapter navigation, and topic starter configuration.
- [ ] **Step 3: Remove obsolete page-specific header/overlay duplication** only after the shared shell renders equivalent titles, descriptions, controls, and status.
- [ ] **Step 4: Verify mode switching unmounts/remounts every Canvas cleanly** and retains no animation frame loops after leaving Simulate.
- [ ] **Step 5: Run `npm test`, `npm run lint`, and `npm run build`**, then check all five routes at control extremes.
- [ ] **Step 6: Commit locally** with `feat: migrate signals topics to learning studio` and verify the commit author.

### Task 7: Cohesive theme, accessibility, performance, and handoff

**Files:**
- Modify: `src/index.css`
- Modify: `src/components/Layout.jsx`
- Modify: `src/pages/Home.jsx`
- Modify: `src/pages/CommunicationHome.jsx`
- Modify: relevant studio/playground files only for verified defects.
- Modify: `README.md`

**Interfaces:**
- Consumes: all routes and interfaces from Tasks 1–6.
- Produces: one responsive visual system and a verified local experience.

- [ ] **Step 1: Consolidate shared tokens and remove superseded duplicate styles** while preserving cyan/magenta subject identity, consistent spacing/radii, and readable focus/contrast.
- [ ] **Step 2: Make global navigation and both subject hubs expose Playground** and use the same cards, action hierarchy, and chapter language as the studio.
- [ ] **Step 3: Verify keyboard-only flows** for global/topic navigation, lesson controls, formula editor errors, block editing, pipeline reordering, mobile sheets, and drawer focus return.
- [ ] **Step 4: Verify desktop and narrow-mobile layouts** for all ten topics plus playground in one bounded screenshot pass; fix observed clipping/overflow in one batch and confirm once.
- [ ] **Step 5: Verify reduced-motion lessons, inactive Canvas teardown, preview/refined resolutions, and a 512-token formula without UI lockup.**
- [ ] **Step 6: Update README** with Learn/Simulate/Your Turn, safe formula syntax, supported operations, route list, and local commands.
- [ ] **Step 7: Run final `npm test`, `npm run lint`, `npm run build`, and `git diff --check`**; require zero failures and only the existing documented chunk-size advisory.
- [ ] **Step 8: Run a fresh whole-change review**, fix every Critical/Important issue in one tested pass, confirm the only commit author is `Anagh-Pellissery <anagh4ps@gmail.com>`, start the localhost server, and do not push.

