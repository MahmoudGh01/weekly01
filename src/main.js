// Global stylesheet import (contains page layout + overlay styles).
import './style.css';
// Main application orchestrator.
import App from './App';

// Bootstraps the Three.js experience.
const app = new App();
// Canvas element used for pointer/wheel interactions.
const canvas = document.querySelector('#webgl-canvas');

// UI button that triggers high-level scene actions.
const button = document.getElementById('cta-button');
if (button) {
  // Play a robot action and toggle visual mood when the CTA is pressed.
  button.addEventListener('click', () => {
    app.animateRobot();
    app.changeVersion();
  });
}

if (canvas) {
  // Raycast-enabled click interaction (focus mode / shader pulse).
  canvas.addEventListener('click', () => {
    app.onClick();
  });

  // Pointer movement drives normalized mouse state + parallax/light updates.
  canvas.addEventListener('mousemove', (event) => {
    app.onMouseMove(event);
  });

  // Wheel movement updates smooth scroll state + bloom modulation.
  canvas.addEventListener(
    'wheel',
    (event) => {
      // Matches the template's wheel state shape: { delta: [dx, dy], event }.
      app.onWheel({ delta: [0, event.deltaY], event });
    },
    // Passive listener keeps scroll handling performant.
    { passive: true },
  );
}
