// Three.js Clock provides accurate frame deltas.
import { Clock } from 'three';
// Store receives updated time values every frame.
import store from '../store';

class Time {
  constructor() {
    // Internal clock instance.
    this.clock = new Clock();
    // Accumulated elapsed seconds.
    this.elapsed = 0;
    // Last frame delta seconds.
    this.delta = 0;
    // Total rendered frame count.
    this.frames = 0;

    // Explicitly start clock now.
    this.clock.start();
  }

  update() {
    // Increment total frame count.
    this.frames += 1;
    // Measure time since previous frame.
    this.delta = this.clock.getDelta();
    // Accumulate elapsed time.
    this.elapsed += this.delta;

    // Publish elapsed time to shared uniform-like store value.
    store.uniforms.time.value = this.elapsed;
  }
}

// Singleton export used by the app store.
const time = new Time();
export default time;
