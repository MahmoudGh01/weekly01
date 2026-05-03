import {
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  Color,
  DirectionalLight,
  AmbientLight,
  Group,
  Clock,
  PCFSoftShadowMap,
  EquirectangularReflectionMapping,
  DirectionalLightHelper,
  GridHelper,
  AxesHelper,
  CylinderGeometry,
  MeshStandardMaterial,
  Mesh,
  TorusGeometry,
  AnimationMixer,
  LoopOnce
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Vector2 } from 'three';
import { gsap } from 'gsap';
import GUI from 'lil-gui';
import Stats from 'stats.js';
import resources from './Resources';

const CONFIG = {
  light: {
    backgroundColor: 0x1a1a2e,
    envmapIntensity: 1,
    lightIntensity: 2.5
  },
  dark: {
    backgroundColor: 0x050510,
    envmapIntensity: 0.2,
    lightIntensity: 0.5
  }
};

export default class App {
  #gl;
  #camera;
  #scene;
  #stats;
  #clock;
  #parentGroup;
  #lights;
  #composer;
  #bloomPass;
  #helpers;
  #gui;
  #mixer;
  #animations;
  #currentAction;
  #ringMat;
  #version;
  #mouse;

  constructor() {
    this.#parentGroup = new Group();
    this.#lights = {
      ambient: null,
      directional: null,
    };
    this.#helpers = [];
    this.#animations = {};
    this.#version = 'light';
    this.#mouse = new Vector2();

    this.#init();
  }

  #init() {
    const canvas = document.querySelector('#webgl-canvas');
    if(!canvas) return;

    // RENDERER
    this.#gl = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.#gl.shadowMap.enabled = true;
    this.#gl.shadowMap.type = PCFSoftShadowMap;
    this.#gl.setSize(window.innerWidth, window.innerHeight);
    this.#gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // CAMERA
    const aspect = window.innerWidth / window.innerHeight;
    this.#camera = new PerspectiveCamera(45, aspect, 0.1, 100);
    this.#camera.position.set(0, 3, 10);

    // SCENE
    this.#scene = new Scene();
    this.#scene.background = new Color(CONFIG.light.backgroundColor);

    // CONTROLS
    const controls = new OrbitControls(this.#camera, this.#gl.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 1.5, 0);

    // POST-PROCESSING
    const renderScene = new RenderPass(this.#scene, this.#camera);
    this.#bloomPass = new UnrealBloomPass(
      new Vector2(window.innerWidth, window.innerHeight),
      0.5, 0.4, 0.85
    );
    this.#composer = new EffectComposer(this.#gl);
    this.#composer.addPass(renderScene);
    this.#composer.addPass(this.#bloomPass);

    // CLOCK
    this.#clock = new Clock();

    // STATS
    this.#stats = new Stats();
    document.body.appendChild(this.#stats.dom);

    // GUI
    this.#gui = new GUI({ title: 'Scene Controls' });

    // LOAD RESOURCES
    this.#load();
  }

  async #load() {
    await resources.load();

    this.#initScene();
    this.#initLights();
    this.#initGUI();
    this.#initEvents();
    this.#animate();
  }

  #initScene() {
    const robotData = resources.get('robot');
    const robot = robotData.scene;
    
    robot.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) child.material.envMapIntensity = 1.2;
      }
    });

    this.#mixer = new AnimationMixer(robot);
    robotData.animations.forEach((clip) => {
      this.#animations[clip.name] = this.#mixer.clipAction(clip);
    });

    if (this.#animations['Idle']) {
      this.#currentAction = this.#animations['Idle'];
      this.#currentAction.play();
    }

    this.#parentGroup.add(robot);

    // Ground
    const groundGeo = new CylinderGeometry(5, 5, 0.5, 64);
    const groundMat = new MeshStandardMaterial({ color: 0x222222, roughness: 0.1, metalness: 0.5 });
    const ground = new Mesh(groundGeo, groundMat);
    ground.position.y = -0.25;
    ground.receiveShadow = true;
    this.#scene.add(ground);

    // Ring
    const ringGeo = new TorusGeometry(5, 0.05, 16, 100);
    this.#ringMat = new MeshStandardMaterial({ color: 0xff4081, emissive: 0xff4081, emissiveIntensity: 2 });
    const ring = new Mesh(ringGeo, this.#ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.name = 'ring';
    this.#scene.add(ring);

    this.#scene.add(this.#parentGroup);
  }

  #initLights() {
    const envmap = resources.get('envmap');
    envmap.mapping = EquirectangularReflectionMapping;
    this.#scene.environment = envmap;

    const dirLight = new DirectionalLight(0xffffff, CONFIG.light.lightIntensity);
    dirLight.position.set(5, 5, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 15;
    const d = 5;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0001;
    this.#scene.add(dirLight);
    this.#lights.directional = dirLight;

    const al = new AmbientLight(0xffffff, 0.2);
    this.#scene.add(al);
    this.#lights.ambient = al;

    // Helpers
    const dirLightHelper = new DirectionalLightHelper(dirLight, 1);
    const gridHelper = new GridHelper(10, 10, 0xffffff, 0x555555);
    const axesHelper = new AxesHelper(3);
    
    this.#helpers.push(dirLightHelper, gridHelper, axesHelper);
    this.#helpers.forEach(h => {
      h.visible = false;
      this.#scene.add(h);
    });
  }

  #initGUI() {
    const params = {
      bloomStrength: 0.5,
      helpersVisible: false,
      ringColor: '#ff4081'
    };

    this.#gui.add(params, 'bloomStrength', 0, 2).onChange(v => this.#bloomPass.strength = v);
    this.#gui.addColor(params, 'ringColor').onChange(v => {
      this.#ringMat.color.set(v);
      this.#ringMat.emissive.set(v);
    });
    this.#gui.add(params, 'helpersVisible').name('Show Helpers').onChange(v => {
      this.#helpers.forEach(h => h.visible = v);
    });
  }

  changeVersion() {
    this.#version = this.#version === 'light' ? 'dark' : 'light';
    const duration = 1;

    gsap.to(this.#lights.directional, {
      duration,
      intensity: CONFIG[this.#version].lightIntensity,
    });
    gsap.to(this.#scene, {
      duration,
      environmentIntensity: CONFIG[this.#version].envmapIntensity,
    });

    const newColor = new Color(CONFIG[this.#version].backgroundColor);
    gsap.to(this.#scene.background, {
      duration,
      r: newColor.r,
      g: newColor.g,
      b: newColor.b,
    });
  }

  animateRobot() {
    if (!this.#mixer) return;
    
    const animNames = Object.keys(this.#animations).filter(n => n !== 'Idle');
    if (animNames.length === 0) return;
    
    const randomAnim = animNames[Math.floor(Math.random() * animNames.length)];
    const nextAction = this.#animations[randomAnim];
    
    if (this.#currentAction) {
      this.#currentAction.fadeOut(0.5);
    }
    
    nextAction.reset().fadeIn(0.5).play();
    nextAction.clampWhenFinished = true;
    nextAction.loop = LoopOnce;
    this.#currentAction = nextAction;
    
    gsap.to(this.#ringMat.emissive, {
      r: Math.random(),
      g: Math.random(),
      b: Math.random(),
      duration: 0.5,
      yoyo: true,
      repeat: 3
    });

    this.#mixer.addEventListener('finished', (e) => {
      if (e.action === nextAction && this.#animations['Idle']) {
        nextAction.fadeOut(0.5);
        this.#animations['Idle'].reset().fadeIn(0.5).play();
        this.#currentAction = this.#animations['Idle'];
      }
    });
  }

  #resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;

    this.#gl.setSize(w, h);
    this.#composer.setSize(w, h);
    this.#camera.aspect = w / h;
    this.#camera.updateProjectionMatrix();
  };

  #onMouseMove = (event) => {
    this.#mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.#mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    if(this.#lights.directional) {
      gsap.to(this.#lights.directional.position, {
        x: 5 + this.#mouse.x * 3,
        z: 5 + this.#mouse.y * 3,
        duration: 1
      });
    }
  };

  #initEvents() {
    window.addEventListener('resize', this.#resize);
    window.addEventListener('mousemove', this.#onMouseMove);
  }

  #animate() {
    this.#stats.begin();

    const delta = this.#clock.getDelta();

    if (this.#mixer) {
      this.#mixer.update(delta);
    }

    const ring = this.#scene.getObjectByName('ring');
    if (ring) {
      ring.rotation.z += delta * 0.5;
    }

    this.#composer.render();
    this.#stats.end();

    window.requestAnimationFrame(this.#animate.bind(this));
  }
}
