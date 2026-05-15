// Three.js primitives and render quality helpers.
import {
  Scene,
  WebGLRenderer,
  MathUtils,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  PCFSoftShadowMap,
} from 'three';
// Lightweight UI controls panel for live tweaking.
import GUI from 'lil-gui';
// Performance panel (FPS, frame time).
import Stats from 'stats.js';

// Shared runtime state container (template-style store).
import store from './store';
// Camera class abstraction.
import Camera from './Camera';
// Scene/content module (robot, shader mesh, lighting, interactions).
import Stage from './Stage';
// Post-processing module (composer + bloom).
import Postprocessing from './Postprocessing';

export default class App {
  // Renderer instance that draws WebGL frames.
  #gl;
  // Perspective camera used by the scene.
  #camera;
  // Root Three.js scene graph.
  #scene;
  // Runtime performance monitor.
  #stats;
  // Debug controls panel.
  #gui;
  // Encapsulated scene content and logic.
  #stage;
  // Encapsulated post-processing chain.
  #postprocessing;

  constructor() {
    // Kick off application initialization immediately.
    this.#init();
  }

  async #init() {
    // Load textures, model, and HDR map before scene setup.
    await store.resouces.load();

    // Find the canvas where WebGL should render.
    const canvas = document.querySelector('#webgl-canvas');
    // Safeguard in case the expected DOM element is missing.
    if (!canvas) return;

    // RENDERER
    // Configure anti-aliasing and request high-performance GPU mode.
    this.#gl = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    // Enable soft shadow maps globally.
    this.#gl.shadowMap.enabled = true;
    this.#gl.shadowMap.type = PCFSoftShadowMap;
    // Output in sRGB for correct display color conversion.
    this.#gl.outputColorSpace = SRGBColorSpace;
    // Filmic tone mapping for HDR-like highlight rolloff.
    this.#gl.toneMapping = ACESFilmicToneMapping;
    // Slight exposure boost for the chosen lighting setup.
    this.#gl.toneMappingExposure = 1.15;

    // CAMERA
    // Initial camera aspect ratio based on current viewport.
    const aspect = window.innerWidth / window.innerHeight;
    // FOV 45, near 0.1, far 100.
    this.#camera = new Camera(45, aspect, 0.1, 100);
    // Place camera at a medium distance with slight top-down angle.
    this.#camera.position.set(0, 2.8, 9.2);

    // SCENE
    this.#scene = new Scene();

    // STORE
    // Expose core runtime references to all modules.
    store.gl = this.#gl;
    store.scene = this.#scene;
    store.camera = this.#camera;

    // STATS
    this.#stats = new Stats();
    // Attach the FPS panel to the page.
    document.body.appendChild(this.#stats.dom);

    // GUI
    this.#gui = new GUI({ title: 'Scene Controls' });

    // POSTPROCESSING
    this.#postprocessing = new Postprocessing();
    // SCENE CONTENT
    this.#initScene();

    // Ensure renderer/camera/composer dimensions match viewport.
    this.#initGUI();
    this.#resize();

    // ANIMATE
    // Start render loop and install window listeners.
    this.#animate();
    this.#initEvents();
  }

  #initScene() {
    // Create stage with dependencies it needs.
    const stage = new Stage({
      scene: this.#scene,
      camera: this.#camera,
      postprocessing: this.#postprocessing,
    });

    // Build meshes/lights/controls and store the instance.
    stage.init();
    this.#stage = stage;
  }

  #initGUI() {
    // Tunable values exposed in debug UI.
    const params = {
      bloomStrength: this.#postprocessing.bloom.strength,
      ringColor: '#58b6ff',
      exposure: this.#gl.toneMappingExposure,
    };

    // Bloom strength slider.
    this.#gui.add(params, 'bloomStrength', 0, 1, 0.01).onChange((v) => {
      this.#postprocessing.bloom.strength = v;
    });

    // Ring base/emissive color picker.
    this.#gui.addColor(params, 'ringColor').onChange((v) => {
      this.#stage.ringMaterial.color.set(v);
      this.#stage.ringMaterial.emissive.set(v);
    });

    // Tone mapping exposure slider.
    this.#gui.add(params, 'exposure', 0.6, 1.8, 0.01).onChange((v) => {
      this.#gl.toneMappingExposure = v;
    });
  }

  animateRobot() {
    // Public API: request one robot animation burst.
    this.#stage.animateRobot();
  }

  changeVersion() {
    // Public API: toggle scene color/lighting mood.
    this.#stage.toggleVersion();
  }

  onMouseMove(v) {
    // Public API: update mouse static coordinates in store space.
    store.mouse.onMouseMove(v);
  }

  onWheel(state) {
    // Public API: update template-style scroll accumulator.
    store.helpers.scroll.static += state.delta[1];
    // Forward wheel info to stage-specific interaction logic.
    this.#stage.onWheel(state);
  }

  onClick() {
    // Public API: run stage raycast click handler.
    this.#stage.onClick();
  }

  #resize = () => {
    // Current viewport dimensions.
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Persist size values in store for cross-module access.
    store.size.width = w;
    store.size.height = h;

    // Clamp DPR to balance visual sharpness and performance.
    const dpr = MathUtils.clamp(window.devicePixelRatio, 1, 2);
    // Update renderer pixel ratio.
    this.#gl.setPixelRatio(dpr);
    store.size.dpr = dpr;

    // Resize renderer output surface.
    this.#gl.setSize(w, h);

    // Keep post-processing internal render targets synced.
    if (this.#postprocessing) this.#postprocessing.setSize(w, h);
    // Keep camera projection matrix synced.
    if (this.#camera) this.#camera.resize(w, h);
  };

  #initEvents() {
    // React to viewport changes.
    window.addEventListener('resize', this.#resize);
  }

  #animate() {
    // Mark frame start in performance panel.
    this.#stats.begin();

    // Update elapsed time and delta values.
    store.time.update();

    // TEMPLATE-STYLE SMOOTH SCROLL
    // Save previous smooth value for delta computation.
    const prevScroll = store.helpers.scroll.smooth;
    // Exponential smoothing of raw scroll input.
    store.helpers.scroll.smooth = MathUtils.lerp(
      store.helpers.scroll.static,
      store.helpers.scroll.smooth,
      0.9,
    );
    // Smooth scroll velocity-like value.
    store.helpers.scroll.smoothDelta = store.helpers.scroll.smooth - prevScroll;
    // Mirror into shared uniform-like store value.
    store.uniforms.smoothDelta.value = store.helpers.scroll.smoothDelta;

    // Smooth mouse movement interpolation.
    store.mouse.update();

    // Update stage interactions and visual state.
    this.#stage.onMouseMove();
    this.#stage.update();

    // Render full post-processed frame.
    this.#postprocessing.render();
    // Mark frame end in performance panel.
    this.#stats.end();

    // Continue render loop.
    window.requestAnimationFrame(this.#animate.bind(this));
  }
}
