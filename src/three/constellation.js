/**
 * Constellation helpers — builds a recognizable elegant heart outline
 * and returns anchor positions for the special stars so that they sit
 * exactly on the constellation.
 */
import * as THREE from 'three';

// Classic heart curve (parametric).
function heartPointParametric(t) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y =
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t);
  return { x, y };
}

const SAMPLES = 120;

/** Full closed polyline describing the heart (world space), centered/placed in the scene. */
export function buildHeartPolyline(count) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const p = heartPointParametric(t);
    pts.push(p);
  }
  return pts;
}

/**
 * Returns world positions for `n` special stars placed on a heart curve.
 * Points are spread around the outline so only a handful of nodes still
 * read as a heart once connected.
 */
export function heartWorldPositions(n, centerZ = -900, scale = 16, yOffset = 90) {
  const positions = [];
  const outline = buildHeartPolyline(SAMPLES);
  for (let i = 0; i < n; i++) {
    const idx = Math.round((i / (n - 1)) * (SAMPLES - 1));
    const p = outline[idx];
    positions.push(new THREE.Vector3(p.x * scale, p.y * scale + yOffset, centerZ));
  }
  return positions;
}