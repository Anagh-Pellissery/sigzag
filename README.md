# SigZag — Unified Signals Learning Studio

SigZag is a local, browser-based learning environment for Signals & Systems, Principles of Communication, and Antenna Design. It turns formulas into guided animations, interactive simulations, and editable signal experiments aimed at engineering students seeing these ideas for the first time.

## One learning flow for every topic

All nineteen topics use the same Learning Studio:

- **Learn** — a short, captioned, in-app animated lesson with play, pause, scene steps, and checkpoints.
- **Simulate** — the topic's focused 2D or 3D visualizer and live controls.
- **Your Turn** — a topic-configured signal playground for changing the input and transformation chain. Antenna chapters have no time-domain signal to edit, so they omit this tab.
- **Understand** — the key relationship, a plain-language explanation, experiments to try, and related concepts. Antenna chapters add a short question-and-answer list.

The original 3D calculations are preserved and their canvases mount only while **Simulate** is active.

## Topics and routes

### Signals & Systems

- Convolution — `/convolution`
- Fourier Transform — `/fourier`
- Fourier Series — `/fourier-series`
- Laplace Transform — `/laplace`
- Z-Transform — `/ztransform`

### Principles of Communication

- Subject overview — `/communication`
- Communication System — `/communication/lab?chapter=system`
- Amplitude Modulation — `/communication/lab?chapter=am`
- Sidebands & Multiplexing — `/communication/lab?chapter=sidebands`
- Angle Modulation — `/communication/lab?chapter=angle`
- Sampling, Quantization & Noise — `/communication/lab?chapter=sampling`

### Antenna Design

Nine chapters follow one worked example: a 9.5 GHz microstrip patch on a 1.5 mm, εr 3.5 substrate, covering 8.5–10.5 GHz and combined into a 2×2 array. Add `&mode=simulate` to any lab link to open the simulator directly.

- Subject overview — `/antenna`
- Radiation & Patterns — `/antenna/lab?chapter=radiation`
- Lines, Impedance & S11 — `/antenna/lab?chapter=line-match`
- Resonance & Bandwidth — `/antenna/lab?chapter=bandwidth`
- Microstrip Patch Design — `/antenna/lab?chapter=patch`
- Cavity Modes & Shorting Pins — `/antenna/lab?chapter=modes`
- Matching & Feed Networks — `/antenna/lab?chapter=feed`
- Arrays & Beam Shape — `/antenna/lab?chapter=array`
- Polarization & Cross-Pol — `/antenna/lab?chapter=polarization`
- Sweeps & Optimizers — `/antenna/lab?chapter=tuning`

The antenna labs use closed-form textbook models (microstrip line equations, the transmission-line and cavity models of a patch, resonant-circuit S11, the uniform array factor). They show how each dimension changes the result; they do not replace a full-wave solver, and their numbers will differ from one.

### Open signal workspace

The full workspace is available at `/playground`. Start with a preset, use visual blocks, or enter a formula. Add, reorder, bypass, edit, and remove operations while input, output, spectrum, metrics, warnings, and observations update together.

## Safe formula language

Formulas are tokenized and parsed into a bounded abstract syntax tree. They are never passed to `eval`, `Function`, or a scripting interface.

Supported syntax:

- variable: `t`
- constants: `pi`, `e`
- operators: `+`, `-`, `*`, `/`, `^`
- functions: `sin`, `cos`, `abs`, `exp`, `sqrt`
- signal helpers: `square`, `triangle`, `pulse`, `step`, `sinc`, `gaussian`

Examples:

```text
sin(2 * pi * 3 * t)
0.7 * square(2 * pi * t)
gaussian(t - 0.25, 0.4)
```

Invalid edits show a location-aware error while the last valid signal remains visible. Expressions are limited to 512 tokens and depth 48; plots are capped at 4096 samples.

## Transformation pipeline

The first release includes amplitude scaling, time shifting/scaling, addition, multiplication, deterministic noise, sampling, quantization, AM, FM, convolution, and frequency-spectrum estimation.

## Accessibility and responsive behavior

- Keyboard-accessible lesson, editor, pipeline, navigation, and drawer controls
- Formula errors announced through `aria-live`
- Captions and accessible plot descriptions
- Reduced-motion lesson behavior
- Mobile mode tabs and bottom-sheet explanation
- Predictable focus transfer when changing modes or closing the Understand drawer

## Run locally

Requires a current Node.js installation.

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Verification

```bash
npm test
npm run lint
npm run build
```

The app is fully local. It has no account, backend, upload, analytics, or third-party video dependency.
