import * as THREE from 'three';

/**
 * Draw text onto an offscreen canvas and return sampled pixel centres as
 * Vec3 positions (world space). Used to form "HAPPY BIRTHDAY" / the name
 * out of gathered stars.
 */
export function buildTextPositions(lines, opts = {}) {
  const {
    fontFamily = '"Cormorant Garamond", Georgia, serif',
    fontSize = 150,
    canvasW = 1600,
    canvasH = 560,
    center = { x: 0, y: 0, z: -900 },
    sampleStep = 2,
  } = opts;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lineHeight = fontSize * 1.22;
  const totalH = lines.length * lineHeight;
  const startY = (canvasH - totalH) / 2 + lineHeight / 2;

  const img = ctx.getImageData(0, 0, canvasW, canvasH).data;
  void img;

  ctx.font = `600 ${fontSize}px ${fontFamily}`;
  lines.forEach((line, li) => {
    ctx.fillStyle = '#fff';
    ctx.fillText(line, canvasW / 2, startY + li * lineHeight);
  });

  const data = ctx.getImageData(0, 0, canvasW, canvasH).data;

  // How wide the formed text spans in world units (~ screen reach).
  const worldSpanX = 1350;
  const worldSpanY = (worldSpanX * canvasH) / canvasW;

  const pts = [];
  for (let y = 0; y < canvasH; y += sampleStep) {
    for (let x = 0; x < canvasW; x += sampleStep) {
      const a = (y * canvasW + x) * 4 + 3;
      if (data[a] > 110) {
        const wx = (x / canvasW - 0.5) * worldSpanX + center.x;
        const wy = (0.5 - y / canvasH) * worldSpanY + center.y;
        pts.push(new THREE.Vector3(wx, wy, center.z));
      }
    }
  }
  return pts;
}

/**
 * Resize a list of positions to an exact `needed` length.
 * Larger -> sample down evenly. Smaller -> scatter jittered copies around centre.
 */
export function fitPointCount(points, needed, center = { x: 0, y: 0, z: -900 }) {
  if (points.length === needed) return points.slice();
  const out = [];
  if (points.length > needed) {
    const step = points.length / needed;
    for (let i = 0; i < needed; i++) {
      out.push(points[Math.floor(i * step)].clone());
    }
  } else {
    const per = Math.floor(needed / points.length);
    const rem = needed - per * points.length;
    points.forEach((p, i) => {
      for (let k = 0; k < per; k++) {
        const jx = 1 + (Math.random() - 0.5) * 0.06;
        const jy = 1 + (Math.random() - 0.5) * 0.06;
        out.push(new THREE.Vector3(p.x * jx, p.y * jy, p.z));
      }
      if (i < rem) out.push(p.clone());
    });
  }
  return out;
}