// Asset manager singleton (kept with template typo for compatibility).
import resouces from '../Resources';
// Shared time manager singleton.
import time from '../Time';
// Shared mouse manager singleton.
import mouse from '../Mouse';

// Centralized mutable store used across modules.
export default {
  // Template-compatible key (`resouces`).
  resouces,
  // Convenience alias with corrected spelling.
  resources: resouces,
  // Time access (`delta`, `elapsed`, frame count).
  time,
  // Mouse access (`static`, `smooth`).
  mouse,

  // Renderer reference (set during app boot).
  gl: undefined,
  // Scene reference (set during app boot).
  scene: undefined,
  // Camera reference (set during app boot).
  camera: undefined,

  // Current viewport and pixel ratio values.
  size: {
    // Viewport width in CSS pixels.
    width: 1,
    // Viewport height in CSS pixels.
    height: 1,
    // Effective renderer DPR.
    dpr: 1,
  },

  // Helper values for interactions/utilities.
  helpers: {
    // Template-style scroll state bucket.
    scroll: {
      // Raw wheel accumulator.
      static: 0,
      // Smoothed wheel accumulator.
      smooth: 0,
      // Frame-to-frame smooth delta.
      smoothDelta: 0,
    },
  },

  // Shared uniform-like values consumed by modules/shaders.
  uniforms: {
    // Global elapsed time value.
    time: { value: 0 },
    // Smoothed scroll delta value.
    smoothDelta: { value: 0 },
  },
};
