# Principles of Communication Visualizer

## Purpose

Extend SigZag from a Signals & Systems visualizer into a broader beginner-friendly engineering learning environment. The new subject area should help students build intuition for communication-system concepts by manipulating signals and immediately seeing changes in time-domain waveforms, frequency-domain spectra, and receiver behavior.

## Audience and success criteria

The primary audience is an engineering student meeting analog and digital communication concepts for the first time.

The feature succeeds when a student can:

- enter the communication subject directly from the home page;
- understand the end-to-end path from message source to recovered output;
- distinguish AM, DSB-SC, SSB, VSB, QAM, FM, and PM by sight;
- see how sampling rate, quantization depth, and noise affect reconstruction;
- change one parameter at a time and connect the visual change to a short explanation;
- use the experience comfortably on desktop and mobile.

## Recommended direction

Create a dedicated `/communication` subject hub and a consolidated `/communication/lab` learning workspace. The hub turns the supplied syllabus into five approachable chapters. The lab uses the same layout and interaction model across chapters so that students learn one interface rather than several unrelated pages.

This is intentionally not one route per syllabus bullet. Related concepts share a deep visualizer module with a small interface: the selected chapter and its controls. This keeps navigation shallow while concentrating calculations, explanatory copy, and visual behavior in one maintainable place.

## Information architecture

### Home page

The home page separates content into two clearly labelled subject collections:

- **Signals & Systems** — the five existing modules.
- **Principles of Communication** — a prominent subject card describing the new guided path and linking to `/communication`.

The site header keeps Home and adds compact subject-level navigation rather than listing every existing visualizer. This prevents the header from overflowing as the catalog grows.

### Communication hub

`/communication` introduces the communication chain and presents five ordered chapter cards:

1. Communication System
2. Amplitude Modulation
3. Sidebands & Multiplexing
4. Angle Modulation
5. Sampling, Quantization & Noise

Each card communicates the learning outcome, lists the covered syllabus concepts, and opens the matching lab state through a query parameter.

### Communication lab

`/communication/lab?chapter=<id>` provides:

- chapter navigation;
- a large animated visual stage;
- contextual controls;
- a plain-language explanation;
- a compact formula or rule;
- a guided “Try this” prompt;
- a live observation that describes the current parameter state.

Unknown or absent chapter identifiers fall back to the communication-system overview.

## Learning chapters

### 1. Communication System

Show a horizontal source → modulator/transmitter → channel → receiver/detector → destination chain. Animated pulses move through the blocks. A noise control changes channel disturbance and the quality indicator at the receiver. This establishes the mental model reused by later chapters.

### 2. Amplitude Modulation

Show the message, carrier, and modulated waveform together. Controls adjust message frequency, carrier frequency, modulation index, and detector view. The visualization calls out under-modulation, full modulation, and over-modulation, including why envelope detection fails when the modulation index exceeds one.

Covered concepts: AM time-domain description, spectrum intuition, switching modulation as multiplication, and envelope detection.

### 3. Sidebands & Multiplexing

Compare AM, DSB-SC, SSB, VSB, and QAM modes. The stage combines a time-domain signal with an animated spectrum whose carrier and sidebands appear or disappear by mode. Mode-specific explanations connect bandwidth and power efficiency to each spectrum.

Covered concepts: DSB-SC, coherent detection, Costas receiver intuition, QAM, SSB, VSB, frequency translation, and frequency-division multiplexing.

### 4. Angle Modulation

Animate a carrier whose instantaneous spacing or phase changes with the message. Controls select FM or PM, message frequency, carrier frequency, and modulation index. A bandwidth indicator contrasts narrowband and wideband FM and introduces Carson’s rule.

Covered concepts: FM/PM definitions, NBFM/WBFM, bandwidth, FM generation and demodulation intuition, PLL tracking, capture effect, pre-emphasis, and de-emphasis.

### 5. Sampling, Quantization & Noise

Show a continuous signal, sampling stems, quantized samples, and reconstructed output. Controls adjust signal frequency, sampling rate, bit depth, and noise. Clear state labels identify safe sampling, near-Nyquist operation, and aliasing. A quantization staircase and live SNR/level readout make resolution tradeoffs visible.

Covered concepts: sampling, PAM, TDM, pulse-position modulation intuition, quantization, PCM stages, delta modulation, adaptive delta modulation, and noise sources/effects.

## Visual and interaction design

Retain the existing black background, glass panels, Inter typography, cyan primary accent, and magenta signal accent. Add violet and amber as secondary educational colors while preserving the established identity.

Communication pages use subtle background grids, glowing waveform lines, spectrum bars, and animated signal particles. Motion communicates signal flow and responds to controls; it is not decorative-only. Respect `prefers-reduced-motion` and keep text readable without relying on animation.

Controls use semantic labels and native inputs. Buttons, tabs, and links have visible keyboard focus. Canvas-style visuals are implemented as accessible DOM/SVG where practical so that labels remain legible, responsive, and testable.

## Module design

The external seam is the chapter identifier supplied to the lab. A chapter registry maps each identifier to navigation metadata and its visualizer implementation. The interface remains small: callers only select a chapter, while equations, defaults, controls, observations, and rendering stay local to that visualizer.

Shared display modules provide:

- waveform generation and SVG path conversion;
- plot axes and labels;
- reusable sliders and segmented controls;
- chapter framing, explanation, and observation panels.

Do not introduce hypothetical adapters or a state-management dependency. State is local to each chapter because chapters do not yet share persistent user progress.

## Responsive behavior

On wide screens the visual stage and learning panel form a two-column workspace. On narrow screens they stack, chapter navigation scrolls horizontally, and controls use a single-column layout. The home page and communication hub use responsive cards without absolute positioning that could clip long content.

## Error handling

All visualizers use bounded numeric controls and safe calculation defaults. Invalid chapter query values fall back to the overview. Visual output remains meaningful at minimum and maximum parameter values. No network data is required, so there are no runtime loading or API error states.

## Verification

- Add focused tests if a test runner is already introduced during implementation; otherwise verify pure calculations through build-time/static checks and browser interaction.
- Run ESLint and the production build.
- Exercise every chapter at its control extremes.
- Verify direct URLs and browser back/forward navigation.
- Inspect desktop and mobile layouts.
- Check keyboard focus, reduced motion behavior, and basic contrast.

## Key assumptions to validate

- A guided sequence is easier for beginners than a flat catalog of syllabus terms.
- Five rich labs teach more effectively than many shallow demonstrations.
- SVG/DOM plots provide enough visual depth while improving clarity and mobile usability over using 3D for every concept.

These assumptions can be validated by asking beginner students to explain what changed after completing each “Try this” prompt.

## Not doing in this release

- Detailed circuit-level implementations of PLLs, superheterodyne receivers, or detector hardware — these would distract from the signal-level mental model.
- Separate full visualizers for stereo multiplexing, MPEG, vocoders, PPM detection, DPCM, and adaptive delta modulation — these remain represented conceptually and are candidates for later chapters.
- Accounts, saved progress, quizzes, or analytics — they add infrastructure without improving the first learning interaction.
- New backend services or dependencies — all required calculations run locally in the browser.

