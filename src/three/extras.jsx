import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { rand } from "../lib/utils.js";
import { procTexture, waterNormal } from "./textures.js";
import { Box, Cyl, Ball, GEO, M, mc, Instances } from "./kit.jsx";

/** Reusable environment and prop building blocks shared by every scene. */
const matCache = new Map();
export function texMat(kind, color = "#ffffff", rx = 1, ry = rx, o = {}) {
  const key = [kind, color, rx, ry, JSON.stringify(o)].join("|");
  let m = matCache.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, map: procTexture(kind, rx, ry), roughness: 0.95, ...o }); matCache.set(key, m); }
  return m;
}
/** Flat textured ground patch (rect or circle) lying just above y = 0. */
export function Patch({ p = [0, 0.01, 0], s = [2, 2], kind = "soil", color = "#ffffff", tile = 1.5, rot = 0, o, circle = false }) {
  const m = useMemo(() => texMat(kind, color, s[0] / tile, s[1] / tile, o), [kind, color, s, tile, o]);
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, rot]} receiveShadow material={m}>
      {circle ? <circleGeometry args={[s[0] / 2, 40]} /> : <planeGeometry args={[s[0], s[1]]} />}
    </mesh>
  );
}
/** Rippling water plane with a scrolling normal map. */
export function WaterSurface({ p = [0, 0.05, 0], size = [2, 2], circle = false, color = "#3aa6d8", opacity = 0.8, clock, flow = [0.012, 0.007], rot = 0 }) {
  const nm = useMemo(() => { const t = waterNormal(Math.max(2, size[0]), Math.max(2, size[1])).clone(); t.needsUpdate = true; return t; }, [size]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0.2, normalMap: nm, normalScale: new THREE.Vector2(0.35, 0.35), emissive: color, emissiveIntensity: 0.08 }), [color, opacity, nm]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => { const t = clock ? clock.current.t : 0; nm.offset.set(t * flow[0], t * flow[1]); });
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, rot]} material={mat} receiveShadow>
      {circle ? <circleGeometry args={[size[0] / 2, 40]} /> : <planeGeometry args={size} />}
    </mesh>
  );
}
/** CPU particle emitter (single Points). Particles respawn at random origins with velocity+jitter, optional gravity. */
export function Emitter({ count = 150, origins = [[0, 0, 0]], spread = [0.05, 0.05], vel = [0, 1, 0], jitter = [0.1, 0.1, 0.1], life = [1, 2], gravity = 0, color = "#bfe9ff", size = 0.05, opacity = 0.8, clock, active = 1, floorY = null, seed = 7 }) {
  const ref = useRef();
  const st = useMemo(() => {
    const r = rand(seed), pos = new Float32Array(count * 3), v = new Float32Array(count * 3), age = new Float32Array(count), lf = new Float32Array(count);
    for (let i = 0; i < count; i++) { lf[i] = life[0] + r() * (life[1] - life[0]); age[i] = r() * lf[i]; }
    return { r, pos, v, age, lf };
  }, [count, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const spawn = (i) => {
    const { r, pos, v, age, lf } = st, o = origins[(r() * origins.length) | 0];
    pos[i * 3] = o[0] + (r() - 0.5) * spread[0]; pos[i * 3 + 1] = o[1]; pos[i * 3 + 2] = o[2] + (r() - 0.5) * spread[1];
    v[i * 3] = vel[0] + (r() - 0.5) * jitter[0]; v[i * 3 + 1] = vel[1] + (r() - 0.5) * jitter[1]; v[i * 3 + 2] = vel[2] + (r() - 0.5) * jitter[2];
    age[i] = 0; lf[i] = life[0] + r() * (life[1] - life[0]);
  };
  useLayoutEffect(() => { for (let i = 0; i < count; i++) { spawn(i); st.age[i] = st.r() * st.lf[i]; } }, [st, origins]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(() => {
    const g = ref.current; if (!g) return;
    const dt = clock ? clock.current.dt : 0.016, on = typeof active === "function" ? active() : active;
    const { pos, v, age, lf } = st;
    for (let i = 0; i < count; i++) {
      age[i] += dt;
      if (age[i] > lf[i] || (floorY !== null && pos[i * 3 + 1] < floorY)) spawn(i);
      v[i * 3 + 1] += gravity * dt;
      pos[i * 3] += v[i * 3] * dt; pos[i * 3 + 1] += v[i * 3 + 1] * dt; pos[i * 3 + 2] += v[i * 3 + 2] * dt;
      if (on < 1 && (i / count) > on) pos[i * 3 + 1] = -50;
    }
    g.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[st.pos, 3]} /></bufferGeometry>
      <pointsMaterial color={color} size={size} sizeAttenuation transparent opacity={opacity} depthWrite={false} />
    </points>
  );
}
export function Rain({ area = [10, 10], center = [0, 0], top = 9, floorY = 0, intensity = 1, clock, count = 520 }) {
  const origins = useMemo(() => [[center[0], top, center[1]]], [center, top]);
  return <Emitter count={count} origins={origins} spread={area} vel={[0.4, -9, 0]} jitter={[0.2, 1.5, 0.2]} life={[0.9, 1.1]} color="#cfe8ff" size={0.06} opacity={0.7} clock={clock} active={typeof intensity === "function" ? intensity : () => intensity} floorY={floorY} seed={21} />;
}
const FOREST_GREENS = ["#3f8a47", "#4c9a4f", "#2f7a3e", "#5aa650"];
const lowSphere = new THREE.IcosahedronGeometry(1, 1);
/** Instanced low-poly trees scattered on a ring (cheap backdrop). */
export function Forest({ count = 40, rMin = 18, rMax = 34, seed = 5, scale = 1, greens = FOREST_GREENS, arc = null, center = [0, 0] }) {
  const { trunks, crowns } = useMemo(() => {
    const r = rand(seed), tr = [], cr = [];
    for (let i = 0; i < count; i++) {
      const a = arc ? arc[0] + r() * (arc[1] - arc[0]) : r() * 6.2832, d = rMin + r() * (rMax - rMin), h = (3 + r() * 3) * scale;
      const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
      tr.push({ p: [x, h * 0.25, z], s: [0.16 * scale, h * 0.5, 0.16 * scale] });
      cr.push({ p: [x, h * 0.72, z], s: [h * 0.32, h * 0.36, h * 0.32], c: greens[(r() * greens.length) | 0] });
    }
    return { trunks: tr, crowns: cr };
  }, [count, rMin, rMax, seed, scale, greens, arc, center]);
  return (<><Instances items={trunks} geometry={GEO.cyl} material={M.woodDark} cast /><Instances items={crowns} geometry={lowSphere} material={foliageMat} cast /></>);
}
const foliageMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, flatShading: true });
export function Tree({ p = [0, 0, 0], h = 3, color = "#3b8444", trunk = "#6e4a2d", r = 0.14, crown = 1 }) {
  return (
    <group position={p}>
      <Cyl p={[0, h * 0.3, 0]} r={r} h={h * 0.6} m={mc(trunk, { roughness: 0.9 })} cast />
      <mesh position={[0, h * 0.78, 0]} scale={[h * 0.3 * crown, h * 0.32, h * 0.3 * crown]} castShadow geometry={lowSphere} material={mc(color, { roughness: 0.85, flatShading: true })} />
      <mesh position={[h * 0.1, h * 0.95, h * 0.05]} scale={[h * 0.2 * crown, h * 0.22, h * 0.2 * crown]} castShadow geometry={lowSphere} material={mc(color, { roughness: 0.85, flatShading: true })} />
    </group>
  );
}
/** Simple stylised cow with idle head/tail motion. */
export function Cow({ p = [0, 0, 0], rot = 0, color = "#e8e4d8", spot = "#2b2b2b", scale = 1, clock, phase = 0, graze = 0.5, horns = true }) {
  const head = useRef(), tail = useRef();
  useFrame(() => {
    const t = clock ? clock.current.t : 0;
    if (head.current) head.current.rotation.x = 0.35 + Math.sin(t * 0.8 + phase) * 0.35 * graze;
    if (tail.current) tail.current.rotation.z = Math.sin(t * 2 + phase) * 0.35;
  });
  const body = mc(color, { roughness: 0.8 }), sp = mc(spot, { roughness: 0.85 });
  return (
    <group position={p} rotation={[0, rot, 0]} scale={scale}>
      <Box p={[0, 0.62, 0]} s={[0.9, 0.5, 0.4]} m={body} cast />
      <Box p={[0.1, 0.7, 0.1]} s={[0.35, 0.3, 0.22]} m={sp} />
      {[[-0.32, -0.14], [-0.32, 0.14], [0.32, -0.14], [0.32, 0.14]].map((l, i) => <Cyl key={i} p={[l[0], 0.2, l[1]]} r={0.045} h={0.4} m={body} cast />)}
      <group ref={head} position={[0.5, 0.78, 0]}>
        <Box p={[0.15, -0.05, 0]} s={[0.3, 0.26, 0.26]} m={body} cast />
        <Box p={[0.3, -0.1, 0]} s={[0.12, 0.14, 0.2]} m={mc("#d9a7a0")} />
        {horns && [-0.1, 0.1].map((z) => <Box key={z} p={[0.1, 0.1, z]} s={[0.04, 0.08, 0.04]} m={mc("#efe6cf")} />)}
      </group>
      <group ref={tail} position={[-0.46, 0.76, 0]}><Box p={[0, -0.15, 0]} s={[0.03, 0.34, 0.03]} m={sp} /></group>
    </group>
  );
}
export function Hen({ p = [0, 0, 0], rot = 0, scale = 1, color = "#c9772f", comb = "#d62f2f", clock, phase = 0, peck = 1 }) {
  const head = useRef();
  useFrame(() => { const t = clock ? clock.current.t : 0; if (head.current) head.current.rotation.z = -Math.max(0, Math.sin(t * 3 + phase)) * 0.9 * peck; });
  const b = mc(color, { roughness: 0.9 });
  return (
    <group position={p} rotation={[0, rot, 0]} scale={scale}>
      <Ball p={[0, 0.2, 0]} s={[0.2, 0.15, 0.13]} m={b} cast />
      <Box p={[-0.2, 0.28, 0]} s={[0.1, 0.12, 0.04]} m={b} />
      <group ref={head} position={[0.16, 0.3, 0]}>
        <Ball p={[0.02, 0.04, 0]} r={0.06} m={b} />
        <Box p={[0.08, 0.04, 0]} s={[0.05, 0.02, 0.03]} m={mc("#e3a82b")} />
        <Box p={[0.02, 0.11, 0]} s={[0.04, 0.04, 0.02]} m={mc(comb)} />
      </group>
      {[-0.04, 0.04].map((z) => <Cyl key={z} p={[0, 0.05, z]} r={0.012} h={0.1} m={mc("#e3a82b")} />)}
    </group>
  );
}
/** Small instanced-feel school of fish orbiting a point. */
export function FishSchool({ center = [0, 0, 0], radius = [0.4, 1.2], y = 0.3, count = 12, speed = 1, size = 1, clock, colors = ["#f59e0b", "#e5e7eb", "#fb923c"] }) {
  const refs = useMemo(() => Array.from({ length: count }, () => ({ current: null })), [count]);
  const par = useMemo(() => { const r = rand(count + 5); return Array.from({ length: count }, (_, i) => ({ rad: radius[0] + r() * (radius[1] - radius[0]), ph: r() * 6.28, sp: 0.4 + r() * 0.5, dy: (r() - 0.5) * 0.3, c: colors[i % colors.length] })); }, [count, radius, colors]);
  useFrame(() => {
    const t = clock ? clock.current.t : 0;
    refs.forEach((rf, i) => {
      const o = rf.current, q = par[i]; if (!o) return;
      const a = q.ph + t * q.sp * speed;
      o.position.set(center[0] + Math.cos(a) * q.rad, (Array.isArray(y) ? y[0] : y) + q.dy + Math.sin(a * 2) * 0.03, center[2] + Math.sin(a) * q.rad);
      o.rotation.y = -a;
    });
  });
  return (
    <>{par.map((q, i) => (
      <group key={i} ref={(o) => { refs[i].current = o; }} scale={size}>
        <mesh material={mc(q.c, { roughness: 0.5 })}><sphereGeometry args={[0.07, 8, 6]} /></mesh>
        <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]} material={mc(q.c, { roughness: 0.5 })}><coneGeometry args={[0.04, 0.08, 6]} /></mesh>
      </group>
    ))}</>
  );
}
export function GableRoof({ p = [0, 2, 0], w = 4, d = 3, rise = 0.9, over = 0.25, m = M.wood, gable = M.wood }) {
  const ang = Math.atan2(rise, d / 2), len = Math.hypot(rise, d / 2) + over;
  return (
    <group position={p}>
      {[-1, 1].map((s) => <Box key={s} p={[0, rise / 2, (s * d) / 4]} s={[w + over * 2, 0.07, len]} r={[s * ang, 0, 0]} m={m} cast />)}
      {[-1, 1].map((s) => <Box key={"g" + s} p={[(s * w) / 2, rise / 3, 0]} s={[0.05, rise * 0.7, d * 0.7]} m={gable} />)}
    </group>
  );
}
export function Fence({ a, b, posts = 6, h = 0.7, m = M.wood }) {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), ang = Math.atan2(b[2] - a[2], b[0] - a[0]);
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]} rotation={[0, -ang, 0]}>
      {Array.from({ length: posts }, (_, i) => <Box key={i} p={[-len / 2 + (i * len) / (posts - 1), h / 2, 0]} s={[0.07, h, 0.07]} m={m} cast />)}
      {[0.3, 0.55].map((y) => <Box key={y} p={[0, y * h / 0.7, 0]} s={[len, 0.05, 0.03]} m={m} />)}
    </group>
  );
}
export function FarmHouse({ p = [0, 0, 0], rot = 0, w = 2.6, d = 2, h = 1.4, wall = "#e8dcc3", roof = "#a2432f" }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Box p={[0, h / 2, 0]} s={[w, h, d]} m={mc(wall, { roughness: 0.95 })} cast recv />
      <GableRoof p={[0, h, 0]} w={w} d={d} m={mc(roof, { roughness: 0.8 })} gable={mc(wall)} />
      <Box p={[0, 0.5, d / 2 + 0.01]} s={[0.5, 0.9, 0.04]} m={M.woodDark} />
      {[-0.8, 0.8].map((x) => <Box key={x} p={[x, 0.85, d / 2 + 0.01]} s={[0.4, 0.4, 0.04]} m={mc("#9ed2e6", { roughness: 0.2, metalness: 0.2 })} />)}
    </group>
  );
}
export const gridPoints = (x0, x1, z0, z1, nx, nz, jitter = 0, seed = 1, y = 0) => {
  const r = rand(seed), out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push([x0 + (nx > 1 ? (i * (x1 - x0)) / (nx - 1) : 0) + (r() - 0.5) * jitter, y, z0 + (nz > 1 ? (j * (z1 - z0)) / (nz - 1) : 0) + (r() - 0.5) * jitter]);
  return out;
};
