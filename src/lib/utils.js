import { useState, useEffect } from "react";

import * as THREE from "three";

export const C = {
  bg: "#071A15", pine: "#102820", emerald: "#34D399", sage: "#A3B18A", aqua: "#38BDF8", cyan: "#22D3EE",
  soil: "#A67C52", pink: "#F472B6", amber: "#FBBF24", ivory: "#F8FAFC", muted: "#A7B8AE",
};
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerpHex = (a, b, t) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1)).getHexString();
/** Seeded pseudo-random generator so procedural layouts are stable between renders. */
export function rand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
export const store = {
  get(k) { try { const v = window.localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};
export function useMedia(q) {
  const [m, setM] = useState(() => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(q);
    const h = (e) => setM(e.matches);
    setM(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", h); else mq.addListener(h);
    return () => { if (mq.removeEventListener) mq.removeEventListener("change", h); else mq.removeListener(h); };
  }, [q]);
  return m;
}
export function webglSupported() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}
export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
