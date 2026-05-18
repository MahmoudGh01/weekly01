// Vertex shader source for the animated energy shell.
const vertexEnergy = /* glsl */ `
// Elapsed time uniform (seconds).
uniform float uTime;
// Interaction-driven pulse amount.
uniform float uPulse;

// Noise term sent to fragment stage.
varying float vNoise;
// Transformed normal for fresnel-like shading.
varying vec3 vNormalW;

void main() {
  // Local vertex position starts at base sphere coordinates.
  vec3 localPos = position;
  // Y-based wave motion over time.
  float wave = sin(position.y * 5.0 + uTime * 1.8) * 0.045;
  // Cross-axis ripple motion over time.
  float ripple = sin((position.x + position.z) * 1.0 - uTime * 2.1) * 0.028;
  // User interaction pulse boost.
  float pulse = uPulse * 2.0;

  // Displace vertex along normal.
  localPos += normal * (wave + ripple + pulse);
  // Store combined wave value for fragment patterning.
  vNoise = wave + ripple;
  // Transform and normalize normal vector.
  vNormalW = normalize(normalMatrix * normal);

  // Standard projection transform.
  gl_Position = projectionMatrix * modelViewMatrix * vec4(localPos, 1.0);
}
`;

// Export shader string for ShaderMaterial.
export default vertexEnergy;
