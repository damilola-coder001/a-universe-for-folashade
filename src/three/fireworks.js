import * as THREE from 'three';

/**
 * A compact GPU-friendly fireworks system rendered as a single THREE.Points.
 * Particles are pooled; updated per-frame with simple physics.
 */
export class Fireworks {
  constructor(scene, capacity = 900) {
    this.position = new Float32Array(capacity * 3);
    this.velocity = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity); // 0 = dead, 1..0 alive
    this.maxLife = new Float32Array(capacity);
    this.colorAttr = new Float32Array(capacity * 3);
    this.sizeAttr = new Float32Array(capacity);
    this.alphaAttr = new Float32Array(capacity);
    this.capacity = capacity;
    this.cursor = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colorAttr, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.sizeAttr, 1));
    geo.setAttribute('alpha', new THREE.BufferAttribute(this.alphaAttr, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        attribute float alpha;
        varying vec3 vColor;
        varying float vAlpha;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = size * (620.0 / max(1.0,-mv.z));
          vColor = color;
          vAlpha = alpha;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          float a = smoothstep(0.5, 0.05, d) * vAlpha;
          gl_FragColor = vec4(vColor, a);
          if (a < 0.004) discard;
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.points.visible = false;

    this.palette = [
      new THREE.Color('#ffd27e'),
      new THREE.Color('#ffb6d5'),
      new THREE.Color('#b79bff'),
      new THREE.Color('#f6f4ff'),
    ];
  }

  /** Spawn a burst at (x,y,z) colored from the palette, aimed at roughly screen. */
  burst(x, y, z, count = 90) {
    this.points.visible = true;
    const color = this.palette[Math.floor(Math.random() * this.palette.length)];
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.capacity;

      const theta = Math.random() * Math.PI * 2;
      const r = 0.25 + Math.random() * 1.0;
      this.life[idx] = 1;
      this.maxLife[idx] = 1.2 + Math.random() * 0.9;
      this.alphaAttr[idx] = 1;

      this.position[idx * 3] = x + (Math.random() - 0.5) * 6;
      this.position[idx * 3 + 1] = y + (Math.random() - 0.5) * 6;
      this.position[idx * 3 + 2] = z;

      const speed = 30 + Math.random() * 90;
      this.velocity[idx * 3] = Math.cos(theta) * speed * r;
      this.velocity[idx * 3 + 1] = Math.sin(theta) * speed * r + 12;
      this.velocity[idx * 3 + 2] = (Math.random() - 0.5) * 20;

      this.colorAttr[idx * 3] = color.r;
      this.colorAttr[idx * 3 + 1] = color.g;
      this.colorAttr[idx * 3 + 2] = color.b;
      this.sizeAttr[idx] = 6 + Math.random() * 10;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.geometry.attributes.size.needsUpdate = true;
    this.points.geometry.attributes.alpha.needsUpdate = true;
  }

  update(dt) {
    const pos = this.position;
    const vel = this.velocity;
    let anyAlive = false;
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] > 0) {
        anyAlive = true;
        this.life[i] -= dt / this.maxLife[i];
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        vel[i * 3 + 1] -= 55 * dt; // gentle gravity
        // fade out per-particle alpha + shrink
        this.alphaAttr[i] = Math.max(0, this.life[i]);
        this.sizeAttr[i] *= 0.985;
        if (this.life[i] <= 0) this.life[i] = 0;
      }
    }
    if (anyAlive) {
      this.points.geometry.attributes.position.needsUpdate = true;
      this.points.geometry.attributes.size.needsUpdate = true;
      this.points.geometry.attributes.alpha.needsUpdate = true;
    } else {
      this.points.visible = false;
    }
  }
}