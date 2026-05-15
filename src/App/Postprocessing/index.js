// Composer orchestrates multiple render passes.
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
// Base scene render pass.
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
// Bloom pass for emissive glow accents.
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
// Vector helper for pass resolution.
import { Vector2 } from 'three';
// Shared runtime references (renderer, scene, camera, size).
import store from '../store';

export default class Postprocessing {
  // Internal effect composer instance.
  #composer;
  // Bloom pass reference for runtime tweaking.
  #bloom;

  constructor() {
    // Build post-processing pipeline at construction.
    this.#init();
  }

  #init() {
    // Create composer tied to app renderer.
    this.#composer = new EffectComposer(store.gl);

    // Render scene first as base image.
    const renderPass = new RenderPass(store.scene, store.camera);
    this.#composer.addPass(renderPass);

    // Add subtle bloom to support emissive art direction.
    this.#bloom = new UnrealBloomPass(
      new Vector2(store.size.width, store.size.height),
      0.28,
      0.65,
      0.92,
    );
    this.#composer.addPass(this.#bloom);
  }

  get bloom() {
    // Expose bloom pass for GUI and interaction updates.
    return this.#bloom;
  }

  setSize(w, h) {
    // Resize internal render targets on viewport change.
    this.#composer.setSize(w, h);
  }

  render() {
    // Execute pass chain and present final image.
    this.#composer.render();
  }
}
