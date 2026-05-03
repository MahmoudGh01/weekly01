# Three.js Robot Demo

A standalone 3D web application showcasing an animated robot model with interactive lighting, post-processing, and GUI controls. Built using an object-oriented architecture to manage rendering, scenes, and resource loading cleanly.

## 🌟 Features

- **3D Model Loading & Animation**: Uses `GLTFLoader` and `AnimationMixer` to load the robot model and trigger random skeletal animations on click.
- **Environment Mapping & HDR**: Utilizes `RGBELoader` to load high dynamic range (HDR) textures for realistic reflections and lighting.
- **Lighting & Shadows**: Implements dynamic `DirectionalLight` with soft shadows (`PCFSoftShadowMap`) and `AmbientLight` for a grounded aesthetic.
- **Post-Processing**: Uses `EffectComposer` with `UnrealBloomPass` to give emissive materials (like the base ring) a glowing effect.
- **Interactions & GSAP Animations**: 
  - Mouse movement dynamically influences the light position using `gsap`.
  - CTA button animates the glowing ring and plays random model animations.
  - Theme switching transitions (smoothly animating background colors and environment intensity).
- **Debug & Controls**: Integrates `lil-gui` for real-time adjustments (Bloom strength, ring colors, and helper visibility) and `stats.js` for monitoring performance (FPS, MS).
- **OOP Architecture**: Code is structured modularly with a main `App` class for lifecycle/rendering and a `Resources` singleton for asynchronous asset loading using `Promise.all`.

## 🛠️ Stack & Versions

- **Vite**: `^8.0.10`
- **Three.js**: `^0.184.0`
- **GSAP**: `^3.15.0`
- **lil-gui**: `^0.21.0`
- **stats.js**: `^0.17.0`

## 🚀 Installation & Setup

1. **Clone the repository** (or navigate to the project directory):
   ```bash
   cd weekly01
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   *The application will be served locally, typically at `http://localhost:5173/`.*

4. **Build for production** (optional):
   ```bash
   npm run build
   ```

## 🎮 Usage
- **Orbit Controls**: Click and drag to rotate the camera around the robot. Scroll to zoom.
- **Mouse Move**: Move your cursor around to see the directional light follow the mouse position.
- **GUI Controls**: Use the control panel on the top right to change the glow effect, toggle lighting/grid helpers, or change the ring color.
- **Play Animation Button**: Click the button in the UI overlay to play a random robot animation and toggle the scene theme (Light/Dark mode) smoothly.