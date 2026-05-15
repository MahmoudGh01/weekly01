// Three.js mapping constant used for HDR environment textures.
import { EquirectangularReflectionMapping, TextureLoader } from 'three';
// GLTF model loader.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// HDR texture loader.
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

// Declarative asset list (template-style load table).
const ASSETS = [
  // Animated robot model.
  { key: 'robot', type: 'gltf', path: '/model.glb' },
  // Lightweight 1k HDRI chosen as quality/perf/filesize compromise.
  { key: 'envmap', type: 'envmap', path: '/royal_esplanade_1k.hdr' },
];

class Resources {
  // Internal resource map keyed by logical name.
  #resources;
  // Loader instances grouped by asset category.
  #loaders;

  constructor() {
    // Create empty resource registry.
    this.#resources = new Map();
    // Prepare loaders once and reuse.
    this.#loaders = {
      // Generic texture loader.
      tl: new TextureLoader(),
      // GLTF loader for meshes/animations.
      gltf: new GLTFLoader(),
      // HDRI loader for environment maps.
      hdrLoader: new RGBELoader(),
    };
  }

  async load() {
    // Build one promise per declared asset.
    const tasks = ASSETS.map((asset) => {
      // GLTF asset path.
      if (asset.type === 'gltf') {
        return new Promise((resolve) => {
          this.#loaders.gltf.load(asset.path, (gltf) => {
            // Store loaded GLTF under its key.
            this.#resources.set(asset.key, gltf);
            resolve();
          });
        });
      }

      // HDR environment map path.
      if (asset.type === 'envmap') {
        return new Promise((resolve) => {
          this.#loaders.hdrLoader.load(asset.path, (envmap) => {
            // Mark texture as equirectangular so Three can sample it correctly.
            envmap.mapping = EquirectangularReflectionMapping;
            // Store loaded HDR texture under its key.
            this.#resources.set(asset.key, envmap);
            resolve();
          });
        });
      }

      // Fallback generic texture path (kept for extensibility).
      return new Promise((resolve) => {
        this.#loaders.tl.load(asset.path, (texture) => {
          // Store loaded texture under its key.
          this.#resources.set(asset.key, texture);
          resolve();
        });
      });
    });

    // Wait for all asset promises before boot continues.
    await Promise.all(tasks);
  }

  get(v) {
    // Return one resource by key.
    return this.#resources.get(v);
  }

  getAll() {
    // Return internal map for debugging/introspection.
    return this.#resources;
  }
}

// Singleton export for shared use in store.
const resources = new Resources();
export default resources;
