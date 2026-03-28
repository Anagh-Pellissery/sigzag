# SigZag – Interactive Signals & Systems Visualizer 🌊

SigZag is an interactive, browser-based 3D educational tool designed to help engineering students build geometric intuition for complex mathematical signals and systems. 

Instead of staring at static 2D plots in textbooks, this app allows you to explore functions dynamically, change signal parameters on the fly, and visualize transformations in interactive 3D space.

## Features & Modules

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
