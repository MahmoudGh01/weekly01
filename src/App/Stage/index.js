// Three.js building blocks used to construct and animate the stage.
import {
  Group,
  DirectionalLight,
  AmbientLight,
  CylinderGeometry,
  MeshStandardMaterial,
  Mesh,
  TorusGeometry,
  AnimationMixer,
  LoopOnce,
  Raycaster,
  ShaderMaterial,
  SphereGeometry,
  DoubleSide,
  AdditiveBlending,
  Color,
  EquirectangularReflectionMapping,
  Vector3,
  MathUtils,
} from 'three';
// Animation/tween engine for interactions and transitions.
import { gsap } from 'gsap';
// Camera controls for orbiting around the subject.
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
// Shared runtime state container.
import store from '../store';
// Custom energy shell vertex shader.
import vertexEnergy from './shaders/energy/vertex';
// Custom energy shell fragment shader.
import fragmentEnergy from './shaders/energy/frag';

// Presets used to toggle scene mood.
const CONFIG = {
  light: {
    backgroundColor: 0x112338,
    envmapIntensity: 0.75,
    lightIntensity: 2.4,
  },
  dark: {
    backgroundColor: 0x04070f,
    envmapIntensity: 0.35,
    lightIntensity: 1.2,
  },
};

export default class Stage {
  // Scene reference passed by app bootstrap.
  #scene;
  // Camera reference passed by app bootstrap.
  #camera;
  // Orbit controls instance.
  #controls;
  // Postprocessing module reference (for bloom access).
  #postprocessing;

  // Parent group for subject + shader shell (parallax target).
  #parentGroup;
  // Scene light references.
  #lights;
  // Animation mixer for robot clips.
  #mixer;
  // Named clip actions cache.
  #animations;
  // Currently active clip action.
  #currentAction;
  // Interactive floor ring mesh.
  #ring;
  // Ring material (GUI + tween target).
  #ringMat;
  // Custom shader shell mesh.
  #energySphere;
  // Shader uniforms object.
  #shaderUniforms;
  // Raycaster for click picking.
  #raycaster;
  // Current style mode key (`light` or `dark`).
  #version;
  // Focus-mode toggle state.
  #focusMode;

  constructor({ scene, camera, postprocessing }) {
    // Dependency injection from App.
    this.#scene = scene;
    this.#camera = camera;
    this.#postprocessing = postprocessing;

    // Core containers and state.
    this.#parentGroup = new Group();
    this.#lights = { ambient: null, directional: null };
    this.#animations = {};
    this.#version = 'light';
    this.#raycaster = new Raycaster();
    this.#focusMode = false;
    // Shader uniform values (time from shared store + interactive pulse/colors).
    this.#shaderUniforms = {
      uTime: store.uniforms.time,
      uPulse: { value: 0 },
      uColorA: { value: new Color('#33ddff') },
      uColorB: { value: new Color('#245dff') },
    };
  }

  init() {
    // Build controls, meshes, and lights.
    this.#initControls();
    this.#initScene();
    this.#initLights();
  }

  #initControls() {
    // Orbit controls with damping and constrained distance range.
    this.#controls = new OrbitControls(this.#camera, store.gl.domElement);
    this.#controls.enableDamping = true;
    this.#controls.enablePan = false;
    this.#controls.minDistance = 5.5;
    this.#controls.maxDistance = 13;
    this.#controls.target.set(0, 1.25, 0);
  }

  #initScene() {
    // Grab preloaded robot glTF.
    const robotData = store.resouces.get('robot');
    const robot = robotData.scene;

    // Ensure all robot meshes can cast/receive shadows.
    robot.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) child.material.envMapIntensity = 1;
      }
    });

    // Build animation mixer and action map.
    this.#mixer = new AnimationMixer(robot);
    robotData.animations.forEach((clip) => {
      this.#animations[clip.name] = this.#mixer.clipAction(clip);
    });
    // Start idle loop if available.
    if (this.#animations.Idle) {
      this.#currentAction = this.#animations.Idle;
      this.#currentAction.play();
    }

    // Add robot into a parent group for easy global parallax offset.
    this.#parentGroup.add(robot);

    // Ground platform.
    const groundGeo = new CylinderGeometry(5, 5, 0.5, 64);
    const groundMat = new MeshStandardMaterial({
      color: 0x20242f,
      roughness: 0.22,
      metalness: 0.55,
    });
    const ground = new Mesh(groundGeo, groundMat);
    ground.position.y = -0.25;
    ground.castShadow = true;
    ground.receiveShadow = true;
    this.#scene.add(ground);

    // Interactive floor ring (raycast target + emissive accent).
    const ringGeo = new TorusGeometry(5, 0.05, 16, 100);
    this.#ringMat = new MeshStandardMaterial({
      color: '#58b6ff',
      emissive: '#58b6ff',
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.75,
    });
    this.#ring = new Mesh(ringGeo, this.#ringMat);
    this.#ring.rotation.x = Math.PI / 2;
    this.#ring.name = 'ring';
    this.#ring.receiveShadow = true;
    this.#ring.castShadow = true;
    this.#scene.add(this.#ring);

    // Shader shell geometry wrapping robot torso area.
    const sphereGeo = new SphereGeometry(1.35, 96, 96);
    // Custom ShaderMaterial with additive blending and double-sided rendering.
    const energyMat = new ShaderMaterial({
      uniforms: this.#shaderUniforms,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: vertexEnergy,
      fragmentShader: fragmentEnergy,
    });
    // Create shader mesh and attach it to the robot parent group.
    this.#energySphere = new Mesh(sphereGeo, energyMat);
    this.#energySphere.position.set(0, 1.35, 0);
    this.#parentGroup.add(this.#energySphere);

    // Add parent group to scene.
    this.#scene.add(this.#parentGroup);
  }

  #initLights() {
    // Environment HDR map for reflections/ambient lighting.
    const envmap = store.resouces.get('envmap');
    envmap.mapping = EquirectangularReflectionMapping;
    this.#scene.environment = envmap;
    this.#scene.environmentIntensity = CONFIG.light.envmapIntensity;
    this.#scene.background = new Color(CONFIG.light.backgroundColor);

    // Main key light (casts visible shadows).
    const dirLight = new DirectionalLight(0xffffff, CONFIG.light.lightIntensity);
    dirLight.position.set(4.2, 5.4, 5.2);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 16;
    const d = 5;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.00035;
    this.#scene.add(dirLight);
    this.#lights.directional = dirLight;

    // Soft fill to preserve detail in dark areas.
    const al = new AmbientLight(0xffffff, 0.22);
    this.#scene.add(al);
    this.#lights.ambient = al;
  }

  update() {
    // Current frame delta from shared time manager.
    const delta = store.time.delta;

    // Advance skeletal animation playback.
    if (this.#mixer) this.#mixer.update(delta);

    // Decay shader pulse value over time.
    this.#shaderUniforms.uPulse.value = Math.max(0, this.#shaderUniforms.uPulse.value - delta * 1.6);

    // Slowly rotate floor ring for subtle motion.
    if (this.#ring) this.#ring.rotation.z += delta * 0.45;

    // Update orbit controls damping.
    this.#controls.update();
  }

  onMouseMove() {
    // Smoothed normalized pointer values.
    const x = store.mouse.smooth.x;
    const y = store.mouse.smooth.y;

    // Move key light based on pointer for interactive relighting.
    if (this.#lights.directional) {
      gsap.to(this.#lights.directional.position, {
        x: 4.2 + x * 2.1,
        z: 5.2 + y * 2.1,
        duration: 0.8,
        overwrite: true,
      });
    }

    // Apply subtle subject parallax from pointer movement.
    const parallaxOffset = new Vector3(x * 0.15, -y * 0.12, 0);
    gsap.to(this.#parentGroup.position, {
      x: parallaxOffset.x,
      y: parallaxOffset.y,
      duration: 0.8,
      ease: 'power2.out',
      overwrite: true,
    });
  }

  onClick() {
    // Cast picking ray from camera through current mouse coordinates.
    this.#raycaster.setFromCamera(store.mouse.smooth, this.#camera);
    // Test only ring and shader shell interactions.
    const intersects = this.#raycaster.intersectObjects([this.#ring, this.#energySphere], false);
    if (intersects.length === 0) return;

    // Clicking ring toggles cinematic focus mode.
    if (intersects[0].object === this.#ring) {
      this.#toggleFocusMode();
      return;
    }

    // Clicking shader shell triggers pulse + temporary color variation.
    this.#shaderUniforms.uPulse.value = 1.4;
    gsap.to(this.#shaderUniforms.uColorB.value, {
      duration: 0.5,
      r: Math.random(),
      g: Math.random(),
      b: Math.random(),
      yoyo: true,
      repeat: 1,
    });
  }

  onWheel(state) {
    // Read bloom pass from postprocessing module.
    const bloom = this.#postprocessing.bloom;
    // Convert wheel delta to bounded bloom strength adjustment.
    const targetStrength = MathUtils.clamp(
      bloom.strength + state.delta[1] * -0.00018,
      0.15,
      0.55,
    );
    // Smoothly animate toward target bloom value.
    gsap.to(bloom, {
      strength: targetStrength,
      duration: 0.4,
      overwrite: true,
    });
  }

  animateRobot() {
    // Guard against missing mixer.
    if (!this.#mixer) return;

    // Choose only non-idle clips for one-shot action.
    const animNames = Object.keys(this.#animations).filter((n) => n !== 'Idle');
    if (animNames.length === 0) return;

    // Pick random action.
    const randomAnim = animNames[Math.floor(Math.random() * animNames.length)];
    const nextAction = this.#animations[randomAnim];

    // Fade out currently active clip.
    if (this.#currentAction) this.#currentAction.fadeOut(0.5);

    // Configure and play selected one-shot action.
    nextAction.reset().fadeIn(0.5).play();
    nextAction.clampWhenFinished = true;
    nextAction.loop = LoopOnce;
    this.#currentAction = nextAction;

    // Flash ring emissive color as visual feedback.
    gsap.to(this.#ringMat.emissive, {
      r: Math.random(),
      g: Math.random(),
      b: Math.random(),
      duration: 0.5,
      yoyo: true,
      repeat: 2,
    });

    // Trigger shader pulse.
    this.#shaderUniforms.uPulse.value = 1;

    // Return to idle after one-shot action finishes.
    const onFinished = (e) => {
      if (e.action === nextAction && this.#animations.Idle) {
        this.#mixer.removeEventListener('finished', onFinished);
        nextAction.fadeOut(0.5);
        this.#animations.Idle.reset().fadeIn(0.5).play();
        this.#currentAction = this.#animations.Idle;
      }
    };
    this.#mixer.addEventListener('finished', onFinished);
  }

  toggleVersion() {
    // Toggle visual preset key.
    this.#version = this.#version === 'light' ? 'dark' : 'light';
    const duration = 1;

    // Animate key light intensity to match selected preset.
    gsap.to(this.#lights.directional, {
      duration,
      intensity: CONFIG[this.#version].lightIntensity,
    });
    // Animate environment contribution.
    gsap.to(this.#scene, {
      duration,
      environmentIntensity: CONFIG[this.#version].envmapIntensity,
    });

    // Animate scene background color.
    const newColor = new Color(CONFIG[this.#version].backgroundColor);
    gsap.to(this.#scene.background, {
      duration,
      r: newColor.r,
      g: newColor.g,
      b: newColor.b,
    });

    // Shift shader palette to support mood transition.
    gsap.to(this.#shaderUniforms.uColorA.value, {
      duration,
      r: this.#version === 'light' ? 0.2 : 0.12,
      g: this.#version === 'light' ? 0.86 : 0.52,
      b: this.#version === 'light' ? 1.0 : 0.9,
    });
  }

  #toggleFocusMode() {
    // Flip focus mode state.
    this.#focusMode = !this.#focusMode;

    // Move camera to closer/farther framing.
    gsap.to(this.#camera.position, {
      duration: 1.1,
      z: this.#focusMode ? 6.4 : 9.2,
      y: this.#focusMode ? 2.2 : 2.8,
      ease: 'power2.out',
    });

    // Raise/lower camera look target.
    gsap.to(this.#controls.target, {
      duration: 1.1,
      y: this.#focusMode ? 1.55 : 1.25,
      ease: 'power2.out',
      onUpdate: () => this.#controls.update(),
    });

    // Boost/reduce key light intensity for dramatic focus.
    gsap.to(this.#lights.directional, {
      duration: 0.9,
      intensity: this.#focusMode ? 3.2 : CONFIG[this.#version].lightIntensity,
      ease: 'power2.out',
    });

    // Boost/reduce ring emissive response.
    gsap.to(this.#ringMat, {
      duration: 0.9,
      emissiveIntensity: this.#focusMode ? 2.1 : 1.1,
      ease: 'power2.out',
    });

    // Increase/revert bloom while in focus mode.
    gsap.to(this.#postprocessing.bloom, {
      duration: 0.9,
      strength: this.#focusMode ? 0.42 : 0.28,
      ease: 'power2.out',
    });

    // Add short shader pulse when toggling mode.
    this.#shaderUniforms.uPulse.value = 1.3;
  }

  get ringMaterial() {
    // Expose ring material for GUI controls in App.
    return this.#ringMat;
  }
}
