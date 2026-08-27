/** GLSL shaders for the starfield points. Exported as strings. */

export const starVertexShader = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSpeed;
  uniform float uTime;
  varying vec3 vColor;
  varying float vPhase;
  varying float vSpeed;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (620.0 / max(1.0, -mv.z));
    vColor = aColor;
    vPhase = aPhase;
    vSpeed = aSpeed;
    gl_Position = projectionMatrix * mv;
  }
`;

export const starFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vPhase;
  varying float vSpeed;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float soft = (0.5 - d) / 0.5;
    float alpha = smoothstep(0.0, 0.35, soft);
    float twinkle = 0.55 + 0.45 * sin(uTime * vSpeed + vPhase);
    vec3 col = vColor * (0.7 + 0.6 * twinkle);
    gl_FragColor = vec4(col, alpha * twinkle * uOpacity);
    if (alpha < 0.003) discard;
  }
`;

// Special stars: bigger, softer, additive, with a cross-shaped glow and per-star colour.
export const specialVertexShader = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPulse;
  varying float vPhase;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float pulse = 1.0 + 0.25 * sin(uTime * 1.4 + aPhase);
    gl_PointSize = aSize * pulse * uPulse * (760.0 / max(1.0, -mv.z));
    vPhase = aPhase;
    vColor = aColor;
    gl_Position = projectionMatrix * mv;
  }
`;

export const specialFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying float vPhase;
  varying vec3 vColor;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float disc = smoothstep(0.5, 0.0, d);
    float cross = smoothstep(0.5, 0.0, abs(c.x)) * smoothstep(0.22, 0.0, abs(c.y));
    cross += smoothstep(0.5, 0.0, abs(c.y)) * smoothstep(0.22, 0.0, abs(c.x));
    cross *= 0.5;
    float glow = disc * (1.0 + 1.4 * cross);
    float twinkle = 0.82 + 0.18 * sin(uTime * 2.0 + vPhase * 3.0);
    gl_FragColor = vec4(vColor * (1.0 + 0.6 * cross), glow * twinkle * uOpacity);
    if (glow < 0.003) discard;
  }
`;