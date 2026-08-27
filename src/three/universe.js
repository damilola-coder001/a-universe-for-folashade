import * as THREE from 'three';
import gsap from 'gsap';
import { config, PALETTE } from '../config';
import { starVertexShader, starFragmentShader, specialVertexShader, specialFragmentShader } from './shaders';
import { heartWorldPositions, buildHeartPolyline, heartExtentsAt } from './constellation';
import { buildTextPositions, fitPointCount } from './textPoints';
import { Fireworks } from './fireworks';

const LOOK_TARGET = new THREE.Vector3(0, 0, -900);

function randomPaletteColor() {
  const c = [PALETTE.white, PALETTE.soft, PALETTE.pink, PALETTE.purple, PALETTE.gold];
  const col = c[Math.floor(Math.random() * c.length)];
  return new THREE.Color(col);
}

/**
 * The cinematic universe engine. Owns a WebGL scene of drifting, twinkling
 * stars, glowing special stars, a progressive constellation and a particle
 * fireworks system. Talks to React through simple callbacks.
 */
export class UniverseEngine {
  constructor(container, opts = {}) {
    this.container = container;
    this.quality = opts.quality || 'high';
    this.onSpecSelected = opts.onSpecSelected || (() => {});
    this.onProgress = opts.onProgress || (() => {});
    this.onHover = opts.onHover || (() => {});

    this.total = config.starDiscoveryCount || config.specialStars.length;
    this.discoveredCount = 0;
    this.interactive = false;

    // renderer / scene / camera
    this.w = container.clientWidth;
    this.h = container.clientHeight;
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(this.w, this.h);
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, this.w / this.h, 1, 4000);
    this.camera.position.set(0, 0, 0);
    this.camera.lookAt(LOOK_TARGET);

    this._buildBackgroundStars();
    this._fitHeart();
    this._buildSpecialStars();
    this._buildConstellation();

    this.fireworks = new Fireworks(this.scene);

    this.pointer = { x: 0, y: 0, css: { x: -9999, y: -9999 } };
    this.hoveredStar = -1;
    this.phase = 'idle';
    this.starRotation = 0;

    this._bindEvents();
    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    this.renderer.setAnimationLoop(this._loop);
  }

  // ---------------------------------------------
  // Background drifting starfield
  // ---------------------------------------------
  _buildBackgroundStars() {
    const count =
      this.quality === 'high' ? 4000 : this.quality === 'mid' ? 2300 : 1250;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    const rMin = 480;
    const rMax = 1500;
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = rMin + Math.pow(Math.random(), 0.6) * (rMax - rMin);
      positions[i * 3] = r * s * Math.cos(th);
      positions[i * 3 + 1] = r * s * Math.sin(th);
      positions[i * 3 + 2] = r * u - 300;

      const col = randomPaletteColor();
      const bright = 0.55 + Math.random() * 0.45;
      colors[i * 3] = col.r * bright;
      colors[i * 3 + 1] = col.g * bright;
      colors[i * 3 + 2] = col.b * bright;

      sizes[i] = 1.1 + Math.random() * 2.3;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.6 + Math.random() * 2.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.uniforms = { uTime: { value: 0 }, uOpacity: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      vertexShader: starVertexShader,
      fragmentShader: starFragmentShader,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.baseCount = count;
    this.basePositions = Float32Array.from(positions);
    this.geo = geo;
    this.starGroup = new THREE.Points(geo, mat);
    this.starGroup.frustumCulled = false;
    this.scene.add(this.starGroup);
  }

  // ---------------------------------------------
  // Special glowing stars (sit on the heart path)
  // ---------------------------------------------
  // ---------------------------------------------
  // Heart layout — fits the constellation into the visible viewport
  // so ALL special stars project on-screen and stay clickable regardless
  // of window/device aspect ratio (a fixed ±256 world-unit heart pushed
  // the left/right stars off-screen anchor on narrow windows).
  // ---------------------------------------------
  _fitHeart() {
    const aspect = this.w / this.h;
    // frustum: camera at origin, looking at z=-900, fov 55deg
    const halfH = 900 * Math.tan((55 * Math.PI) / 360); // ~468
    const halfW = halfH * aspect;

    // keep the heart comfortably inside the view (margins also leave room
    // for the cursor parallax and the star glow sprites)
    const marginX = 0.74;
    const marginY = 0.78;
    const base = heartExtentsAt(16); // extents of the classic scale-16 heart
    const scaleX = ((halfW * marginX) / base.halfWidth) * 16;
    const scaleY = ((halfH * marginY) / base.top) * 16;

    // clamp to a sane range so stars never get tiny or absurdly far apart
    this.heartScale = Math.max(9, Math.min(scaleX, scaleY, 30));
    this.heartOffset = 90 * (this.heartScale / 16);
  }

  _buildSpecialStars() {
    const worldPos = heartWorldPositions(this.total, -900, this.heartScale, this.heartOffset);
    this.special = worldPos;

    const positions = new Float32Array(this.total * 3);
    const colors = new Float32Array(this.total * 3);
    const sizes = new Float32Array(this.total);
    const phases = new Float32Array(this.total);
    const starColors = [PALETTE.gold, PALETTE.pink, PALETTE.purple, PALETTE.gold, PALETTE.pink, PALETTE.purple];

    for (let i = 0; i < this.total; i++) {
      positions[i * 3] = worldPos[i].x;
      positions[i * 3 + 1] = worldPos[i].y;
      positions[i * 3 + 2] = worldPos[i].z;
      const c = new THREE.Color(starColors[i % starColors.length]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = 46;
      phases[i] = i * 1.3;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.specialUniforms = { uTime: { value: 0 }, uPulse: { value: 1 }, uOpacity: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      vertexShader: specialVertexShader,
      fragmentShader: specialFragmentShader,
      uniforms: this.specialUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.specialGeo = geo;
    this.specialPoints = new THREE.Points(geo, mat);
    this.specialPoints.frustumCulled = false;
    this.scene.add(this.specialPoints);
  }

  // ---------------------------------------------
  // Heart constellation (progressive line reveal)
  // ---------------------------------------------
  _buildConstellation() {
    const SAMPLES = 120;
    const outline = buildHeartPolyline(SAMPLES);
    const verts = [];
    for (let i = 0; i < SAMPLES; i++) {
      verts.push(
        outline[i].x * this.heartScale,
        outline[i].y * this.heartScale + this.heartOffset,
        -900
      );
    }
    // close the loop
    verts.push(verts[0], verts[1], verts[2]);

    this.loopCount = verts.length / 3;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));

    this.lineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(PALETTE.gold),
      transparent: true,
      opacity: 0,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.constellation = new THREE.Line(geo, this.lineMat);
    this.constellation.frustumCulled = false;
    this.scene.add(this.constellation);
    this._setDrawCount(0);
  }

  // ---------------------------------------------
  // Pointer / touch interaction & hit testing
  // ---------------------------------------------
  _setDrawCount(count) {
    const clamped = Math.max(0, Math.min(this.loopCount, count));
    this.constellation.geometry.setDrawRange(0, clamped);
  }

  _bindEvents() {
    const el = this.renderer.domElement;
    this._onMove = (e) => this._handlePointer(e, false);
    this._onDown = (e) => this._handlePointer(e, true);
    this._onResize = () => this.resize();
    el.addEventListener('pointermove', this._onMove);
    el.addEventListener('pointerdown', this._onDown);
    window.addEventListener('resize', this._onResize);
  }

  _handlePointer(e, isDown) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX || 0) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY || 0) - rect.top;
    this.pointer.css = { x, y };
    this.pointer.x = (x / rect.width) * 2 - 1;
    this.pointer.y = -(y / rect.height) * 2 + 1;

    if (!this.interactive || this.phase !== 'explore') {
      this._setHover(-1);
      return;
    }
    const idx = this._pickStar(x, y, rect.width, rect.height);
    this._setHover(idx);
    // Allow tapping any star (even one already discovered earlier) so every
    // star always reacts. Discovery only advances once per star (guarded in
    // returnToUniverse). No star should ever feel dead.
    if (isDown && idx >= 0) {
      this._onStarTap(idx);
    }
  }

  _pickStar(cssX, cssY, w, h) {
    let best = -1;
    let bestD = 56; // generous pick radius (css px) so taps near the glow register
    const v = new THREE.Vector3();
    for (let i = 0; i < this.total; i++) {
      const p = this.special[i];
      v.set(p.x, p.y, p.z).project(this.camera);
      if (v.z > 1 || v.z < -1) continue;
      const sx = ((v.x + 1) / 2) * w;
      const sy = ((1 - v.y) / 2) * h;
      const d = Math.hypot(cssX - sx, cssY - sy);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  _setHover(idx) {
    if (idx === this.hoveredStar) return;
    this.hoveredStar = idx;
    this.onHover(idx >= 0);
    this._setStarGlow(idx >= 0);
  }

  _setStarGlow(isGlowing) {
    const sizes = this.specialGeo.attributes.aSize.array;
    for (let i = 0; i < this.total; i++) {
      sizes[i] = isGlowing && i === this.hoveredStar ? 68 : 44;
    }
    this.specialGeo.attributes.aSize.needsUpdate = true;
  }

  _onStarTap(idx) {
    this.phase = 'zoom';
    this.interactive = false;
    this._setHover(-1);
    const p = this.special[idx];
    const dest = new THREE.Vector3(p.x * 0.86, p.y * 0.86, p.z + 240);
    gsap.to(this.camera.position, {
      x: dest.x, y: dest.y, z: dest.z, duration: 1.4, ease: 'power2.inOut',
      onComplete: () => this.onSpecSelected(idx),
    });
    gsap.to(this, { ...this._makeLookVals(p), duration: 1.4, ease: 'power2.inOut' });
  }

  _makeLookVals(target) {
    return { centerX: target.x, centerY: target.y, centerZ: target.z };
  }

  // ---------------------------------------------
  // Public / lifecycle API
  // ---------------------------------------------
  initializeExplore() {
    // Idempotent: only initialise the discovery tracker on the first entry so
    // re-entering the universe (after closing a star) never wipes progress.
    if (this.discovered == null) this.discovered = [];
    this.interactive = true;
    this.phase = 'explore';
    this.centerX = LOOK_TARGET.x;
    this.centerY = LOOK_TARGET.y;
    this.centerZ = LOOK_TARGET.z;
    gsap.to(this.uniforms.uOpacity, { value: 1, duration: 2.4, ease: 'power1.inOut' });
    gsap.to(this.specialUniforms.uOpacity, { value: 1, duration: 2.4, ease: 'power1.inOut' });
  }

  returnToUniverse(idx) {
    if (idx >= 0 && !this.discovered.includes(idx)) {
      this.discovered.push(idx);
      this.discoveredCount = this.discovered.length;
      this._advanceConstellation();
      this.onProgress(this.discoveredCount, this.total);
    }
    gsap.to(this.camera.position, { x: 0, y: 0, z: 0, duration: 1.3, ease: 'power2.inOut' });
    gsap.to(this, {
      centerX: LOOK_TARGET.x,
      centerY: LOOK_TARGET.y,
      centerZ: LOOK_TARGET.z,
      duration: 1.3,
      ease: 'power2.inOut',
      onComplete: () => {
        this.phase = 'explore';
        this.interactive = true;
      },
    });
  }

  _advanceConstellation(complete) {
    const frac = complete ? 1 : this.discoveredCount / this.total;
    const target = Math.floor(frac * this.loopCount);
    gsap.to(this, {
      _drawCount: target,
      duration: 1.4,
      ease: 'power2.inOut',
      onUpdate: () => this._setDrawCount(Math.round(this._drawCount ?? 0)),
    });
    gsap.to(this.lineMat, { opacity: complete ? 0.9 : 0.35 + 0.3 * frac, duration: 1.2 });
  }

  completeConstellation() {
    this.interactive = false;
    this._advanceConstellation(true);
    gsap.to(this.specialUniforms.uPulse, { value: 1.7, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: 1 });
  }

  // ---------------------------------------------
  // Cinematic birthday reveal — stars gather to form text
  // ---------------------------------------------
  startCelebration(onReady) {
    this.interactive = false;
    this.phase = 'celebrate';
    this.birth = {
      t: 0,
      progresses: new Float32Array(this.baseCount),
      targets: null,
    };

    const big = buildTextPositions([config.birthdayText], {
      fontSize: 150, canvasW: 2000, canvasH: 520, center: { x: 0, y: 120, z: -900 },
    });
    const small = buildTextPositions([`${config.name} ✨`], {
      fontSize: 95, canvasW: 1600, canvasH: 200, center: { x: 0, y: -160, z: -900 },
    });
    const combined = big.concat(small);
    this.birth.targets = fitPointCount(combined, this.baseCount);

    // per-star random delay + closeness to travel time
    const delays = new Float32Array(this.baseCount);
    for (let i = 0; i < this.baseCount; i++) {
      delays[i] = 0.15 + Math.random() * 0.7;
    }
    this.birth.delays = delays;
    this.birth.rawStart = this.basePositions;

    // fade the constellation & special stars away as particles gather
    gsap.to(this.specialUniforms.uOpacity, { value: 0, duration: 1.0 });
    gsap.to(this.lineMat, { opacity: 0, duration: 1.0 });
    this.constellation.visible = false;

    gsap.to(this.birth, {
      t: 1,
      duration: 3.4,
      ease: 'power2.inOut',
      onComplete: () => onReady && onReady(),
    });
  }

  // ---------------------------------------------
  // Fireworks
  // ---------------------------------------------
  triggerFireworks() {
    for (let k = 0; k < 3; k++) {
      setTimeout(() => {
        const x = (Math.random() - 0.5) * 1500;
        const y = -150 + Math.random() * 480;
        const z = -900 + (Math.random() - 0.5) * 200;
        this.fireworks.burst(x, y, z, 60 + Math.floor(Math.random() * 60));
      }, k * 160);
    }
  }

  // ---------------------------------------------
  // Per-frame update
  // ---------------------------------------------
  _renderBirth() {
    const birth = this.birth;
    const pos = this.geo.attributes.position.array;
    const targets = birth.targets;
    const delays = birth.delays;
    const raw = birth.rawStart;
    const t = Math.min(1, birth.t);

    for (let i = 0; i < this.baseCount; i++) {
      const d = delays[i];
      const p = t < d ? 0 : Math.min(1, (t - d) / (1 - d));
      const e = 1 - Math.pow(1 - p, 3);
      const i3 = i * 3;
      pos[i3] = raw[i3] + (targets[i].x - raw[i3]) * e;
      pos[i3 + 1] = raw[i3 + 1] + (targets[i].y - raw[i3 + 1]) * e;
      pos[i3 + 2] = raw[i3 + 2] + (targets[i].z - raw[i3 + 2]) * e;
    }
    this.geo.attributes.position.needsUpdate = true;
  }

  _loop() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.uniforms.uTime.value += dt;
    this.specialUniforms.uTime.value += dt;

    if (this.phase === 'explore') {
      this.starRotation += dt * 0.006;
      this.starGroup.rotation.y = this.starRotation * 0.4;
      this.starGroup.rotation.x = Math.sin(this.starRotation) * 0.03;

      // subtle mouse parallax
      const targetX = this.pointer.x * 46;
      const targetY = this.pointer.y * 26;
      this.camX = (this.camX || 0) + (targetX - (this.camX || 0)) * 0.03;
      this.camY = (this.camY || 0) + (targetY - (this.camY || 0)) * 0.03;
      this.camera.position.x = this.camX;
      this.camera.position.y = this.camY;
    }

    if (this.birth) this._renderBirth();

    const cx = this.centerX ?? LOOK_TARGET.x;
    const cy = this.centerY ?? LOOK_TARGET.y;
    const cz = this.centerZ ?? LOOK_TARGET.z;
    this.camera.lookAt(cx, cy, cz);

    this.fireworks.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  // ---------------------------------------------
  // Resize & teardown
  // ---------------------------------------------
  resize() {
    if (!this.container) return;
    this.w = this.container.clientWidth;
    this.h = this.container.clientHeight;
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.w, this.h);
    this._replantHeart();
  }

  /** Recompute the heart fit + special-star positions after a resize. */
  _replantHeart() {
    if (!this.specialGeo || !this.constellation) return;
    this._fitHeart();

    // special stars
    const worldPos = heartWorldPositions(this.total, -900, this.heartScale, this.heartOffset);
    this.special = worldPos;
    const posAttr = this.specialGeo.attributes.position.array;
    for (let i = 0; i < this.total; i++) {
      posAttr[i * 3] = worldPos[i].x;
      posAttr[i * 3 + 1] = worldPos[i].y;
      posAttr[i * 3 + 2] = worldPos[i].z;
    }
    this.specialGeo.attributes.position.needsUpdate = true;

    // constellation outline
    const linePosAttr = this.constellation.geometry.attributes.position.array;
    const verts = [];
    const outline = buildHeartPolyline(120);
    for (let i = 0; i < outline.length; i++) {
      verts.push(
        outline[i].x * this.heartScale,
        outline[i].y * this.heartScale + this.heartOffset,
        -900
      );
    }
    verts.push(verts[0], verts[1], verts[2]);
    for (let i = 0; i < verts.length; i++) linePosAttr[i] = verts[i];
    this.constellation.geometry.attributes.position.needsUpdate = true;
  }

  destroy() {
    this.renderer.setAnimationLoop(null);
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this._onMove);
    el.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('resize', this._onResize);
    el.parentNode && el.parentNode.removeChild(el);
    this.geo.dispose();
    this.specialGeo.dispose();
    this.constellation.geometry.dispose();
    this.lineMat.dispose();
    this.starGroup.material.dispose();
    this.specialPoints.material.dispose();
    this.fireworks.points.geometry.dispose();
    this.renderer.dispose();
  }
}