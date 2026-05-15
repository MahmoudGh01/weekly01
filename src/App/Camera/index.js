// Base camera class.
import { PerspectiveCamera } from 'three';

export default class Camera extends PerspectiveCamera {
  constructor(props) {
    // Forward constructor args to PerspectiveCamera.
    super(props);
  }

  resize(w, h) {
    // Recompute aspect ratio on viewport change.
    this.aspect = w / h;
    // Rebuild projection matrix with new aspect.
    this.updateProjectionMatrix();
  }

  // Template parity hook for per-frame camera updates.
  update() {}
}
