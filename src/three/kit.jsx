import { procTexture, waterNormal, makeLeafGeometry } from "./textures.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useCallback } from "react";

import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { motion } from "framer-motion";
import { Leaf, Pause } from "lucide-react";

import { C, clamp, rand } from "../lib/utils.js";

export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  sphere: new THREE.SphereGeometry(1, 18, 12),
  cone: new THREE.ConeGeometry(1, 1, 14),
  // Leaf blade: flattened ellipsoid whose base sits at the origin and extends along +Z.
  leaf: makeLeafGeometry(),
  rootCyl: new THREE.CylinderGeometry(0.55, 1, 1, 5),
};
export const mk = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
/** Cached material factory: identical requests return the same material, so inline calls in render never churn GPU resources or rebuild instanced meshes. */
export const _matCache = new Map();
export const mc = (color, o = {}) => {
  const key = color + JSON.stringify(o);
  let m = _matCache.get(key);
  if (!m) { m = mk(color, o); _matCache.set(key, m); }
  return m;
};
export const M = {
  metal: mk("#9aa7ad", { metalness: 0.8, roughness: 0.35 }),
  darkMetal: mk("#39464b", { metalness: 0.7, roughness: 0.45 }),
  pvc: mk("#e6ecef", { roughness: 0.45 }),
  pvcDark: mk("#2a3338", { roughness: 0.5 }),
  blackPlastic: mk("#1d2428", { roughness: 0.7 }),
  water: mk(C.aqua, { transparent: true, opacity: 0.6, roughness: 0.06, metalness: 0.15, emissive: "#0b3b52", emissiveIntensity: 0.35, normalMap: waterNormal(3), normalScale: new THREE.Vector2(0.25, 0.25) }),
  glass: mk("#bfe9ff", { transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
  soil: mk("#6b4a30", { roughness: 1, map: procTexture("soil", 3) }),
  wood: mk("#a9784a", { roughness: 0.82, map: procTexture("wood", 1.5) }),
  woodDark: mk("#6e4a2d", { roughness: 0.88, map: procTexture("wood", 1.5) }),
  stem: mk("#5f9e46"),
  leafGreen: mk("#ffffff", { side: THREE.DoubleSide, roughness: 0.55, map: procTexture("leaf", 1) }),
  foliage: mk("#4fa24a", { side: THREE.DoubleSide, roughness: 0.6 }),
  white: mk("#f1f5f2", { roughness: 0.5 }),
  rockwool: mk("#d9d3b8", { roughness: 1 }),
  concrete: mk("#9aa6a0", { roughness: 0.92, map: procTexture("concrete", 2) }),
};
export const Box = ({ p = [0, 0, 0], s = [1, 1, 1], m = M.metal, r, cast = false, recv = false }) => (
  <mesh position={p} scale={s} rotation={r} geometry={GEO.box} material={m} castShadow={cast} receiveShadow={recv} />
);
export const Cyl = ({ p = [0, 0, 0], r = 0.1, h = 1, m = M.metal, rot, cast = false, recv = false }) => (
  <mesh position={p} scale={[r, h, r]} rotation={rot} geometry={GEO.cyl} material={m} castShadow={cast} receiveShadow={recv} />
);
export const Ball = ({ p = [0, 0, 0], r = 0.1, m = M.metal, s, cast = false }) => (
  <mesh position={p} scale={s || [r, r, r]} geometry={GEO.sphere} material={m} castShadow={cast} />
);
export const _up = new THREE.Vector3(0, 1, 0);
export function segTransform(a, b) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const len = Math.max(d.length(), 1e-4);
  const q = new THREE.Quaternion().setFromUnitVectors(_up, d.clone().normalize());
  return { pos: A.clone().add(B).multiplyScalar(0.5).toArray(), q, len };
}
/** Cylinder between two points. */
export function Seg({ a, b, r = 0.04, m = M.pvc, cast }) {
  const t = useMemo(() => segTransform(a, b), [a[0], a[1], a[2], b[0], b[1], b[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh position={t.pos} quaternion={t.q} scale={[r, t.len, r]} geometry={GEO.cyl} material={m} castShadow={cast} />;
}
/** Pipe made of straight runs with spherical elbows. */
export function PipeRun({ pts, r = 0.05, m = M.pvc }) {
  return (
    <group>
      {pts.slice(1).map((pt, i) => <Seg key={i} a={pts[i]} b={pt} r={r} m={m} />)}
      {pts.slice(1, -1).map((pt, i) => <Ball key={"j" + i} p={pt} r={r * 1.05} m={m} />)}
    </group>
  );
}
/** Reservoir tank with translucent shell and a liquid level (0-1). */
export function Tank({ p, r = 0.7, h = 1, level = 0.7, liquid = M.water, shell = M.glass }) {
  return (
    <group position={p}>
      <Cyl p={[0, (h * level) / 2, 0]} r={r * 0.96} h={Math.max(h * level, 0.01)} m={liquid} />
      <Cyl p={[0, h / 2, 0]} r={r} h={h} m={shell} />
      <Cyl p={[0, h + 0.03, 0]} r={r * 1.02} h={0.06} m={M.darkMetal} cast />
      <Cyl p={[0, -0.02, 0]} r={r * 1.02} h={0.06} m={M.darkMetal} />
    </group>
  );
}

/* ---------- live props + simulation clock (avoid React state per frame) ---------- */
export function useLive(v, ui) {
  const ref = useRef({ v, ui });
  ref.current = { v, ui };
  return ref;
}
/** Runs first each frame; honours Pause and reduced-motion, exposes {t, dt}. */
export function useSimClock(live) {
  const c = useRef({ t: 0, dt: 0 });
  useFrame((_, delta) => {
    const { ui } = live.current;
    const dt = ui.paused ? 0 : Math.min(delta, 0.05) * (ui.reduced ? 0.25 : 1);
    c.current.dt = dt;
    c.current.t += dt;
  }, -10);
  return c;
}

/* ---------- path sampling + flow particles (single Points object) ---------- */
export function samplePath(points, n = 96) {
  const v = points.map((p) => new THREE.Vector3(...p));
  const lens = [0];
  for (let i = 1; i < v.length; i++) lens.push(lens[i - 1] + v[i].distanceTo(v[i - 1]));
  const total = lens[lens.length - 1] || 1;
  const out = new Float32Array((n + 1) * 3);
  let seg = 1;
  for (let k = 0; k <= n; k++) {
    const d = (total * k) / n;
    while (seg < v.length - 1 && lens[seg] < d) seg++;
    const t = clamp((d - lens[seg - 1]) / Math.max(lens[seg] - lens[seg - 1], 1e-6), 0, 1);
    const p = v[seg - 1].clone().lerp(v[seg], t);
    out[k * 3] = p.x; out[k * 3 + 1] = p.y; out[k * 3 + 2] = p.z;
  }
  return { data: out, n };
}
/** Particles streaming along fixed polylines. speed() returns path-fractions per second. */
export function PathFlow({ paths, perPath = 24, speed, density, color = C.aqua, size = 0.07, opacity = 0.9, clock, jitter = 0.02, seed = 11 }) {
  const info = useMemo(() => {
    const rnd = rand(seed);
    const samples = paths.map((p) => samplePath(p));
    const count = paths.length * perPath;
    const u = new Float32Array(count), pi = new Uint16Array(count), jt = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pi[i] = Math.floor(i / perPath);
      u[i] = (i % perPath) / perPath + rnd() * 0.01;
      jt[i * 3] = (rnd() - 0.5) * jitter; jt[i * 3 + 1] = (rnd() - 0.5) * jitter; jt[i * 3 + 2] = (rnd() - 0.5) * jitter;
    }
    return { samples, count, u, pi, jt };
  }, [paths, perPath, jitter, seed]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(info.count * 3), 3));
    return g;
  }, [info]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const dt = clock.current.dt;
    const sp = speed();
    const dn = density ? clamp(density(), 0, 1) : 1;
    const pos = geo.attributes.position.array;
    for (let i = 0; i < info.count; i++) {
      let u = info.u[i] + sp * dt;
      u -= Math.floor(u);
      info.u[i] = u;
      if ((i % perPath) / perPath >= dn) { pos[i * 3 + 1] = -100; continue; } // thin the stream when density is low
      const s = info.samples[info.pi[i]];
      const f = u * s.n, k = Math.min(Math.floor(f), s.n - 1), t = f - k;
      for (let a = 0; a < 3; a++) pos[i * 3 + a] = s.data[k * 3 + a] * (1 - t) + s.data[(k + 1) * 3 + a] * t + info.jt[i * 3 + a];
    }
    geo.attributes.position.needsUpdate = true;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial color={color} size={size} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/* ---------- instanced leafy plants (lettuce / basil style rosettes) ---------- */
export function LeafyPlants({ plants, leaves = 8, leafSize = 1, colors = ["#3a9a47", "#63bd5a"], clock, sway = 0.05, upright = 0.0, cast = false }) {
  const ref = useRef();
  const lastT = useRef(-1);
  const base = useMemo(() => {
    const arr = [];
    plants.forEach((pl, pi) => {
      const rnd = rand((pl.seed || pi + 3) * 97);
      for (let k = 0; k < leaves; k++) {
        const ring = k / leaves;
        arr.push({
          x: pl.p[0], y: pl.p[1], z: pl.p[2],
          yaw: k * 2.399963 + rnd() * 0.5, // golden angle gives natural rosette spacing
          pitch: clamp(1.25 - ring * 0.85 + upright + (rnd() - 0.5) * 0.3, 0.1, 1.45),
          size: (pl.s || 1) * leafSize * (0.55 + ring * 0.55) * (0.85 + rnd() * 0.3),
          phase: rnd() * 6.28, mix: rnd() * 0.8 + (1 - ring) * 0.2,
        });
      }
    });
    return arr;
  }, [plants, leaves, leafSize, upright]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const apply = useCallback((t) => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < base.length; i++) {
      const b = base[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(-(b.pitch + Math.sin(t * 0.9 + b.phase) * sway), b.yaw + Math.sin(t * 0.5 + b.phase) * sway * 0.5, 0, "YXZ");
      dummy.scale.setScalar(b.size);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [base, dummy, sway]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const c1 = new THREE.Color(colors[0]), c2 = new THREE.Color(colors[1]), c = new THREE.Color();
    base.forEach((b, i) => { c.copy(c1).lerp(c2, b.mix); m.setColorAt(i, c); });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    apply(0);
    lastT.current = 0;
  }, [base, colors, apply]);
  useFrame(() => {
    const t = clock.current.t;
    if (t === lastT.current) return; // paused: skip work
    lastT.current = t;
    apply(t);
  });
  return <instancedMesh key={base.length} ref={ref} args={[GEO.leaf, M.leafGreen, base.length]} castShadow={cast} frustumCulled={false} />;
}

/* ---------- procedural branching roots: tapered cylinders + fine rootlets ---------- */
export function buildRoots(anchors, o) {
  const rnd = rand(o.seed || 5);
  const cyl = [], lines = [];
  anchors.forEach((a) => {
    for (let r = 0; r < o.roots; r++) {
      const ang = rnd() * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(ang) * o.spread * (0.4 + rnd() * 0.6), -1, Math.sin(ang) * o.spread * (0.4 + rnd() * 0.6)).normalize();
      let p = new THREE.Vector3(...a);
      const len = (o.length * (0.6 + rnd() * 0.6)) / o.segs;
      for (let s = 0; s < o.segs; s++) {
        const next = p.clone().addScaledVector(dir, len);
        cyl.push({ a: p.toArray(), b: next.toArray(), r: o.thick * (1 - (s / o.segs) * 0.75) });
        if (rnd() < o.branchP) {
          const bd = dir.clone().add(new THREE.Vector3(rnd() - 0.5, 0.15 * rnd(), rnd() - 0.5).multiplyScalar(1.7)).normalize();
          let bp = next.clone();
          for (let k = 0; k < 3; k++) {
            const bn = bp.clone().addScaledVector(bd, len * 0.55);
            lines.push(bp.x, bp.y, bp.z, bn.x, bn.y, bn.z);
            bd.add(new THREE.Vector3(rnd() - 0.5, -0.1, rnd() - 0.5).multiplyScalar(0.6)).normalize();
            bp = bn;
          }
        }
        dir.add(new THREE.Vector3((rnd() - 0.5) * 0.5, -0.12, (rnd() - 0.5) * 0.5)).normalize();
        p = next;
      }
    }
  });
  return { cyl, lines: new Float32Array(lines) };
}
export function RootField({ anchors, opts, color = "#EADFC4" }) {
  const built = useMemo(() => buildRoots(anchors, opts), [anchors, opts]);
  const ref = useRef();
  const mat = useMemo(() => mk(color, { roughness: 0.8 }), [color]);
  const lineGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(built.lines, 3));
    return g;
  }, [built]);
  useEffect(() => () => { lineGeo.dispose(); mat.dispose(); }, [lineGeo, mat]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    built.cyl.forEach((c, i) => {
      const t = segTransform(c.a, c.b);
      d.position.set(...t.pos); d.quaternion.copy(t.q); d.scale.set(c.r, t.len, c.r); d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [built]);
  return (
    <group>
      <instancedMesh key={built.cyl.length} ref={ref} args={[GEO.rootCyl, mat, built.cyl.length]} frustumCulled={false} />
      <lineSegments geometry={lineGeo} frustumCulled={false}>
        <lineBasicMaterial color={color} transparent opacity={0.8} />
      </lineSegments>
    </group>
  );
}

/* ---------- camera, lighting, ground, hotspots, labels ---------- */
export function CameraRig({ cfg, resetKey, autoRotate, reduced, focus }) {
  const { camera } = useThree();
  const ctl = useRef();
  const goal = useRef({ active: true });
  const posV = useMemo(() => new THREE.Vector3(), []);
  const tgtV = useMemo(() => new THREE.Vector3(), []);
  useLayoutEffect(() => {
    posV.set(...cfg.pos); tgtV.set(...cfg.target);
    if (reduced) {
      camera.position.copy(posV);
      if (ctl.current) { ctl.current.target.copy(tgtV); ctl.current.update(); }
      goal.current.active = false;
    } else goal.current.active = true;
  }, [cfg, resetKey, reduced, camera, posV, tgtV]);
  // Focus on a component: keep the viewing direction, move closer and re-aim at the part.
  useLayoutEffect(() => {
    const c = ctl.current;
    if (!focus || !c) return;
    const tgt = new THREE.Vector3(...focus.pos);
    const dir = camera.position.clone().sub(c.target);
    const dist = clamp(dir.length() * 0.6, cfg.min, 7.5);
    dir.normalize();
    tgtV.copy(tgt);
    posV.copy(tgt).addScaledVector(dir, dist);
    posV.y = Math.max(posV.y, tgt.y + 0.9);
    if (reduced) { camera.position.copy(posV); c.target.copy(tgtV); c.update(); goal.current.active = false; } else goal.current.active = true;
  }, [focus && focus.k]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    const c = ctl.current;
    if (!c) return;
    const g = goal.current;
    if (g.active) {
      const k = 1 - Math.pow(0.0008, Math.min(dt, 0.05));
      camera.position.lerp(posV, k);
      c.target.lerp(tgtV, k);
      if (camera.position.distanceTo(posV) < 0.03 && c.target.distanceTo(tgtV) < 0.03) g.active = false;
    }
    if (camera.position.y < 0.35) camera.position.y = 0.35; // never dip under the floor
    c.update();
  });
  return (
    <OrbitControls ref={ctl} makeDefault enableDamping dampingFactor={0.08} minDistance={cfg.min} maxDistance={cfg.max}
      minPolarAngle={0.15} maxPolarAngle={Math.PI / 2 - 0.04} enablePan autoRotate={autoRotate && !reduced} autoRotateSpeed={0.8}
      onStart={() => { goal.current.active = false; }} />
  );
}
export function Lighting({ bounds = 8, tint = "#ffffff", intensity = 1.0, ambient = 0.55 }) {
  return (
    <>
      <ambientLight intensity={ambient} />
      <hemisphereLight args={["#cfe8ff", "#1b2b22", 0.5]} />
      <directionalLight position={[6, 11, 6]} intensity={intensity} color={tint} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004}
        shadow-camera-left={-bounds} shadow-camera-right={bounds} shadow-camera-top={bounds} shadow-camera-bottom={-bounds} shadow-camera-near={1} shadow-camera-far={40} />
    </>
  );
}
export function Ground({ radius = 14, color = "#0d231c", grid = true }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius, 64]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {grid && <gridHelper args={[radius * 2, radius * 2, "#1f4a3b", "#12302a"]} position={[0, 0.004, 0]} />}
    </group>
  );
}
/** Animates a scene in (scale/rise) whenever it mounts; instant for reduced motion. */
export function SceneEnter({ children, reduced }) {
  const ref = useRef();
  const k = useRef(reduced ? 1 : 0);
  useFrame((_, dt) => {
    if (!ref.current) return;
    k.current = Math.min(1, k.current + Math.min(dt, 0.05) * 1.8);
    const e = 1 - Math.pow(1 - k.current, 3);
    ref.current.scale.setScalar(0.88 + 0.12 * e);
    ref.current.position.y = (1 - e) * -0.6;
  });
  return <group ref={ref}>{children}</group>;
}

/**
 * Minimal DOM overlay anchored to a 3D point (replacement for drei's <Html>, which
 * unmounts a React root synchronously and conflicts with React 19). The overlay is
 * projected to screen space each frame and its root is unmounted in a microtask.
 */
export function Html({ position, children, style, zIndexRange = [20, 0] }) {
  const { gl, camera, size } = useThree();
  const anchor = useRef();
  const rootRef = useRef(null);
  const vec = useMemo(() => new THREE.Vector3(), []);
  const el = useMemo(() => {
    const d = document.createElement("div");
    d.style.cssText = "position:absolute;left:0;top:0;will-change:transform;pointer-events:none;";
    return d;
  }, []);
  useLayoutEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return undefined;
    parent.appendChild(el);
    const root = createRoot(el);
    rootRef.current = root;
    return () => {
      rootRef.current = null;
      if (el.parentElement) el.parentElement.removeChild(el);
      queueMicrotask(() => { try { root.unmount(); } catch { /* already gone */ } });
    };
  }, [gl, el]);
  useLayoutEffect(() => {
    if (rootRef.current) rootRef.current.render(<div style={{ transform: "translate(-50%,-50%)", ...style }}>{children}</div>);
  });
  useFrame(() => {
    if (!anchor.current) return;
    anchor.current.getWorldPosition(vec);
    const dist = vec.distanceTo(camera.position);
    vec.project(camera);
    el.style.display = vec.z > 1 ? "none" : "block";
    el.style.transform = `translate3d(${(vec.x * 0.5 + 0.5) * size.width}px,${(-vec.y * 0.5 + 0.5) * size.height}px,0)`;
    el.style.zIndex = String(Math.max(0, Math.round(zIndexRange[0] - Math.min(dist, 40) * 0.4)));
  });
  return <group ref={anchor} position={position} />;
}
/** Data-driven info marker: h = {id, p:[x,y,z], title, text}. */
export function Hotspot({ h, index, ui, accent }) {
  const open = ui.hot === h.id;
  return (
    <Html position={h.p} center zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
      <div className="relative" style={{ pointerEvents: "none", "--pin": accent }}>
        <button type="button" className="agri-pin" aria-label={`${h.title}: ${open ? "hide" : "show"} description`} aria-expanded={open}
          onClick={() => ui.setHot(open ? null : h.id)} style={{ pointerEvents: "auto" }}>{index + 1}</button>
        {ui.labels && !open && <span className="agr-pin-label">{h.title}</span>}
        {open && (
          <div role="dialog" aria-label={h.title} className="agr-pin-card" style={{ pointerEvents: "auto", zIndex: 5 }}>
            <b>{h.title}</b>{h.text}
          </div>
        )}
      </div>
    </Html>
  );
}
export function HotspotLayer({ list = [], ui, accent }) {
  if (ui.noPins) return null;
  return list.map((h, i) => <Hotspot key={h.id} h={h} index={i} ui={ui} accent={accent} />);
}
export function Label({ position, text, show = true, color = "#F8FAFC" }) {
  if (!show) return null;
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <div className="agr-mono whitespace-nowrap rounded-md border border-line bg-black/60 px-1.5 py-0.5 text-[10px]" style={{ color, pointerEvents: "none" }}>{text}</div>
    </Html>
  );
}
/** Water ripples: expanding rings on a horizontal plane (cheap, no shader). */
export function Ripples({ position, radius = 1, clock, color = "#bfe9ff", count = 3, speed = 0.25 }) {
  const refs = useRef([]);
  useFrame(() => {
    const t = clock.current.t;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * speed + i / count) % 1;
      m.scale.setScalar(0.15 + k * radius);
      m.material.opacity = (1 - k) * 0.35;
    });
  });
  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0]}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el; }}>
          <ringGeometry args={[0.92, 1, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 6. SCENES 1–2: VERTICAL FARM and HYDROPONICS (NFT)                  */
/* ------------------------------------------------------------------ */
export const tmpColor = new THREE.Color();
export const smooth01 = (x) => x * x * (3 - 2 * x);
/** Many static copies of one geometry in a single draw call. */
export function Instances({ items, geometry = GEO.box, material = M.rockwool, cast = false }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    items.forEach((it, i) => {
      d.position.set(...it.p);
      d.rotation.set(...(it.r || [0, 0, 0]));
      if (Array.isArray(it.s)) d.scale.set(...it.s); else d.scale.setScalar(it.s ?? 1);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      if (it.c) m.setColorAt(i, tmpColor.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [items, geometry, material]);
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} castShadow={cast} frustumCulled={false} />;
}
/** Rising bubbles (air-stone aeration); active() returns 0..1 share of visible bubbles. */
export function Bubbles({ origin, radius = 0.15, height = 0.6, max = 60, active, clock }) {
  const st = useMemo(() => {
    const rnd = rand(9);
    return { u: Float32Array.from({ length: max }, () => rnd()), ox: Float32Array.from({ length: max }, () => (rnd() - 0.5) * radius * 2),
      oz: Float32Array.from({ length: max }, () => (rnd() - 0.5) * radius * 2), sp: Float32Array.from({ length: max }, () => 0.25 + rnd() * 0.3) };
  }, [max, radius]);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 3), 3)); return g; }, [max]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const dt = clock.current.dt, t = clock.current.t, n = Math.floor(max * clamp(active(), 0, 1)), pos = geo.attributes.position.array;
    for (let i = 0; i < max; i++) {
      if (i >= n) { pos[i * 3 + 1] = -100; continue; }
      st.u[i] = (st.u[i] + dt * st.sp[i]) % 1;
      pos[i * 3] = origin[0] + st.ox[i] + Math.sin(t * 3 + i) * 0.01;
      pos[i * 3 + 1] = origin[1] + st.u[i] * height;
      pos[i * 3 + 2] = origin[2] + st.oz[i];
    }
    geo.attributes.position.needsUpdate = true;
  });
  return <points geometry={geo} frustumCulled={false}><pointsMaterial color="#e6f8ff" size={0.04} transparent opacity={0.85} depthWrite={false} sizeAttenuation /></points>;
}
/** Small floating data panel anchored in 3D space. */
export function Readout({ position, title, rows, accent }) {
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <div className="agr-readout agr-mono w-40 rounded-lg border bg-black/75 p-2 text-[10px] leading-tight text-white" style={{ borderColor: accent + "77", pointerEvents: "none" }}>
        <div className="mb-1 font-semibold uppercase tracking-wide" style={{ color: accent }}>{title}</div>
        {rows.map((r) => (
          <div key={r[0]} className="flex justify-between gap-2"><span className="text-white/70">{r[0]}</span><span style={{ color: r[2] || "#F8FAFC" }}>{r[1]}</span></div>
        ))}
      </div>
    </Html>
  );
}
export const pvcTrans = mk("#dfe9ee", { transparent: true, opacity: 0.32, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false });
