import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sky, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { rand } from "../lib/utils.js";
import { Box, M, mc } from "./kit.jsx";
import { Forest, Patch, texMat } from "./extras.jsx";

/** Environmental backdrops: open field with sky and distant hills, a glass greenhouse hall, or an interior lab/grow room. */
function Hills({ t3 }) {
  const geos = useMemo(() => [0, 1, 2].map((k) => {
    const r = rand(40 + k), seg = 64, pos = [], idx = [], R = 62 + k * 14, base = 0.5 + k * 0.4;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * 6.2832, h = (4.5 - k) * (0.5 + 0.5 * Math.sin(a * (2 + k) + k * 2)) + r() * 0.8 + base;
      pos.push(Math.cos(a) * R, 0, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R);
    }
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }), []);
  return geos.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color={t3.hills[i]} roughness={1} side={THREE.DoubleSide} fog /></mesh>);
}
function Clouds({ reduced }) {
  const ref = useRef();
  const puffs = useMemo(() => { const r = rand(9); return Array.from({ length: 7 }, () => ({ x: (r() - 0.5) * 140, y: 26 + r() * 10, z: -30 - r() * 50, s: 5 + r() * 5 })); }, []);
  useFrame((_, dt) => { if (ref.current && !reduced) ref.current.position.x = ((ref.current.position.x + dt * 0.6 + 70) % 140) - 70; });
  return (
    <group ref={ref}>{puffs.map((p, i) => (
      <group key={i} position={[p.x, p.y, p.z]}>
        {[[0, 0], [p.s * 0.6, -0.4], [-p.s * 0.6, -0.5], [p.s * 0.2, 0.6]].map((o, k) => <mesh key={k} position={[o[0], o[1], 0]} scale={[p.s * 0.7, p.s * 0.35, p.s * 0.45]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} fog={false} /></mesh>)}
      </group>))}</group>
  );
}
function FieldBackdrop({ t3, reduced }) {
  const grass = useMemo(() => texMat("grass", new THREE.Color(t3.grass).lerp(new THREE.Color("#ffffff"), 0.45).getStyle(), 40, 40, { roughness: 1 }), [t3.grass]);
  return (
    <>
      <Sky distance={450000} sunPosition={t3.sun} turbidity={t3.turb} rayleigh={t3.rayleigh} mieCoefficient={t3.mie} mieDirectionalG={t3.mieG} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={grass}><circleGeometry args={[80, 48]} /></mesh>
      <Hills t3={t3} />
      <Forest count={46} rMin={22} rMax={40} seed={5} />
      <Forest count={24} rMin={46} rMax={58} seed={8} scale={1.4} />
      <Clouds reduced={reduced} />
    </>
  );
}
export function GlassHall({ w = 22, d = 14, h = 4, ridge = 6, sky = true }) {
  const frame = M.metal, glass = M.glass;
  const n = 7;
  return (
    <group>
      <Patch p={[0, 0.012, 0]} s={[w, d]} kind="concrete" tile={2.5} color="#c8cfca" />
      {/* side walls */}
      {[-1, 1].map((s) => <Box key={s} p={[0, h / 2, (s * d) / 2]} s={[w, h, 0.04]} m={glass} />)}
      {[-1, 1].map((s) => <Box key={"e" + s} p={[(s * w) / 2, h / 2, 0]} s={[0.04, h, d]} m={glass} />)}
      {/* roof slopes */}
      {[-1, 1].map((s) => { const run = d / 2, rise = ridge - h, len = Math.hypot(run, rise), ang = Math.atan2(rise, run); return <Box key={"r" + s} p={[0, h + rise / 2, (s * run) / 2]} s={[w, 0.04, len]} r={[s * ang, 0, 0]} m={glass} />; })}
      {/* frame arches */}
      {Array.from({ length: n }, (_, i) => -w / 2 + (i * w) / (n - 1)).map((x) => (
        <group key={x}>
          {[-1, 1].map((s) => <Box key={s} p={[x, h / 2, (s * d) / 2]} s={[0.1, h, 0.1]} m={frame} cast />)}
          {[-1, 1].map((s) => { const run = d / 2, rise = ridge - h, len = Math.hypot(run, rise), ang = Math.atan2(rise, run); return <Box key={"a" + s} p={[x, h + rise / 2, (s * run) / 2]} s={[0.08, 0.08, len]} r={[s * ang, 0, 0]} m={frame} />; })}
        </group>
      ))}
      <Box p={[0, ridge, 0]} s={[w, 0.1, 0.1]} m={frame} />
      {sky && null}
    </group>
  );
}
export function RoomShell({ t3 }) {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: t3.roomWall, roughness: 0.9 }), [t3.roomWall]);
  const floor = useMemo(() => texMat("tile", "#b9c2bd", 14, 14, { roughness: 0.55 }), []);
  useEffect(() => () => wall.dispose(), [wall]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow material={floor}><planeGeometry args={[28, 28]} /></mesh>
      <mesh position={[0, 4.5, -7.5]} receiveShadow material={wall}><boxGeometry args={[28, 9, 0.3]} /></mesh>
      <mesh position={[-14, 4.5, 0]} receiveShadow material={wall}><boxGeometry args={[0.3, 9, 28]} /></mesh>
      <mesh position={[14, 4.5, 0]} receiveShadow material={wall}><boxGeometry args={[0.3, 9, 28]} /></mesh>
      {/* wall baseboard strip and ceiling light panels */}
      <Box p={[0, 0.15, -7.3]} s={[28, 0.3, 0.1]} m={mc("#2a3a40")} />
      {[-8, 0, 8].map((x) => <Box key={x} p={[x, 8.8, -4]} s={[4, 0.05, 1]} m={mc("#ffffff", { emissive: "#ffffff", emissiveIntensity: 1.5 })} />)}
    </group>
  );
}
/** Complete environment for a model: background, fog, lights, image-based lighting. kind = field | greenhouse | room. */
export function Stage({ kind = "field", t3, themeId, extent = 9, hall, reduced }) {
  const sun = useMemo(() => new THREE.Vector3(...t3.sun).normalize().multiplyScalar(36), [t3]);
  const room = kind === "room";
  const dir = useRef();
  useEffect(() => { if (dir.current) { dir.current.target.position.set(0, 0, 0); dir.current.target.updateMatrixWorld(); } }, [kind]);
  return (
    <>
      <color attach="background" args={[room ? t3.roomFloor : t3.fog]} />
      <fog attach="fog" args={[room ? t3.roomFloor : t3.fog, room ? 30 : 26, room ? 90 : 105]} />
      {!room && <FieldBackdrop t3={t3} reduced={reduced} />}
      {kind === "greenhouse" && <GlassHall {...(hall || {})} />}
      {room && <RoomShell t3={t3} />}
      <ambientLight intensity={room ? 0.55 : t3.amb} color={room ? t3.roomTone : "#ffffff"} />
      <hemisphereLight args={[room ? t3.roomTone : t3.hemiSky, room ? t3.roomFloor : t3.hemiGround, room ? 0.7 : 0.65]} />
      <directionalLight ref={dir} position={room ? [4, 9, 5] : sun.toArray()} intensity={room ? 1.0 : t3.sunI} color={room ? t3.roomTone : t3.sunColor} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.04}
        shadow-camera-left={-extent} shadow-camera-right={extent} shadow-camera-top={extent} shadow-camera-bottom={-extent} shadow-camera-near={1} shadow-camera-far={90} />
      <Environment key={themeId + kind} resolution={64} frames={1} environmentIntensity={t3.env}>
        <Lightformer form="rect" intensity={room ? 2.2 : 3} color={room ? t3.roomTone : t3.sunColor} position={room ? [0, 8, 0] : sun.clone().multiplyScalar(0.5).toArray()} scale={[14, 14, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.1} color={room ? t3.roomWall : t3.hemiSky} position={[0, 10, -8]} scale={[30, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.6} color={room ? t3.roomWall : t3.fog} position={[-10, 3, 6]} rotation-y={Math.PI / 2} scale={[20, 6, 1]} />
      </Environment>
    </>
  );
}
