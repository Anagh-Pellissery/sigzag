# Principles of Communication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a home-accessible Principles of Communication subject hub and five beginner-friendly interactive visual labs while preserving SigZag's existing theme.

**Architecture:** A communication chapter registry is the single navigation interface used by the home page, subject hub, and lab. Pure signal calculations live in a dependency-free math module tested with Node's built-in test runner; focused React visualizer modules consume those functions and render accessible SVG/DOM views inside one shared lab shell.

**Tech Stack:** React 19, React Router 7, Vite 8, SVG/CSS, Node test runner

**Spec:** `docs/superpowers/specs/2026-10-17-principles-of-communication-design.md`

## Global Constraints

- Keep all calculations local in the browser and add no runtime dependencies.
- Preserve the black glassmorphic theme, Inter typography, cyan and magenta accents; violet and amber may be added as educational accents.
- Support desktop and mobile layouts, keyboard focus, and `prefers-reduced-motion`.
- Invalid or missing chapter query values must fall back to the communication-system overview.
- Do not add accounts, persistence, analytics, backend services, or detailed circuit simulations.

## Review Focus

- Invalid `chapter` query values select the overview without throwing; covered in Task 2 routing verification.
- Modulation index values at `0`, `1`, and above `1` produce meaningful AM output and status; covered in Task 1 tests.
- Sampling rates below, at, and above Nyquist produce the correct state label; covered in Task 1 tests.
- Minimum bit depth and maximum noise values remain finite and renderable; covered in Task 1 tests and Task 4 interaction verification.
- Narrow mobile viewports preserve access to every chapter and control; covered in Task 5 browser verification.

---

### Task 1: Communication signal calculations

**Files:**
- Create: `src/features/communication/communicationMath.js`
- Create: `src/features/communication/communicationMath.test.js`
- Modify: `package.json`

**Interfaces:**
- Produces: `sampleWave(fn, options)`, `amSignal(t, options)`, `angleSignal(t, options)`, `samplingState(signalFrequency, samplingRate)`, `quantize(value, bits)`, `estimatedQuantizationSnr(bits)`, and `toSvgPath(points, width, height, range)`.

- [ ] **Step 1: Write failing Node tests** for AM envelope values at indices `0`, `1`, and `1.4`; Nyquist states below/at/above `2f`; finite quantization at `2` and `8` bits; and SVG path generation.
- [ ] **Step 2: Run `npm test`** and verify failure because the math module does not exist.
- [ ] **Step 3: Implement the pure calculation interfaces** with bounded numeric inputs and deterministic output.
- [ ] **Step 4: Run `npm test`** and expect all tests to pass.
- [ ] **Step 5: Commit** `package.json` and the math module/tests with `test: add communication signal calculations`.

### Task 2: Subject navigation and communication hub

**Files:**
- Create: `src/features/communication/chapters.js`
- Create: `src/pages/CommunicationHome.jsx`
- Modify: `src/pages/Home.jsx`
- Modify: `src/components/Layout.jsx`
- Modify: `src/App.jsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: none.
- Produces: `communicationChapters`, `getCommunicationChapter(id)`, `/communication`, and subject-level header/home navigation.

- [ ] **Step 1: Create the chapter registry** with the five approved identifiers, titles, outcomes, topic lists, and accent metadata; ensure `getCommunicationChapter` defaults to the first entry.
- [ ] **Step 2: Add routes and subject navigation** so Home, Signals & Systems, and Communication remain reachable without header overflow.
- [ ] **Step 3: Build the communication hub** with the animated system-chain introduction and ordered chapter cards linking to `/communication/lab?chapter=<id>`.
- [ ] **Step 4: Reshape the home page** into labelled Signals & Systems and Principles of Communication sections while retaining its 3D hero background.
- [ ] **Step 5: Run `npm run lint` and `npm run build`** and expect both to pass.
- [ ] **Step 6: Commit** the navigation and hub with `feat: add communication subject hub`.

### Task 3: Shared lab shell and analog modulation chapters

**Files:**
- Create: `src/pages/CommunicationLab.jsx`
- Create: `src/features/communication/Plot.jsx`
- Create: `src/features/communication/LabControls.jsx`
- Create: `src/features/communication/CommunicationSystemLab.jsx`
- Create: `src/features/communication/AmplitudeModulationLab.jsx`
- Create: `src/features/communication/SidebandsLab.jsx`
- Modify: `src/App.jsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: `communicationChapters`, `getCommunicationChapter(id)`, AM/path helpers from Task 1.
- Produces: `/communication/lab`, `Plot({ series, xLabel, yLabel })`, `RangeControl(props)`, `SegmentedControl(props)`, and visualizers for chapter ids `system`, `am`, and `sidebands`.

- [ ] **Step 1: Build the lab shell** with query-driven tabs, back link, visual stage, learning panel, formula, live observation, and “Try this” prompt.
- [ ] **Step 2: Implement the communication-system lab** with animated stage blocks, bounded noise control, and live receiver-quality observation.
- [ ] **Step 3: Implement the AM lab** with message/carrier/modulated SVG plots, frequency and modulation-index controls, envelope-detector mode, and over-modulation explanation.
- [ ] **Step 4: Implement the sidebands lab** with AM, DSB-SC, SSB, VSB, and QAM modes plus mode-responsive waveform, spectrum, bandwidth, and coherent-detection guidance.
- [ ] **Step 5: Run `npm test`, `npm run lint`, and `npm run build`** and expect all to pass.
- [ ] **Step 6: Commit** the shared shell and analog labs with `feat: add interactive modulation labs`.

### Task 4: Angle modulation and sampling/noise chapters

**Files:**
- Create: `src/features/communication/AngleModulationLab.jsx`
- Create: `src/features/communication/SamplingNoiseLab.jsx`
- Modify: `src/pages/CommunicationLab.jsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: angle/sampling/quantization helpers from Task 1 and shared controls/plot from Task 3.
- Produces: visualizers for chapter ids `angle` and `sampling`.

- [ ] **Step 1: Implement the angle-modulation lab** with FM/PM selection, message/carrier/index controls, live waveform, NBFM/WBFM state, Carson bandwidth, PLL/capture-effect teaching notes, and pre-emphasis/de-emphasis guidance.
- [ ] **Step 2: Implement the sampling/noise lab** with continuous wave, sample stems, quantized points, reconstruction path, frequency/rate/bit/noise controls, Nyquist state, levels, and estimated quantization SNR.
- [ ] **Step 3: Add conceptual topic rails** for PAM/TDM/PPM/PCM/delta modulation and noise categories without presenting them as separate full simulations.
- [ ] **Step 4: Exercise control extremes** and ensure all paths and numeric readouts remain finite.
- [ ] **Step 5: Run `npm test`, `npm run lint`, and `npm run build`** and expect all to pass.
- [ ] **Step 6: Commit** the remaining chapters with `feat: complete communication learning labs`.

### Task 5: Responsive, accessibility, and end-to-end verification

**Files:**
- Modify: `src/index.css`
- Modify: relevant communication files only if verification exposes defects.
- Modify: `README.md`

**Interfaces:**
- Consumes: all routes and modules from Tasks 1–4.
- Produces: a verified responsive experience and updated project documentation.

- [ ] **Step 1: Add keyboard focus and reduced-motion CSS** and ensure every form control has an explicit accessible label.
- [ ] **Step 2: Verify desktop flow** from `/` → `/communication` → every chapter, including browser back/forward and an invalid chapter query.
- [ ] **Step 3: Verify a narrow mobile viewport** with accessible horizontal chapter navigation, stacked panels, and no clipped controls.
- [ ] **Step 4: Update `README.md`** with the new subject, chapters, and local test commands.
- [ ] **Step 5: Run final `npm test`, `npm run lint`, and `npm run build`** and expect all to pass.
- [ ] **Step 6: Start `npm run dev -- --host 127.0.0.1`**, confirm the server responds, and provide the localhost URL without pushing or deploying.

