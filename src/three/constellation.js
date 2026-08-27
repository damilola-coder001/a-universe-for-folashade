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
 * Points are spread evenly around the closed loop (using a half-step offset)
 * so no two stars ever land on the seam where the loop closes (which made
 * the first and last star overlap on the same pixel).
 *
 * @param {number} n          number of stars
 * @param {number} centerZ     depth of the heart plane
 * @param {number} scale      world-size factor (16 = ~+-256 world units wide)
 * @param {number} yOffset    vertical shift in world units
 */
export function heartWorldPositions(n, centerZ = -900, scale = 16, yOffset = 90) {
  const positions = [];
  const outline = buildHeartPolyline(SAMPLES);
  for (let i = 0; i < n; i++) {
    // (i + 0.5) / n * SAMPLES distributes the n stars evenly and shifts
    // them off the loop's start/end seam (indices 0 / SAMPLES-1 coincide).
    const idx = Math.round(((i + 0.5) / n) * SAMPLES) % SAMPLES;
    const p = outline[idx];
    positions.push(new THREE.Vector3(p.x * scale, p.y * scale + yOffset, centerZ));
  }
  return positions;
}

/** Heart extents at a given scale (world units), used to fit it to any viewport. */
export function heartExtentsAt(scale = 16) {
  return {
    halfWidth: 16 * scale,        // max |x| of the param curve at this scale
    top: 14.9 * scale,          // highest point (world, before yOffset)
    bottom: -7.6 * scale,       // lowest point  (world, before yOffset)
  };
}