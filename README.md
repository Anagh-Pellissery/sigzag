<div align="center">

# SigZag

### An interactive lab for Signals & Systems, Communication, and Antenna Design

Students learn each idea by watching it move: an animated lesson first, then a live simulator they control.

**[Open the live site → sigzag.vercel.app](https://sigzag.vercel.app)**

![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white&labelColor=20232a)
![Three.js](https://img.shields.io/badge/Three.js-3D%20simulations-ffffff?logo=threedotjs&logoColor=white&labelColor=20232a)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white&labelColor=20232a)
![Runs in the browser](https://img.shields.io/badge/runs-100%25%20in%20the%20browser-3bf3a1?labelColor=20232a)
![No install](https://img.shields.io/badge/install-none-00f0ff?labelColor=20232a)

<br>

<img src="docs/screenshots/home.jpg" alt="SigZag home page: Learn signals by watching them move" width="900">

</div>

---

## Contents

- [Why SigZag](#why-sigzag)
- [What's inside](#whats-inside)
- [One learning flow for every topic](#one-learning-flow-for-every-topic)
- [Tour](#tour)
- [The signal playground](#the-signal-playground)
- [How accurate is it?](#how-accurate-is-it)
- [Roadmap](#roadmap)
- [Working with us](#working-with-us)
- [Technology](#technology)
- [Run it locally](#run-it-locally)
- [Project structure](#project-structure)

---

## Why SigZag

Signals, communication and antenna courses are taught mostly as equations on a board. Students can often *calculate* a convolution or an S11 value without ever *seeing* what it means.

SigZag closes that gap:

| | |
|---|---|
| 🎬 **See it first** | Every topic opens with a short animated lesson that builds the idea step by step. |
| 🎛️ **Then control it** | A live simulator follows, where every slider updates the waveform, spectrum, pole map or radiation pattern instantly. |
| 🧪 **Then try it yourself** | A hands-on playground lets students build their own signals and see exactly what each processing step does. |
| 🌐 **Nothing to install** | It runs entirely in the browser, on laptops and phones, with no accounts, no server and no running costs. |

---

## What's inside

**19 topics across three subjects**, plus an open signal playground.

<div align="center">
<img src="docs/screenshots/subjects.jpg" alt="The three subjects and the playground" width="820">
</div>

### 📈 Signals & Systems: 5 topics

| Topic | What students do |
|---|---|
| [**Convolution**](https://sigzag.vercel.app/convolution) | Flip a kernel, slide it across a signal, and watch the overlap area become the output, in 3D. |
| [**Fourier Transform**](https://sigzag.vercel.app/fourier) | Wind a signal around a circle and find the frequencies where its centre of mass jumps out. |
| [**Fourier Series**](https://sigzag.vercel.app/fourier-series) | Stack harmonics one by one and watch a square wave appear, including the Gibbs overshoot. |
| [**Laplace Transform**](https://sigzag.vercel.app/laplace) | Move poles on the s-plane over a 3D \|H(s)\| surface, with a live *stable / unstable* verdict. |
| [**Z-Transform**](https://sigzag.vercel.app/ztransform) | Place poles inside or outside the unit circle and see discrete-time stability change. |

### 📡 Principles of Communication: 5 chapters

| Chapter | What students do |
|---|---|
| [**Communication System**](https://sigzag.vercel.app/communication/lab?chapter=system) | Follow one message from source → transmitter → noisy channel → receiver. |
| [**Amplitude Modulation**](https://sigzag.vercel.app/communication/lab?chapter=am) | Shape the envelope, run an envelope detector, and break it with over-modulation. |
| [**Sidebands & Multiplexing**](https://sigzag.vercel.app/communication/lab?chapter=sidebands) | Compare DSB-SC, SSB, VSB and QAM bandwidth, and stack channels with FDM. |
| [**Angle Modulation**](https://sigzag.vercel.app/communication/lab?chapter=angle) | NBFM vs. WBFM, Carson's rule, PLL tracking and pre-emphasis. |
| [**Sampling, Quantization & Noise**](https://sigzag.vercel.app/communication/lab?chapter=sampling) | Cross the Nyquist limit, see aliasing, quantize to PCM, and measure SNR. |

### 📶 Antenna Design: 9 chapters, one real design

All nine chapters follow a single worked example: **a 9.5 GHz microstrip patch on a 1.5 mm, εr 3.5 substrate, covering 8.5–10.5 GHz, combined into a 2×2 array.**

| # | Chapter | Covers |
|---|---|---|
| 1 | [Radiation & Patterns](https://sigzag.vercel.app/antenna/lab?chapter=radiation) | Lobes, nulls, beamwidth, directivity, E/H-plane cuts, 3D patterns |
| 2 | [Lines, Impedance & S11](https://sigzag.vercel.app/antenna/lab?chapter=line-match) | Microstrip Z₀, reflection coefficient, VSWR, return loss |
| 3 | [Resonance & Bandwidth](https://sigzag.vercel.app/antenna/lab?chapter=bandwidth) | −10 dB band, Q factor, dual resonance |
| 4 | [Microstrip Patch Design](https://sigzag.vercel.app/antenna/lab?chapter=patch) | Width, length, fringing ΔL, inset feed to 50 Ω |
| 5 | [Cavity Modes & Shorting Pins](https://sigzag.vercel.app/antenna/lab?chapter=modes) | TM₁₀ vs TM₀₂, surface currents, mode suppression |
| 6 | [Matching & Feed Networks](https://sigzag.vercel.app/antenna/lab?chapter=feed) | Quarter-wave transformers, T-junctions, corporate feeds |
| 7 | [Arrays & Beam Shape](https://sigzag.vercel.app/antenna/lab?chapter=array) | Array factor, spacing, side lobes, grating lobes, beam steering |
| 8 | [Polarization & Cross-Pol](https://sigzag.vercel.app/antenna/lab?chapter=polarization) | Linear / circular / elliptical, axial ratio, mirrored elements |
| 9 | [Sweeps & Optimizers](https://sigzag.vercel.app/antenna/lab?chapter=tuning) | Parameter sweeps, Nelder–Mead optimization, local minima |

---

## One learning flow for every topic

Every one of the 19 topics uses the same four steps, so students always know where they are:

| Step | What happens |
|---|---|
| **1 · Learn** | A captioned, animated lesson with play, pause and scene steps. Checkpoints pause the lesson until the student has tried the idea. |
| **2 · Simulate** | The topic's interactive 2D or 3D simulator with live controls and readouts. |
| **3 · Your Turn** | The signal playground, pre-loaded for that topic, so students can change the input and the processing themselves. |
| **? · Understand** | A side panel with the key equation, a plain-language explanation, things to try, and related concepts. |

---

## Tour

### Learn: animated lessons

<div align="center">
<img src="docs/screenshots/convolution-lesson.jpg" alt="Animated convolution lesson: the flipped kernel slides across the pulse and the output is traced below" width="860">
<p><sub><b>Convolution lesson.</b> The flipped kernel h(t − τ) slides across the input, the overlap is shaded, and its area is traced out as y(t).</sub></p>
</div>

### Simulate: interactive 2D and 3D labs

<table>
<tr>
<td width="50%"><img src="docs/screenshots/convolution-simulate.jpg" alt="3D convolution simulator"><br><sub><b>Convolution in 3D.</b> Pick any two signals, scrub the shift t, and watch (f * g)(t) build up.</sub></td>
<td width="50%"><img src="docs/screenshots/laplace.jpg" alt="Laplace s-plane with stability verdict"><br><sub><b>Laplace s-plane.</b> Move the poles with the sliders over the |H(s)| surface; the stability verdict updates live.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/communication-am.jpg" alt="Amplitude modulation simulator"><br><sub><b>Amplitude modulation.</b> Message, carrier and AM signal together, with an envelope-detector view.</sub></td>
<td width="50%"><img src="docs/screenshots/antenna-pattern-3d.jpg" alt="3D radiation pattern of the patch antenna"><br><sub><b>Patch radiation pattern.</b> The 3D pattern of the worked-example patch: 7.2 dBi, with the field falling to zero along the ground.</sub></td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/antenna-patch-design.jpg" alt="Microstrip patch designer showing a 50 ohm match" width="860">
<p><sub><b>Patch designer.</b> Enter a frequency and substrate and get the dimensions, then slide the inset feed until the input matches 50 Ω.</sub></p>
</div>

### Works on phones too

<div align="center">
<img src="docs/screenshots/mobile.jpg" alt="SigZag on a phone" width="300">
</div>

---

## The signal playground

An open workspace at **[sigzag.vercel.app/playground](https://sigzag.vercel.app/playground)** where students build a signal, pass it through a chain of processing steps, and see what each step does.

<div align="center">
<img src="docs/screenshots/playground-aliasing.jpg" alt="Playground running the aliasing experiment" width="900">
<p><sub><b>Guided experiment: "Catch aliasing in the act".</b> A 6 Hz sine sampled at 9.8 Hz turns into a slower, false wave, and the panel says why.</sub></p>
</div>

**1 · Build the input three ways**
- **Presets:** sine, square, triangle, Gaussian, sinc, step, pulse, impulse, exponential.
- **Wave builder:** add simple waves together (*x(t) = wave 1 + wave 2 + …*), each with its own shape, height, frequency and delay.
- **Formula:** type any expression, e.g. `sin(2*pi*3*t) + 0.4*square(2*pi*t)`.

**2 · Chain processing steps**
Amplitude · time shift · time scale · add · multiply · sampling · quantization · AM · FM · noise · convolution (moving average, triangle, Gaussian, echo and edge-detector kernels). Each step shows its equation, a plain-English explanation, and *what to notice*.

**3 · Observe**
Click any block in the chain to compare the signal just before and just after that step, in time and frequency, on shared axes. Readouts show peak, RMS and strongest frequency before → after, and sampling shows the live Nyquist limit.

**Six guided experiments** load a ready-made setup with three steps to follow: aliasing, AM over-modulation, filtering noise, the quantization staircase, why operation order matters, and building a mixer.

<div align="center">
<img src="docs/screenshots/playground-wave-builder.jpg" alt="Wave builder: a square wave built from odd harmonics" width="900">
<p><sub><b>Wave builder.</b> Four odd harmonics (1, 3, 5, 7 Hz) add up to a square wave, and the spectrum shows each one.</sub></p>
</div>

> **Safe by design.** Formulas are parsed into a bounded syntax tree and evaluated by our own interpreter. They are never passed to `eval` or `Function`. Expressions are limited to 512 tokens and depth 48, and invalid input shows a located error while the last valid signal stays on screen.

---

## How accurate is it?

SigZag is a teaching tool, and it is honest about its models.

- **Signals & Communication** use the exact textbook mathematics: numerical convolution, discrete Fourier transforms, pole-zero evaluation of H(s) and H(z), and standard AM/FM/sampling equations.
- **Antennas** use closed-form textbook models: microstrip line equations, the transmission-line and cavity models of a patch, resonant-circuit S11, and the uniform array factor. The patch radiation pattern uses the electric-current cavity model on a grounded dielectric slab (Bahl & Bhartia; Jackson & Alexopoulos), so it accounts for εr and substrate height.
- These models show **how each dimension changes the result**. They are **not a full-wave solver**, and their numbers will differ from HFSS, CST or openEMS. Adding full-wave electromagnetic simulation is the first item on our roadmap.

Every model is covered by automated tests that check it against textbook values, such as the half-wave dipole's 2.15 dBi directivity, the −13 dB side lobes of a uniform array, and Gibbs overshoot in a truncated Fourier series.

---

## Roadmap

### 1 · Electromagnetic simulations
Move from closed-form models to field solvers that run in the browser:
- **2D FDTD solver** (WebGL/WebGPU) to watch Maxwell's equations evolve: plane waves, reflection and refraction at interfaces, diffraction, and standing waves.
- **Waveguides and cavities:** live field plots of TE/TM modes and cut-off frequencies.
- **Transmission-line transients:** pulses travelling down a line, reflections and TDR.
- **Full-wave patch analysis**, compared side by side with the current closed-form models, so students see where the textbook approximations hold and where they fail.

### 2 · Digital communication and modulation schemes
- **ASK, FSK, BPSK, QPSK, M-PSK, 16-QAM and 64-QAM**, with animated constellation diagrams.
- **Eye diagrams, pulse shaping** (raised cosine) and **matched filtering**.
- **BER vs. Eb/N₀** curves from live Monte-Carlo simulation, compared with theory.
- **OFDM:** subcarriers, cyclic prefix, and why it beats multipath.

### 3 · More communication subjects
- **Information theory:** entropy, mutual information and Shannon channel capacity.
- **Source and channel coding:** Huffman coding, Hamming codes, and convolutional codes with Viterbi decoding.
- **Multiple access:** TDMA, FDMA and CDMA.
- **Wireless channels:** path loss, multipath, fading and link budgets.
- **Applied systems:** radar fundamentals and satellite links.

---

## Working with us

We are looking for research groups and institutions to collaborate with in three ways:

1. **Validate the models** against your measurement data and full-wave tools.
2. **Pilot SigZag in a course**, and measure how quickly students reach understanding with and without it.
3. **Co-develop modules** that turn your research areas, designs or lab setups into interactive lessons.

To get in touch, open an issue on this repository or contact [@Anagh-Pellissery](https://github.com/Anagh-Pellissery) on GitHub.

---

## Technology

| Layer | Choice |
|---|---|
| UI | React 19, React Router 7 |
| 3D | Three.js, React Three Fiber, Drei |
| Build | Vite 8 |
| Plots | Hand-written SVG (no charting library), so plots stay fast and precise |
| Maths | Pure JavaScript modules shared by the UI and the tests |
| Tests | Node's built-in test runner (`node --test`) |
| Hosting | Static files on Vercel: no backend, database or accounts |

**Built to be easy to deploy:**
- 100% client-side; it can be hosted on any static web server, including a university intranet.
- Fonts are bundled, so pages and 3D labels load without third-party requests.
- No analytics, no tracking and no data collection.
- Keyboard accessible, with captions, `aria-live` announcements, and a reduced-motion mode.

---

## Run it locally

Requires a current [Node.js](https://nodejs.org) installation.

```bash
git clone https://github.com/Anagh-Pellissery/sigzag.git
cd sigzag
npm install
npm run dev
```

Then open **http://localhost:5173**.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server with live reload |
| `npm test` | Run the maths and logic test suite |
| `npm run lint` | Check the code with ESLint |
| `npm run build` | Build the production site into `dist/` |
| `npm run preview` | Serve the production build locally |

---

## Project structure

```text
src/
├── pages/                    Route-level pages (home, subject homes, topic pages, playground)
├── components/               Layout and shared hero figures
└── features/
    ├── studio/               The shared Learn → Simulate → Your Turn → Understand flow
    ├── playground/           Signal engine, safe formula parser, wave builder, processing chain
    ├── communication/        Communication chapters, maths and simulators
    └── antenna/              Antenna chapters, maths (patch, lines, arrays, patterns) and simulators
docs/screenshots/             Images used in this README
```

Each `*Math.js` module is pure and has a matching `*.test.js` file, so every equation the site shows is checked by `npm test`.

---

<div align="center">

**[Try SigZag → sigzag.vercel.app](https://sigzag.vercel.app)**

<sub>Built by <a href="https://github.com/Anagh-Pellissery">Anagh Pellissery</a></sub>

</div>
