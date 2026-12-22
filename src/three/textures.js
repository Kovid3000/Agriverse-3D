import * as THREE from "three";
import { rand } from "../lib/utils.js";

/**
 * Procedural canvas textures (no external assets). Painters draw a tileable 256-px tile; results are cached per kind/repeat.
 */
const cache = new Map();
const mkCanvas = (n) => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
const speckle = (g, n, rnd, colors, rMin, rMax, size) => {
  for (let i = 0; i < n; i++) {
    const x = rnd() * size, y = rnd() * size, r = rMin + rnd() * (rMax - rMin);
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 6.2832); g.fill(); }
  }
};
const P = {
  soil: (g, s, r) => { g.fillStyle = "#7a5a3c"; g.fillRect(0, 0, s, s); speckle(g, 900, r, ["#5e432b", "#8f6c47", "#4a3322", "#a07d55"], 0.8, 3, s); speckle(g, 40, r, ["#b8a88c", "#6b6b66"], 1.5, 3.5, s); },
  grass: (g, s, r) => { g.fillStyle = "#6aa84f"; g.fillRect(0, 0, s, s); for (let i = 0; i < 2200; i++) { const x = r() * s, y = r() * s; g.strokeStyle = ["#4f8a3a", "#7cc05c", "#5d9a45", "#8fd06a"][(r() * 4) | 0]; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 6); g.stroke(); } },
  dirt: (g, s, r) => { g.fillStyle = "#9a7a54"; g.fillRect(0, 0, s, s); speckle(g, 700, r, ["#7d6040", "#b39468", "#6a5035"], 1, 4, s); },
  sand: (g, s, r) => { g.fillStyle = "#d9c394"; g.fillRect(0, 0, s, s); speckle(g, 1200, r, ["#c9b07c", "#e8d5a8", "#bfa56e"], 0.6, 1.6, s); },
  gravel: (g, s, r) => { g.fillStyle = "#8d8d86"; g.fillRect(0, 0, s, s); speckle(g, 420, r, ["#a9a9a0", "#6f6f69", "#bdb8a8", "#7f7a6f"], 2, 6, s); },
  concrete: (g, s, r) => { g.fillStyle = "#a4aaa5"; g.fillRect(0, 0, s, s); speckle(g, 1500, r, ["#979d98", "#b3b9b4", "#8d938e"], 0.5, 1.8, s); g.strokeStyle = "rgba(60,70,65,.35)"; g.lineWidth = 2; g.strokeRect(0, 0, s, s); },
  wood: (g, s, r) => { g.fillStyle = "#a9784a"; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 3) { g.fillStyle = `rgba(${60 + r() * 40},${35 + r() * 25},${15 + r() * 15},${0.12 + r() * 0.2})`; g.fillRect(0, y, s, 1 + r() * 2); } speckle(g, 25, r, ["#6e4a2d"], 1, 3, s); },
  bark: (g, s, r) => { g.fillStyle = "#5e4630"; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 4) { g.fillStyle = `rgba(20,12,6,${0.2 + r() * 0.3})`; g.fillRect(x, 0, 1 + r() * 2, s); } },
  tile: (g, s, r) => { g.fillStyle = "#c9cdc7"; g.fillRect(0, 0, s, s); g.strokeStyle = "rgba(70,80,75,.55)"; g.lineWidth = 3; g.strokeRect(1, 1, s - 2, s - 2); speckle(g, 300, r, ["#bfc4be", "#d4d8d2"], 0.6, 1.5, s); },
  panel: (g, s) => { g.fillStyle = "#2b3a40"; g.fillRect(0, 0, s, s); g.strokeStyle = "rgba(180,210,220,.25)"; g.lineWidth = 2; g.strokeRect(2, 2, s - 4, s - 4); g.beginPath(); g.moveTo(s / 2, 2); g.lineTo(s / 2, s - 2); g.stroke(); },
  thatch: (g, s, r) => { g.fillStyle = "#b8944f"; g.fillRect(0, 0, s, s); for (let i = 0; i < 1400; i++) { g.strokeStyle = ["#9c7a38", "#d1ae66", "#a98743"][(r() * 3) | 0]; g.beginPath(); const x = r() * s, y = r() * s; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 6 + r() * 8); g.stroke(); } },
  straw: (g, s, r) => { g.fillStyle = "#d8b95e"; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { g.strokeStyle = ["#c29b3c", "#ecd27f", "#b88c2e"][(r() * 3) | 0]; g.lineWidth = 1; g.beginPath(); const x = r() * s, y = r() * s, a = r() * 6.28; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } },
  plastic: (g, s) => { g.fillStyle = "#e9eef0"; g.fillRect(0, 0, s, s); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(0, 0, s, s / 6); },
  metal: (g, s, r) => { g.fillStyle = "#9aa4a8"; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 2) { g.fillStyle = `rgba(255,255,255,${r() * 0.12})`; g.fillRect(0, y, s, 1); } },
  leaf: (g, s) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, s, s); g.strokeStyle = "rgba(60,110,50,.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.stroke(); g.lineWidth = 1.5; for (let i = 1; i < 8; i++) { const y = (i * s) / 8; g.beginPath(); g.moveTo(s / 2, y); g.lineTo(s * 0.1, y - s * 0.12); g.moveTo(s / 2, y); g.lineTo(s * 0.9, y - s * 0.12); g.stroke(); } },
};
export function procTexture(kind, rx = 1, ry = rx, size = 256) {
  const key = `${kind}|${rx}|${ry}`;
  if (cache.has(key)) return cache.get(key);
  const c = mkCanvas(size), g = c.getContext("2d");
  (P[kind] || P.dirt)(g, size, rand(kind.length * 17 + 3));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}
/** Small tileable normal map for rippling water. */
export function waterNormal(rx = 3, ry = rx) {
  const key = `wn|${rx}|${ry}`;
  if (cache.has(key)) return cache.get(key);
  const n = 128, c = mkCanvas(n), g = c.getContext("2d"), img = g.createImageData(n, n);
  const h = (x, y) => Math.sin((x / n) * 6.2832 * 3) * Math.cos((y / n) * 6.2832 * 2) + 0.5 * Math.sin(((x + y) / n) * 6.2832 * 5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), i = (y * n + x) * 4;
    img.data[i] = 128 + dx * 40; img.data[i + 1] = 128 + dy * 40; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  cache.set(key, t);
  return t;
}
/** Tapered, folded, slightly drooping leaf blade: base at the origin, extends along +Z. */
export function makeLeafGeometry() {
  const segL = 7, segW = 4, pos = [], uv = [], idx = [];
  for (let i = 0; i <= segL; i++) {
    const t = i / segL, w = Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.34 * (1 - 0.25 * t);
    for (let j = 0; j <= segW; j++) {
      const u = j / segW - 0.5;
      pos.push(u * 2 * w, Math.abs(u) * 0.12 * w * 3 - t * t * 0.18 + 0.05 * Math.sin(t * 3), t);
      uv.push(j / segW, t);
    }
  }
  for (let i = 0; i < segL; i++) for (let j = 0; j < segW; j++) { const a = i * (segW + 1) + j, b = a + segW + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
