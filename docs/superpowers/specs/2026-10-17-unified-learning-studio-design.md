# Unified Learning Studio Design

## Purpose

Turn SigZag into one coherent interactive learning environment across Signals & Systems and Principles of Communication. Every topic should look and behave like part of the same product, teach through short in-app animated lessons, provide a focused simulation, and let students create their own signals without leaving the learning context.

## Audience and success criteria

The primary audience is an engineering student encountering these subjects for the first time, with enough depth for a more advanced student to explore beyond the guided example.

The redesign succeeds when a student can:

- move between any Signals & Systems or Communication topic without learning a new interface;
- watch a short guided explanation and pause or step through it;
- manipulate the concept immediately after seeing it explained;
- begin with a preset, progress to visual signal-building blocks, and eventually edit the equivalent formula;
- pass one signal through several operations and compare input/output in time and frequency;
- understand formula errors without losing the last valid visualization;
- use the complete experience with keyboard controls and on mobile.

## Product direction

Adopt a Unified Learning Studio for all ten current topics. Each topic uses a shared shell with four learning modes:

1. **Learn** — a short, captioned, scene-based animated explanation.
2. **Simulate** — the topic's primary 2D or 3D interactive visualization.
3. **Your Turn** — the signal playground preconfigured for that topic.
4. **Understand** — a formula, plain-language explanation, live observation, and related concepts.

A full-screen playground at `/playground` is also available from every topic. The playground and embedded “Your Turn” mode use the same signal engine and editing interfaces.

## Unified visual language

Preserve SigZag's black environment, glass panels, cyan/magenta signal colors, secondary violet/amber/green accents, Inter typography, subtle grids, and luminous waveform treatment.

Standardize all pages around:

- the existing compact global header;
- a subject and chapter navigator;
- consistent page titles and progress markers;
- one responsive stage/control/explanation layout;
- shared sliders, segmented controls, status pills, formulas, observations, and guided prompts;
- uniform spacing, radii, borders, focus states, and motion behavior.

Existing Signals & Systems pages retain their 3D visualizers but move their headers, controls, explanations, and navigation into the Learning Studio shell. Communication pages adopt the same shell rather than a parallel design.

## Learning Studio interface

### Desktop

The studio contains:

- a compact topic header and chapter navigator;
- a vertical learning-mode rail for Learn, Simulate, and Your Turn;
- a large central stage;
- a consistent right-side controls panel;
- a collapsible Understand drawer below or beside the stage.

The stage owns the active lesson, simulation, or playground preview. Controls change according to the active mode while preserving the same hierarchy and placement.

### Mobile

The stage appears first. Chapter navigation scrolls horizontally. Learning modes use a compact tab row. Controls and the Understand content become accessible bottom sheets rather than compressed sidebars. All critical controls remain reachable without horizontal page scrolling.

## Animated lesson engine

Animated lessons are local, scene-based experiences rather than embedded external videos. Each lesson supports:

- play and pause;
- previous and next scene;
- a visible scene progress indicator;
- captions and optional reduced-motion presentation;
- parameter checkpoints that invite the student to change a value before continuing;
- replay from the beginning.

Lessons are declared as data: title, duration, caption, visual state, highlighted concept, and optional checkpoint. A shared reducer manages play state, elapsed progress, scene selection, and checkpoint completion. Visual adapters interpret scene state for waveforms, spectra, block diagrams, or existing 3D scenes.

### Initial lesson set

- **Convolution:** flip, shift, overlap, multiply, integrate.
- **Fourier Transform:** time signal, winding, frequency match, spectrum peak.
- **Fourier Series:** fundamental, harmonic addition, reconstruction, Gibbs phenomenon.
- **Laplace Transform:** exponential weighting, complex plane, poles, stability.
- **Z-Transform:** discrete sequence, z-plane, unit circle, stability.
- **Communication System:** source, modulation, channel/noise, detection, recovery.
- **AM:** message/carrier, multiplication, envelope, spectrum, over-modulation.
- **Sidebands/QAM:** carrier/sidebands, suppression, bandwidth comparison, quadrature channels.
- **FM/PM:** instantaneous angle, deviation, bandwidth, PLL tracking.
- **Sampling/Noise:** sample points, Nyquist boundary, quantization, encoding, reconstruction/noise.

## Signal playground

### Editing modes

The playground offers three synchronized ways to define a signal:

1. **Presets** — sine, cosine, square, triangle, impulse approximation, exponential, Gaussian, sinc, step, and pulse.
2. **Blocks** — add, multiply, amplitude scale, time shift, time scale, and gate signals.
3. **Formula** — a safe expression editor with autocomplete, examples, and inline validation.

Presets and blocks produce a formula representation. Formula expressions are converted back into blocks only when every expression node has a direct supported block representation; otherwise the formula remains authoritative and the block editor explains why conversion is unavailable.

### Formula language

The language supports:

- variable `t`;
- constants `pi` and `e`;
- operators `+`, `-`, `*`, `/`, and `^` with parentheses and unary signs;
- functions `sin`, `cos`, `abs`, `exp`, and `sqrt`;
- signal helpers `square`, `triangle`, `pulse`, `step`, `sinc`, and `gaussian`.

Expressions are tokenized and parsed into an abstract syntax tree. They are never passed to JavaScript `eval`, `Function`, or a browser scripting interface.

Invalid input preserves the last valid signal and displays a location-aware error such as “Missing closing parenthesis after position 18” or “Unknown function `sinn`; try `sin`.” Formula evaluation returns finite, bounded plot values; undefined or extreme points are marked as discontinuities rather than connecting misleading lines.

### Transformation pipeline

Students can apply ordered operations:

- amplitude scaling;
- time shifting and time scaling;
- addition and multiplication with another signal;
- deterministic or randomized noise;
- sampling;
- quantization;
- AM or FM modulation;
- convolution with a selectable preset or custom kernel;
- frequency-spectrum estimation.

Each operation is represented by a small serializable configuration object. The engine evaluates the source signal, applies operations in order, and produces time samples, frequency bins, metrics, warnings, and an explanatory observation.

### Views and comparison

The playground shows synchronized:

- input time-domain plot;
- output time-domain plot;
- frequency spectrum;
- active transformation pipeline;
- before/after metrics appropriate to the active operations.

Students can temporarily bypass any operation and reset to the topic's guided preset. Playground state remains in memory for the first release and is not uploaded or persisted.

## Module design

### Signal model seam

The signal engine's external interface accepts a parsed signal model and a transformation pipeline, then returns render-ready results. Callers do not know parser or numerical implementation details.

Core modules:

- tokenizer and expression parser;
- AST validator and evaluator;
- preset/block-to-AST builders;
- numerical sampling and discontinuity handling;
- transformation pipeline;
- spectrum estimator;
- explanatory observation generator.

### Learning content seam

A topic definition supplies metadata, lesson scenes, simulation implementation, playground starter configuration, formulas, prompts, and related concepts. The Learning Studio shell renders every topic through this single interface.

### Migration seam

Existing visualizer implementations remain responsible for their mathematical rendering. Thin topic adapters expose their existing state and controls to the shared shell. The migration removes page-specific overlay/header duplication without rewriting proven 3D mathematics.

## Navigation and routes

- `/` — subject discovery home.
- Existing Signals & Systems routes remain stable.
- `/communication` — Communication subject journey.
- `/communication/lab?chapter=<id>` remains supported and renders the shared studio.
- `/playground` — full-screen custom signal workspace.

The global header always provides Home, Signals & Systems, Communication, and Playground. Topic pages provide previous/next navigation within their subject.

## Accessibility and motion

- Every mode, scene, block, pipeline operation, and control is keyboard reachable.
- Formula errors are associated with the editor and announced through an `aria-live` region.
- Animated lessons expose captions and never rely on color alone.
- Reduced-motion mode replaces continuous transitions with discrete scene states.
- SVG plots include concise accessible descriptions of the visible signal and current observation.
- Focus remains predictable when switching modes, opening mobile sheets, or reordering operations.

## Error handling

- Parser errors preserve the last valid signal and point to the problematic token.
- Division by zero, square roots of negative values, and non-finite results create plot gaps and warnings.
- Excessive sampling ranges are clamped to a documented numerical budget to keep the interface responsive.
- Invalid transformation parameters fall back to safe bounded values and identify the affected operation.
- Invalid routes or topic identifiers fall back to the relevant subject overview.

## Performance

The parser runs only when the formula changes. Sample arrays and spectra are memoized by signal model, domain, resolution, and pipeline. Drag interactions use a preview resolution and refine after release. Existing 3D canvases mount only in the active mode; inactive lesson and playground modes do not keep WebGL scenes rendering.

## Verification

Automated verification covers:

- tokenizer/parser precedence, unary signs, functions, and syntax errors;
- rejection of scripting or unknown identifiers;
- AST evaluation and preset/block equivalence;
- each transformation and ordered pipeline composition;
- discontinuity and non-finite value handling;
- spectrum peaks for known signals;
- lesson reducer play, pause, scene navigation, checkpoints, and completion;
- invalid topic and formula fallbacks;
- existing modulation, sampling, and transform calculations.

Manual browser verification covers desktop and mobile layouts, keyboard flow, formula error announcements, lesson playback, control extremes, topic migration, WebGL lifecycle, and reduced-motion behavior. The final production build and lint suite must pass.

## Delivery sequence

1. Build and test the safe signal engine and transformation pipeline.
2. Build the full playground using that engine.
3. Build the Learning Studio shell and animated lesson engine.
4. Migrate Communication topics into the shell and add their lessons/playground presets.
5. Migrate Signals & Systems topics while preserving their 3D implementations.
6. Complete accessibility, responsive, performance, and end-to-end verification.

Each stage leaves a working product and uses the same stable interfaces required by the following stage.

## Not doing in this release

- Embedded YouTube or third-party videos — lessons remain local, cohesive, and ad-free.
- User accounts, cloud saves, uploads, or shared links — these require backend and privacy design unrelated to the core learning test.
- Raw JavaScript execution — the formula language is deliberately constrained.
- A full computer-algebra system or symbolic simplifier — the editor evaluates supported numerical expressions.
- Circuit-level transmitter/receiver design — this remains a signal-level learning tool.
- Arbitrary user-defined functions or plugins — they would break the safe, bounded execution model.

