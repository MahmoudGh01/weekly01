import { TextureLoader } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

class Resources {
  #loaders;
  #assets;

  constructor() {
    this.#loaders = {
      gltf: new GLTFLoader(),
      rgbe: new RGBELoader(),
      texture: new TextureLoader()
    };
    this.#assets = new Map();
  }

  async load() {
    const robotLoad = new Promise((resolve) => {
      this.#loaders.gltf.load('/model.glb', (gltf) => {
        this.#assets.set('robot', gltf);
        resolve();
      });
    });

    const envmapLoad = new Promise((resolve) => {
      this.#loaders.rgbe.load('/royal_esplanade_1k.hdr', (envmap) => {
        this.#assets.set('envmap', envmap);
        resolve();
      });
    });

    await Promise.all([robotLoad, envmapLoad]);
  }

  get(name) {
    return this.#assets.get(name);
  }
}

export default new Resources();