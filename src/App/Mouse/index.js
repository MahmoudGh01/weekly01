// 2D vector helper for normalized device coordinates.
import { Vector2 } from 'three';
// Store provides viewport dimensions used for normalization.
import store from '../store';

// Base vector reused for cloning initial mouse state objects.
const V2 = new Vector2();

class Mouse {
  constructor() {
    // Raw pointer position in normalized device coords [-1, 1].
    this.static = V2.clone();
    // Smoothed pointer position used for animation stability.
    this.smooth = V2.clone();

    // Reserved init hook kept for template parity.
    this.#init();
  }

  // Template-like private initializer (currently no setup needed).
  #init() {}

  onMouseMove(event) {
    // Support both template-style gesture payload (`xy`) and DOM mouse events.
    const x = event.xy ? event.xy[0] : event.clientX;
    const y = event.xy ? event.xy[1] : event.clientY;

    // Convert from screen pixels to normalized device coordinates.
    this.static.x = (x / store.size.width) * 2 - 1;
    this.static.y = -(y / store.size.height) * 2 + 1;
  }

  update() {
    // Smoothly approach latest pointer position for less jitter.
    this.smooth.lerp(this.static, 0.1);
  }
}

// Singleton export used by the app store.
const mouse = new Mouse();
export default mouse;
