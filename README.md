# SigZag – Interactive Signals & Communication Visualizer 🌊

SigZag is an interactive, browser-based educational tool designed to help engineering students build intuition for signals, systems, and communication engineering.

Instead of staring at static 2D plots in textbooks, this app allows you to explore functions dynamically, change signal parameters on the fly, and visualize transformations in interactive 3D space.

## Features & Modules

### Principles of Communication

A separate beginner-friendly subject path is available from the home page. It contains five guided labs:

1. **Communication System** — follow a message through transmitter, noisy channel, receiver, and destination.
2. **Amplitude Modulation** — manipulate message/carrier frequencies and see under-, full-, and over-modulation.
3. **Sidebands & Multiplexing** — compare AM, DSB-SC, SSB, VSB, and QAM in time and frequency.
4. **Angle Modulation** — contrast FM and PM, modulation index, bandwidth, PLL tracking, and noise behavior.
5. **Sampling, Quantization & Noise** — explore Nyquist sampling, aliasing, bit depth, PCM, and quantization SNR.

Each lab combines an interactive visual, a compact formula, a live observation, and a beginner-oriented “Try this” prompt.

### Signals & Systems

### 1. Convolution
Watch two signals slide and multiply over time to intuitively understand continuous time convolution.
- *Interactive sliders for Signal f(t) and g(t) amplitude, length, and time-shift.*

### 2. Fourier Transform
See how a time-domain signal is wrapped around a frequency axis in 3D to reveal its hidden frequency components (Center of Mass).
- *Interactive sliders for Winding Frequency, Signal Amplitude, and Signal Frequency.*

### 3. Fourier Series
Visualize how summing individual sine and cosine waves (harmonics) mathematically reconstructs any periodic signal (like Square or Sawtooth waves).
- *Adjust the number of harmonics (N) to see the Gibbs phenomenon and the resulting wave.*

### 4. Laplace Transform
Explore the complex s-plane to physically see how system stability maps to 3D surface poles and zeros.

### 5. Z-Transform
Examine discrete systems on the complex z-plane and how the unit circle boundary explicitly defines system stability.

## User Experience 
- **Parallax 3D Engine**: The camera intelligently tracks your mouse position to give life to the 3D planes without requiring manual dragging.
- **Glassmorphic UI**: Premium styling that sits seamlessly on top of mathematical diagrams.

## Tech Stack
- **Frontend Framework**: [React.js](https://react.dev/) + [Vite](https://vitejs.dev/)
- **3D Rendering**: [Three.js](https://threejs.org/) via [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber/) and [@react-three/drei](https://github.com/pmndrs/drei)

## How to Run Locally

First, ensure you have [Node.js](https://nodejs.org/) installed.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Anagh-Pellissery/sigzag.git
   cd sigzag
   ```

2. **Install the dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **View the App:**
   Open your browser and navigate to `http://localhost:5173`.

## Local checks

```bash
npm test
npm run lint
npm run build
```
