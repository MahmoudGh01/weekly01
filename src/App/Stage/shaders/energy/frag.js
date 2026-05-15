// Fragment shader source for the animated energy shell.
const fragmentEnergy = /* glsl */ `
// Elapsed time uniform (seconds).
uniform float uTime;
// Primary color endpoint.
uniform vec3 uColorA;
// Secondary color endpoint.
uniform vec3 uColorB;

// Combined noise signal from vertex stage.
varying float vNoise;
// Transformed normal from vertex stage.
varying vec3 vNormalW;

void main() {
  // Fresnel-like term emphasizes shell edges.
  float fresnel = pow(1.0 - abs(vNormalW.z), 2.0);
  // Animated stripe/line modulation.
  float lines = 0.5 + 0.5 * sin((vNoise * 80.0) + uTime * 6.0);
  // Blend factor combining edge glow and stripe signal.
  float mixFactor = clamp(fresnel + lines * 0.35, 0.0, 1.0);

  // Interpolated final color.
  vec3 color = mix(uColorA, uColorB, mixFactor);
  // Alpha combines base transparency + fresnel + line accent.
  float alpha = clamp(0.18 + fresnel * 0.65 + lines * 0.2, 0.0, 1.0);

  // Final fragment output.
  gl_FragColor = vec4(color, alpha);
}
`;

// Export shader string for ShaderMaterial.
export default fragmentEnergy;
