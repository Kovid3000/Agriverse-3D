import { useEffect, useLayoutEffect, useMemo, useRef } from "react";

import { useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";

import * as THREE from "three";

import { C, clamp, lerpHex, rand } from "../lib/utils.js";
import { CORE as PRACTICES, paramStatus, svp } from "../data/core.js";
import { Patch } from "../three/extras.jsx";
import { Ball, Box, Bubbles, Cyl, GEO, Html, Instances, Label, LeafyPlants, M, PathFlow, PipeRun, Readout, Ripples, RootField, Seg, Tank, mc, mk, pvcTrans, samplePath, tmpColor, useLive, useSimClock } from "../three/kit.jsx";

/* ---------------------------- VERTICAL FARM ---------------------------- */
export const V_TIERS = [0.55, 1.35, 2.15, 2.95, 3.75];
export const V_LETTUCE = (() => {
  const out = [], rnd = rand(21);
  [0, 1, 3].forEach((ti) => [-0.38, 0.38].forEach((row) => { for (let i = 0; i < 8; i++) out.push({ p: [-1.75 + i * 0.5 + (rnd() - 0.5) * 0.06, V_TIERS[ti] + 0.14, row + (rnd() - 0.5) * 0.05], s: 0.8 + rnd() * 0.45, seed: out.length + 1 }); }));
  return out;
})();
export const V_BASIL = (() => {
  const out = [], rnd = rand(33);
  [2, 4].forEach((ti) => [-0.38, 0.38].forEach((row) => { for (let i = 0; i < 8; i++) out.push({ p: [-1.75 + i * 0.5 + (rnd() - 0.5) * 0.06, V_TIERS[ti] + 0.14, row + (rnd() - 0.5) * 0.05], s: 0.75 + rnd() * 0.4, seed: out.length + 101 }); }));
  return out;
})();
export const V_PLUGS = [...V_LETTUCE, ...V_BASIL].map((pl) => ({ p: [pl.p[0], pl.p[1] - 0.04, pl.p[2]], s: [0.1, 0.09, 0.1] }));
export const V_COL = ["#3a9a47", "#63bd5a"], V_COL_BASIL = ["#2d7a3a", "#4ea64c"];
export const V_SUPPLY = [[3.15, 0.5, 0], [2.55, 0.5, 0], [2.55, 4.3, 0]];
export const V_BRANCH = V_TIERS.map((y) => [[2.55, y + 0.14, 0], [-2.45, y + 0.14, 0]]);
export const V_RETURN = [[-2.5, 4.2, 0], [-2.5, 0.25, 0], [-2.5, 0.25, 1.25], [3.6, 0.25, 1.25], [3.6, 0.25, 0.55]];
export const V_FLOW_PATHS = [V_SUPPLY, ...V_BRANCH, V_RETURN];

export function VerticalFarmScene({ v, ui }) {
  const live = useLive(v, ui);
  const clock = useSimClock(live);
  const { scene } = useThree();
  const ledMats = useMemo(() => [C.pink, "#60A5FA", "#A855F7"].map((c) => new THREE.MeshStandardMaterial({ color: "#1a1a22", emissive: c, emissiveIntensity: 1, roughness: 0.4 })), []);
  const lights = useRef([]);
  const ambRef = useRef();
  const phase = useRef(1);
  const statusRef = useRef();
  useEffect(() => () => ledMats.forEach((m) => m.dispose()), [ledMats]);
  useEffect(() => () => { if (scene.fog) scene.fog.far = 40; }, [scene]);
  useFrame(() => {
    const { v: val, ui: u } = live.current;
    const I = val.lightIntensity / 100, t = clock.current.t;
    // compressed 36 s "day": lights follow the photoperiod, dimming (not vanishing) in the dark phase
    const hour = ((t / 36) * 24) % 24;
    const target = u.reduced || hour < val.photoperiod ? 1 : 0.3;
    phase.current += (target - phase.current) * 0.06;
    const pulse = 1 + 0.04 * Math.sin(t * 2.2);
    const k = I * phase.current * pulse;
    const mix = new THREE.Color();
    ledMats.forEach((m, i) => {
      mix.set([C.pink, "#60A5FA", "#A855F7"][i]).lerp(tmpColor.set("#ffffff"), I * 0.25); // brighter LEDs drift whiter
      m.emissive.copy(mix); m.emissiveIntensity = k * 2.8;
    });
    lights.current.forEach((l) => { if (l) l.intensity = k * 4.5; });
    if (ambRef.current) ambRef.current.color.set(lerpHex("#9ec9ff", "#ffd9a8", (val.temperature - 16) / 16)); // cool-to-warm ambient tint
    if (scene.fog) scene.fog.far = 90 - ((val.humidity - 40) / 50) * 35; // humid air = more haze
    if (statusRef.current) statusRef.current.textContent = hour < val.photoperiod || u.reduced ? "LIGHTS ON" : "DARK PERIOD";
  });
  const vpd = svp(v.temperature) * (1 - v.humidity / 100);
  const dli = (v.lightIntensity / 100) * 400 * v.photoperiod * 3600 / 1e6;
  const ppfd = Math.round((v.lightIntensity / 100) * 400);
  return (
    <group>
      <ambientLight ref={ambRef} intensity={0.35} />
      {/* structural frame: four columns, tier rails and top frame */}
      {[[-2.35, -0.9], [2.35, -0.9], [-2.35, 0.9], [2.35, 0.9]].map((c, i) => <Box key={i} p={[c[0], 2.45, c[1]]} s={[0.1, 4.9, 0.1]} m={M.metal} cast />)}
      {[...V_TIERS, 4.85].map((y, i) => (
        <group key={i}>
          {[-0.9, 0.9].map((z) => <Box key={z} p={[0, y - 0.04, z]} s={[4.8, 0.08, 0.08]} m={M.metal} />)}
          {[-2.3, 2.3].map((x) => <Box key={x} p={[x, y - 0.04, 0]} s={[0.08, 0.08, 1.8]} m={M.metal} />)}
        </group>
      ))}
      {/* growing trays with shallow nutrient solution */}
      {V_TIERS.map((y, i) => (
        <group key={i}>
          <Box p={[0, y + 0.02, 0]} s={[4.05, 0.1, 1.5]} m={M.pvc} cast recv />
          <Box p={[0, y + 0.075, 0]} s={[3.9, 0.02, 1.38]} m={M.water} />
          <Box p={[0, y + 0.1, 0]} s={[3.98, 0.03, 1.45]} m={M.white} />
          {[-0.38, 0.38].map((z, k) => (
            <group key={k}>
              <Box p={[0, y + 0.71, z]} s={[3.9, 0.06, 0.16]} m={M.darkMetal} />
              {[-0.045, 0, 0.045].map((dz, m) => <Box key={m} p={[0, y + 0.67, z + dz]} s={[3.8, 0.025, 0.04]} m={ledMats[m]} />)}
            </group>
          ))}
        </group>
      ))}
      <Instances items={V_PLUGS} material={M.rockwool} />
      <LeafyPlants plants={V_LETTUCE} leaves={8} leafSize={0.24} colors={V_COL} clock={clock} sway={0.05} />
      <LeafyPlants plants={V_BASIL} leaves={10} leafSize={0.17} colors={V_COL_BASIL} clock={clock} sway={0.04} upright={0.2} />
      <pointLight ref={(el) => { lights.current[0] = el; }} position={[0, 1.8, 1.4]} color={C.pink} distance={7} decay={2} />
      <pointLight ref={(el) => { lights.current[1] = el; }} position={[0, 3.6, 1.4]} color="#c084fc" distance={7} decay={2} />
      {/* nutrient piping, reservoir and pump */}
      <PipeRun pts={V_SUPPLY} r={0.05} m={M.pvc} />
      {V_BRANCH.map((b, i) => <Seg key={i} a={b[0]} b={b[1]} r={0.025} m={M.pvc} />)}
      <PipeRun pts={V_RETURN} r={0.045} m={M.pvcDark} />
      <Tank p={[3.6, 0, 0]} r={0.55} h={1.1} level={0.72} />
      <Box p={[3.15, 0.38, 0]} s={[0.35, 0.28, 0.3]} m={M.darkMetal} cast />
      <PathFlow paths={V_FLOW_PATHS} perPath={14} speed={() => 0.17} color={C.aqua} size={0.075} clock={clock} />
      {/* environmental monitoring unit */}
      <Box p={[-3.3, 0.5, 0.3]} s={[0.06, 1.0, 0.06]} m={M.metal} />
      <Box p={[-3.3, 1.45, 0.3]} s={[0.55, 0.8, 0.22]} m={M.darkMetal} cast />
      <Box p={[-3.3, 1.55, 0.42]} s={[0.4, 0.3, 0.01]} m={mc("#0b3", { emissive: "#34D399", emissiveIntensity: 0.9 })} />
      <Cyl p={[-3.3, 1.98, 0.3]} r={0.015} h={0.3} m={M.metal} />
      <Readout position={[-3.3, 2.55, 0.35]} title="Environment" accent={C.pink}
        rows={[["Temp", `${v.temperature.toFixed(1)} °C`], ["RH", `${Math.round(v.humidity)} %`], ["VPD", `${vpd.toFixed(2)} kPa`], ["DLI*", `${dli.toFixed(1)} mol`]]} />
      <Html position={[-3.3, 2.0, 0.35]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}><div ref={statusRef} className="agr-mono rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-pink-300" style={{ pointerEvents: "none" }}>LIGHTS ON</div></Html>
      {ui.scientific && (
        <>
          <Label position={[0, 5.15, 0.9]} text={`PPFD ≈ ${ppfd} µmol m⁻² s⁻¹`} color={C.pink} />
          <Label position={[2.85, 2.4, 0.25]} text="Supply ↑" color={C.aqua} />
          <Label position={[-2.8, 2.4, 0.25]} text="Return ↓" color={C.aqua} />
          <Label position={[0, 0.15, 1.25]} text="Return to reservoir →" color={C.aqua} />
        </>
      )}
    </group>
  );
}

/* ---------------------------- HYDROPONICS (NFT) ---------------------------- */
export const H_Z = [-1.6, -0.8, 0, 0.8, 1.6];
export const H_SLOPE = 0.025;
export const yLid = (x) => 1.375 - H_SLOPE * x; // channel lid height along the slope
export const H_PLANTS = (() => {
  const out = [], rnd = rand(55);
  H_Z.forEach((z) => { for (let i = 0; i < 9; i++) { const x = -2.5 + i * 0.62; out.push({ p: [x, yLid(x) + 0.1, z], s: 0.85 + rnd() * 0.4, seed: out.length + 7 }); } });
  return out;
})();
export const H_POTS = H_PLANTS.map((pl) => ({ p: [pl.p[0], pl.p[1] - 0.05, pl.p[2]], s: [0.1, 0.12, 0.1] }));
export const H_ANCHORS = H_PLANTS.map((pl) => [pl.p[0], pl.p[1] - 0.12, pl.p[2]]);
export const H_ROOT_OPTS = { roots: 5, segs: 3, length: 0.27, spread: 1.15, thick: 0.009, branchP: 0.6, seed: 13 };
export const H_COL = ["#4aa84f", "#8ed56a"];
export const H_SUPPLY = [[4.6, 0.4, 1.5], [4.6, 0.4, 2.3], [-3.4, 0.4, 2.3], [-3.4, 1.75, 2.3], [-3.4, 1.75, -1.8]];
export const H_RETURN = [[3.35, 1.0, -1.8], [3.35, 1.0, 0], [4.6, 1.0, 0], [4.6, 0.85, 0]];
export const H_CH_PATHS = H_Z.map((z) => [[-3.4, 1.75, z], [-3.0, 1.5, z], [-2.9, yLid(-2.9) - 0.2, z], [2.9, yLid(2.9) - 0.2, z], [3.35, 1.0, z]]);
export const H_ALL_PATHS = [...H_CH_PATHS, H_RETURN];
export const H_SUPPLY_PATH = [[4.6, 0.4, 1.5], [4.6, 0.4, 2.3], [-3.4, 0.4, 2.3], [-3.4, 1.75, 2.3], [-3.4, 1.75, 0]];

const DWC_X = [-2.4, -1.2, 0, 1.2, 2.4];
const DWC_Z = [-1.3, 0, 1.3];
const DWC_POT_ITEMS = DWC_X.map((x) => ({ p: [x, 1.07, 0], s: [0.2, 0.08, 0.2] }));
const DWC_PLANT_ITEMS = DWC_X.map((x, i) => ({ p: [x, 1.1, 0], s: 1.25, seed: i + 21 }));
const DWC_ANCHORS = DWC_Z.flatMap((z) => DWC_X.map((x) => [x, 1.02, z]));
const DRIP_PLANTS = DWC_X.map((x, i) => ({ p: [x, 0.64, 0], s: 1.3, seed: i + 5 }));
const DRIP_PATHS = DWC_X.map((x) => [[x, 1.14, 0], [x, 0.72, 0]]);
export function HydroponicsScene({ v, ui }) {
  const live = useLive(v, ui);
  const clock = useSimClock(live);
  const filmMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a5e4ff", transparent: true, opacity: 0.6, roughness: 0.1, emissive: "#0b3b52", emissiveIntensity: 0.3 }), []);
  const tankMat = useMemo(() => filmMat.clone(), [filmMat]);
  useEffect(() => () => { filmMat.dispose(); tankMat.dispose(); }, [filmMat, tankMat]);
  useFrame(() => {
    const { v: val } = live.current;
    // EC drives nutrient concentration: deeper, more saturated blue as dissolved salts rise
    const c = lerpHex("#bdeeff", "#1a5fd0", (val.ec - 0.5) / 3);
    filmMat.color.set(c); tankMat.color.set(c);
    filmMat.opacity = tankMat.opacity = 0.42 + ((val.ec - 0.5) / 3) * 0.4;
  });
  const specs = PRACTICES.hydroponics.params;
  const sPh = paramStatus(specs[0], v.pH), sEc = paramStatus(specs[1], v.ec), sDo = paramStatus(specs[3], v.dissolvedOxygen);
  const sys = v.system || "nft";
  const speed = () => 0.04 + live.current.v.flowRate * 0.09;
  return (
    <group>
      {/* frame: legs and cross rails (slightly under the channels) */}
      {[-2.8, 0, 2.8].map((x) => (
        <group key={x}>
          <Box p={[x, 0.99, 0]} s={[0.06, 0.06, 4.4]} m={M.metal} />
          {[-2.1, 2.1].map((z) => <Box key={z} p={[x, 0.5, z]} s={[0.07, 1.0, 0.07]} m={M.metal} cast />)}
        </group>
      ))}
      {sys === "nft" && (<>
      {/* sloped PVC channels: translucent walls reveal roots; lid carries the net pots */}
      {H_Z.map((z) => (
        <group key={z} position={[0, 1.375 - 0.11 - 0.0, z]} rotation={[0, 0, -H_SLOPE]}>
          <Box p={[0, -0.02, 0]} s={[6.0, 0.03, 0.55]} m={M.pvc} recv />
          {[-0.26, 0.26].map((dz) => <Box key={dz} p={[0, 0.09, dz]} s={[6.0, 0.22, 0.03]} m={pvcTrans} />)}
          <Box p={[0, 0.0, 0]} s={[5.98, 0.02, 0.46]} m={filmMat} />
          <Box p={[0, 0.21, 0]} s={[6.0, 0.025, 0.56]} m={M.white} cast />
        </group>
      ))}
      <Instances items={H_POTS} geometry={GEO.cyl} material={M.blackPlastic} cast />
      <LeafyPlants plants={H_PLANTS} leaves={9} leafSize={0.26} colors={H_COL} clock={clock} sway={0.045} cast />
      <RootField anchors={H_ANCHORS} opts={H_ROOT_OPTS} color="#F3EBD3" />
      </>)}
      {sys === "dwc" && (<>
        {DWC_Z.map((z) => (
          <group key={z} position={[0, 0, z]}>
            <Box p={[0, 0.55, 0]} s={[5.8, 0.9, 0.9]} m={pvcTrans} />
            <Box p={[0, 0.5, 0]} s={[5.7, 0.78, 0.82]} m={filmMat} />
            <Box p={[0, 1.02, 0]} s={[5.8, 0.05, 0.9]} m={M.white} cast recv />
            <Instances items={DWC_POT_ITEMS} geometry={GEO.cyl} material={M.blackPlastic} cast />
            <LeafyPlants plants={DWC_PLANT_ITEMS} leaves={9} leafSize={0.24} colors={H_COL} clock={clock} sway={0.04} cast />
            <Bubbles origin={[0, 0.12, 0]} radius={2.7} height={0.7} active={() => (live.current.v.dissolvedOxygen - 2) / 10} clock={clock} />
          </group>
        ))}
        <RootField anchors={DWC_ANCHORS} opts={H_ROOT_OPTS} color="#F3EBD3" />
      </>)}
      {sys === "drip" && (<>
        {DWC_Z.map((z) => (
          <group key={z} position={[0, 0, z]}>
            <Box p={[0, 0.3, 0]} s={[5.8, 0.6, 0.5]} m={mc("#f3f0e6", { roughness: 0.85 })} cast recv />
            <Box p={[0, 0.61, 0]} s={[5.7, 0.04, 0.42]} m={mc("#3a2a1a", { roughness: 1 })} />
            <Seg a={[-2.9, 1.15, 0]} b={[2.9, 1.15, 0]} r={0.018} m={M.pvcDark} />
            {DWC_X.map((x) => <Seg key={x} a={[x, 1.15, 0]} b={[x, 0.7, 0]} r={0.008} m={M.pvcDark} />)}
            <LeafyPlants plants={DRIP_PLANTS} leaves={10} leafSize={0.3} colors={H_COL} clock={clock} sway={0.04} cast />
            <PathFlow paths={DRIP_PATHS} perPath={4} speed={() => 0.1 + live.current.v.flowRate * 0.04} color="#7dd3fc" size={0.05} clock={clock} seed={11} />
          </group>
        ))}
        <Seg a={[-3.4, 1.75, -1.3]} b={[-3.4, 1.15, 0]} r={0.03} m={M.pvc} />
      </>)}
      {/* supply manifold, inlets, outlet drops, return gutter */}
      <PipeRun pts={H_SUPPLY} r={0.05} m={M.pvc} />
      {H_Z.map((z) => <Seg key={"in" + z} a={[-3.4, 1.75, z]} b={[-2.95, 1.5, z]} r={0.03} m={M.pvc} />)}
      {H_Z.map((z) => <Seg key={"out" + z} a={[3.0, 1.08, z]} b={[3.35, 1.0, z]} r={0.035} m={M.pvcDark} />)}
      <PipeRun pts={H_RETURN} r={0.06} m={M.pvcDark} />
      <Tank p={[4.6, 0, 0]} r={0.6} h={0.9} level={0.78} liquid={tankMat} />
      <Box p={[4.6, 0.2, 1.3]} s={[0.55, 0.4, 0.45]} m={M.darkMetal} cast />
      <Cyl p={[4.6, 0.45, 1.3]} r={0.14} h={0.18} m={mc(C.aqua, { metalness: 0.4 })} />
      <PipeRun pts={[[4.6, 0.3, 0.5], [4.6, 0.3, 1.1]]} r={0.04} m={M.pvc} />
      <Bubbles origin={[4.4, 0.08, -0.2]} radius={0.12} height={0.55} active={() => (live.current.v.dissolvedOxygen - 2) / 10} clock={clock} />
      {/* solution flow: speed follows the flow-rate slider */}
      <PathFlow paths={H_ALL_PATHS} perPath={26} speed={speed} color="#7dd3fc" size={0.07} clock={clock} seed={3} />
      <PathFlow paths={[H_SUPPLY_PATH]} perPath={30} speed={() => speed() * 0.8} color="#38BDF8" size={0.07} clock={clock} seed={4} />
      <Readout position={[4.6, 2.2, 0]} title="Solution" accent={C.aqua}
        rows={[["pH", v.pH.toFixed(1), sPh.color], ["EC", `${v.ec.toFixed(1)} mS/cm`, sEc.color], ["DO", `${v.dissolvedOxygen.toFixed(1)} mg/L`, sDo.color], ["Flow", `${v.flowRate.toFixed(1)} L/min`]]} />
      {ui.scientific && (
        <>
          <Label position={[-3.55, 2.0, 2.3]} text="Supply manifold" color={C.aqua} />
          <Label position={[3.5, 0.75, -1.9]} text="Return gutter" color={C.cyan} />
          <Label position={[0, 1.95, 0]} text={`Slope ≈ ${(H_SLOPE * 100).toFixed(1)}% (drawn steeper than usual)`} color={C.sage} />
          <Label position={[0.6, 0.75, 2.4]} text="Pump → manifold" color={C.aqua} />
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 7. SCENES 3–4: AEROPONICS and ORGANIC FARMING                       */
/* ------------------------------------------------------------------ */

/* ---------------------------- AEROPONICS ---------------------------- */
// Chamber: x -1.5..1.5, y 0.6..2.6 (roots), plants above lid at y 2.65
export const A_PLANT_X = [-1.0, 0, 1.0];
export const A_PLANT_Z = [-0.45, 0.45];
export const A_PLANTS = (() => {
  const out = [], rnd = rand(61);
  A_PLANT_X.forEach((x) => A_PLANT_Z.forEach((z) => out.push({ p: [x + (rnd() - 0.5) * 0.08, 2.74, z + (rnd() - 0.5) * 0.08], s: 1.0 + rnd() * 0.35, seed: out.length + 41 })));
  return out;
})();
export const A_ANCHORS = A_PLANTS.map((pl) => [pl.p[0], 2.6, pl.p[2]]);
export const A_ROOT_OPTS = { roots: 14, segs: 4, length: 1.55, spread: 0.55, thick: 0.014, branchP: 0.75, seed: 29 };
export const A_COL = ["#3d9f4b", "#74c765"];
// nozzle ring on the chamber floor manifold, spraying upward into the root zone
export const A_NOZZLES = [[-1.0, 0.75, -0.45], [0, 0.75, -0.45], [1.0, 0.75, -0.45], [-1.0, 0.75, 0.45], [0, 0.75, 0.45], [1.0, 0.75, 0.45]];
export const A_PRESSURE = [[3.0, 0.45, 0.4], [3.0, 0.45, 1.25], [-1.75, 0.45, 1.25], [-1.75, 0.55, -0.45], [-1.0, 0.55, -0.45], [-1.0, 0.7, -0.45]];
export const A_MIST_N = 720;

/** Droplet system: nozzles emit cone-shaped bursts that fade and recycle; output follows the intensity/interval/duration settings. */
export function MistSystem({ live, clock, visible }) {
  const st = useMemo(() => {
    const rnd = rand(71);
    return {
      age: Float32Array.from({ length: A_MIST_N }, () => 99), life: Float32Array.from({ length: A_MIST_N }, () => 1.6 + rnd() * 1.4),
      vel: Float32Array.from({ length: A_MIST_N * 3 }, () => 0), pos: new Float32Array(A_MIST_N * 3), col: new Float32Array(A_MIST_N * 3), rnd,
    };
  }, []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(A_MIST_N * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(A_MIST_N * 3), 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const { v } = live.current;
    const dt = clock.current.dt, t = clock.current.t;
    // 1 real second = 20 simulated seconds so intervals/durations are watchable
    const period = Math.max((v.mistInterval * 60) / 20, 1), onTime = Math.min(v.mistDuration / 20, period);
    const on = t % period < onTime;
    const active = Math.floor(A_MIST_N * (v.mistIntensity / 100));
    const p = geo.attributes.position.array, c = geo.attributes.color.array;
    for (let i = 0; i < A_MIST_N; i++) {
      if (st.age[i] >= st.life[i]) {
        if (on && i < active) { // respawn at a nozzle with a random upward cone velocity
          const n = A_NOZZLES[i % A_NOZZLES.length], a = st.rnd() * 6.283, sp = 0.35 + st.rnd() * 0.55, up = 0.9 + st.rnd() * 0.9;
          p[i * 3] = n[0]; p[i * 3 + 1] = n[1]; p[i * 3 + 2] = n[2];
          st.vel[i * 3] = Math.cos(a) * sp * 0.6; st.vel[i * 3 + 1] = up; st.vel[i * 3 + 2] = Math.sin(a) * sp * 0.6;
          st.age[i] = 0;
        } else { c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 0; continue; }
      }
      st.age[i] += dt;
      const k = st.age[i] / st.life[i];
      st.vel[i * 3 + 1] -= 1.1 * dt; // gentle gravity pulls droplets back down
      p[i * 3] = clamp(p[i * 3] + st.vel[i * 3] * dt, -1.42, 1.42);
      p[i * 3 + 1] = clamp(p[i * 3 + 1] + st.vel[i * 3 + 1] * dt, 0.62, 2.55);
      p[i * 3 + 2] = clamp(p[i * 3 + 2] + st.vel[i * 3 + 2] * dt, -0.82, 0.82);
      const f = Math.pow(1 - k, 1.5); // fade out gradually
      c[i * 3] = 0.45 * f; c[i * 3 + 1] = 0.9 * f; c[i * 3 + 2] = 1.0 * f;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    if (live.current.misting) live.current.misting.textContent = on ? "MISTING" : "ROOTS IN HUMID AIR";
  });
  return <points geometry={geo} frustumCulled={false} visible={visible}><pointsMaterial size={0.05} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation /></points>;
}

export function AeroponicsScene({ v, ui }) {
  const live = useLive(v, ui);
  const clock = useSimClock(live);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#16262c", transparent: true, opacity: 0.96, roughness: 0.6, side: THREE.DoubleSide }), []);
  const lidMat = useMemo(() => mk("#1d2e35"), []);
  useEffect(() => () => { wallMat.dispose(); lidMat.dispose(); }, [wallMat, lidMat]);
  useFrame(() => { const tgt = live.current.ui.cutaway ? 0.1 : 0.96; wallMat.opacity += (tgt - wallMat.opacity) * 0.15; });
  const status = paramStatus(PRACTICES.aeroponics.params[3], v.pH);
  const duty = clamp((v.mistDuration / (v.mistInterval * 60)) * 100, 0, 100);
  const misting = useRef();
  useLayoutEffect(() => { live.current.misting = misting.current; });
  return (
    <group>
      {/* support structure: frame legs + base platform */}
      <Box p={[0, 0.5, 0]} s={[3.6, 0.1, 2.0]} m={M.darkMetal} cast recv />
      {[[-1.7, -0.95], [1.7, -0.95], [-1.7, 0.95], [1.7, 0.95]].map((c, i) => <Box key={i} p={[c[0], 1.6, c[1]]} s={[0.08, 2.2, 0.08]} m={M.metal} cast />)}
      {/* chamber walls: the front wall disappears in cutaway, the others turn near-transparent */}
      <mesh position={[0, 1.6, -0.9]} scale={[3.3, 2.0, 0.04]} geometry={GEO.box} material={wallMat} />
      <mesh position={[-1.65, 1.6, 0]} scale={[0.04, 2.0, 1.8]} geometry={GEO.box} material={wallMat} />
      <mesh position={[1.65, 1.6, 0]} scale={[0.04, 2.0, 1.8]} geometry={GEO.box} material={wallMat} />
      {!ui.cutaway && <mesh position={[0, 1.6, 0.9]} scale={[3.3, 2.0, 0.04]} geometry={GEO.box} material={wallMat} />}
      {ui.cutaway && <Box p={[0, 1.6, 0.9]} s={[3.3, 2.0, 0.02]} m={M.glass} />}
      <mesh position={[0, 2.64, 0]} scale={[3.34, 0.07, 1.84]} geometry={GEO.box} material={lidMat} castShadow />
      {/* suspended plants and dense hanging roots */}
      <LeafyPlants plants={A_PLANTS} leaves={10} leafSize={0.34} colors={A_COL} clock={clock} sway={0.05} cast />
      <Instances items={A_ANCHORS.map((a) => ({ p: [a[0], 2.63, a[2]], s: [0.13, 0.07, 0.13] }))} geometry={GEO.cyl} material={M.rockwool} />
      {(ui.cutaway || ui.scientific) && <RootField anchors={A_ANCHORS} opts={A_ROOT_OPTS} color="#F4ECD6" />}
      {!ui.cutaway && !ui.scientific && <Label position={[0, 1.6, 0.95]} text="Roots hidden — enable Cutaway" show={ui.labels} color={C.cyan} />}
      {/* nozzles on the pressure manifold and the mist cloud */}
      {A_NOZZLES.map((n, i) => (
        <group key={i}><Cyl p={[n[0], 0.64, n[2]]} r={0.025} h={0.22} m={M.pvcDark} /><Ball p={[n[0], 0.76, n[2]]} r={0.04} m={mc(C.amber, { emissive: C.amber, emissiveIntensity: 0.6 })} /></group>
      ))}
      <PipeRun pts={A_PRESSURE} r={0.04} m={M.metal} />
      <Seg a={[-1.0, 0.55, -0.45]} b={[1.0, 0.55, -0.45]} r={0.03} m={M.metal} />
      <Seg a={[-1.0, 0.55, 0.45]} b={[1.0, 0.55, 0.45]} r={0.03} m={M.metal} />
      <Seg a={[-1.0, 0.55, -0.45]} b={[-1.0, 0.55, 0.45]} r={0.03} m={M.metal} />
      <Seg a={[0, 0.55, -0.45]} b={[0, 0.55, 0.45]} r={0.03} m={M.metal} />
      <Seg a={[1.0, 0.55, -0.45]} b={[1.0, 0.55, 0.45]} r={0.03} m={M.metal} />
      <MistSystem live={live} clock={clock} visible />
      <PathFlow paths={[[[3.0, 0.45, 0.4], [3.0, 0.45, 1.25], [-1.75, 0.45, 1.25], [-1.75, 0.55, -0.45], [0, 0.55, -0.45]]]} perPath={22} speed={() => 0.12 + live.current.v.mistIntensity / 500} color={C.amber} size={0.065} clock={clock} seed={19} />
      {/* reservoir, pump unit */}
      <Tank p={[3.0, 0, -0.2]} r={0.6} h={1.0} level={0.7} />
      <Box p={[3.0, 0.25, 0.9]} s={[0.6, 0.45, 0.5]} m={M.darkMetal} cast />
      <Cyl p={[3.0, 0.55, 0.9]} r={0.15} h={0.16} m={mc(C.cyan, { metalness: 0.4 })} />
      <PipeRun pts={[[3.0, 0.3, 0.3], [3.0, 0.3, 0.7]]} r={0.04} m={M.pvc} />
      <PipeRun pts={[[3.0, 0.65, 0.9], [3.0, 0.45, 0.9], [3.0, 0.45, 0.4]]} r={0.04} m={M.metal} />
      <Ripples position={[3.0, 0.72, -0.2]} radius={0.5} clock={clock} color={C.cyan} />
      <Readout position={[3.1, 1.85, -0.2]} title="Mist control" accent={C.cyan}
        rows={[["Intensity", `${Math.round(v.mistIntensity)} %`], ["Interval", `${v.mistInterval} min`], ["Duration", `${v.mistDuration} s`], ["Duty", `${duty.toFixed(1)} %`], ["pH", v.pH.toFixed(1), status.color]]} />
      <Html position={[0, 3.1, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}><div ref={misting} className="agr-mono rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-acc2" style={{ pointerEvents: "none" }}>MISTING</div></Html>
      {ui.scientific && (
        <>
          <Label position={[-1.75, 1.0, 1.4]} text="High-pressure line" color={C.amber} />
          <Label position={[0, 0.3, 0.85]} text="Nozzle manifold" color={C.amber} />
          <Label position={[0, 3.35, 0.2]} text="Crowns above lid (light zone)" color={C.emerald} />
          <Label position={[0, 2.2, 0.98]} text="Dark root zone — mist spreads, fades, drains" color={C.cyan} />
        </>
      )}
    </group>
  );
}

/* ---------------------------- ORGANIC FARMING ---------------------------- */
// layout: four raised beds (x -3.6..1.8, z -2.2 / 0.4), compost bin front-left, irrigation channel front, hedgerow at back
export const O_BEDS = [{ x: -2.5, z: -1.9, kind: "tomato" }, { x: 1.2, z: -1.9, kind: "legume" }, { x: -2.5, z: 0.5, kind: "leafy" }, { x: 1.2, z: 0.5, kind: "root" }];
export const O_BED_W = 3.0, O_BED_D = 1.7;
export const O_TOMATO = (() => { const out = []; for (let i = 0; i < 4; i++) out.push({ x: -3.6 + i * 0.7 + 0.35, z: -1.9, h: 0.9 + (i % 2) * 0.2 }); return out; })();
export const O_FRUIT = (() => { const rnd = rand(91), out = []; O_TOMATO.forEach((t) => { for (let k = 0; k < 4; k++) out.push({ p: [t.x + (rnd() - 0.5) * 0.4, 0.45 + rnd() * t.h * 0.7, t.z + (rnd() - 0.5) * 0.4], s: 0.075 + rnd() * 0.02, c: rnd() > 0.35 ? "#e3342f" : "#f0a030" }); }); return out; })();
export const O_LEAFY = (() => { const out = [], rnd = rand(92); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) out.push({ p: [-3.7 + i * 0.58, 0.32, 0.0 + j * 0.5 + 0.15 + (rnd() - 0.5) * 0.1], s: 0.7 + rnd() * 0.5, seed: out.length + 5 }); return out; })();
export const O_LEGUME = (() => { const out = [], rnd = rand(93); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) out.push({ p: [0.0 + i * 0.5 + 0.1, 0.32, -2.5 + j * 0.55 + 0.1 + (rnd() - 0.5) * 0.08], s: 0.55 + rnd() * 0.3, seed: out.length + 55 }); return out; })();
export const O_ROOTLEAF = (() => { const out = [], rnd = rand(94); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) out.push({ p: [0.0 + i * 0.5 + 0.1, 0.3, 0.0 + j * 0.5 + 0.15], s: 0.6 + rnd() * 0.3, seed: out.length + 85 }); return out; })();
export const O_FLOWERS = (() => { const out = []; for (let i = 0; i < 12; i++) out.push({ p: [-3.9 + i * 0.52, 0.22, -0.9 - (i % 2) * 0.12], s: 0.07, c: i % 3 === 0 ? "#fb923c" : "#fde047" }); return out; })();
export const O_FLOWER_STEMS = O_FLOWERS.map((f) => ({ p: [f.p[0], 0.11, f.p[2]], s: [0.012, 0.22, 0.012] }));
export const O_HEDGE = (() => { const out = [], rnd = rand(95); for (let i = 0; i < 12; i++) out.push({ p: [-5.2 + i * 0.95, 0.5 + rnd() * 0.15, -3.9 + rnd() * 0.15], s: [0.55 + rnd() * 0.15, 0.55 + rnd() * 0.2, 0.5], c: rnd() > 0.5 ? "#2f7d3a" : "#3c9145" }); return out; })();
export const O_WATER = [[-4.7, 0.28, 2.1], [4.6, 0.28, 2.1]];
export const O_PROFILE_ANCHORS = [[-1.8, 0, 0], [-0.6, 0, 0], [0.6, 0, 0], [1.8, 0, 0]];
export const O_PROFILE_ROOTS = { roots: 7, segs: 4, length: 1.5, spread: 0.5, thick: 0.02, branchP: 0.8, seed: 77 };
export const O_COL_LEAFY = ["#4aa84f", "#8ed56a"], O_COL_LEG = ["#2f8a45", "#58b865"], O_COL_ROOT = ["#2f7d3a", "#5aa84a"];

/** Conceptual soil organisms (earthworms/microbes) — illustration only, not to scale. */
export function SoilLife({ live, clock, active }) {
  const N = 90;
  const st = useMemo(() => { const r = rand(101); return { b: Float32Array.from({ length: N * 3 }, (_, i) => (i % 3 === 1 ? 0.25 - r() * 1.75 : (r() - 0.5) * 2)), ph: Float32Array.from({ length: N }, () => r() * 6.28) }; }, []);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); return g; }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const { v } = live.current, t = clock.current.t, p = geo.attributes.position.array;
    const bio = clamp(v.organicMatter / 8, 0.1, 1) * clamp(1 - Math.abs(v.soilMoisture - 28) / 22, 0.15, 1);
    for (let i = 0; i < N; i++) {
      const on = i / N < bio;
      p[i * 3] = on ? st.b[i * 3] * 3.0 + Math.sin(t * 0.8 + st.ph[i]) * 0.12 : 0;
      p[i * 3 + 1] = on ? st.b[i * 3 + 1] + Math.cos(t * 0.6 + st.ph[i]) * 0.05 : -100;
      p[i * 3 + 2] = on ? st.b[i * 3 + 2] * 0.1 + Math.sin(t * 0.5 + st.ph[i] * 2) * 0.03 : 0;
    }
    geo.attributes.position.needsUpdate = true;
  });
  if (!active) return null;
  return <points geometry={geo} frustumCulled={false}><pointsMaterial color={C.amber} size={0.09} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation /></points>;
}

export function OrganicFarmScene({ v, ui }) {
  const live = useLive(v, ui);
  const clock = useSimClock(live);
  const soilMat = useMemo(() => mk("#4a3220", { roughness: 1 }), []);
  const mulchMat = useMemo(() => mk("#c9a45c", { roughness: 1 }), []);
  const mulchRef = useRef([]);
  const waterMat = useMemo(() => mk(C.aqua, { transparent: true, opacity: 0.6, roughness: 0.1 }), []);
  useEffect(() => () => { soilMat.dispose(); mulchMat.dispose(); waterMat.dispose(); }, [soilMat, mulchMat, waterMat]);
  useFrame(() => {
    const { v: val } = live.current;
    soilMat.color.set(lerpHex("#6b4a2e", "#241508", (val.soilMoisture - 10) / 35)); // wetter soil darkens
    waterMat.opacity = 0.25 + (val.irrigationLevel / 100) * 0.5;
    mulchRef.current.forEach((m) => { if (m) { m.scale.y = Math.max(0.001, (val.mulchCoverage / 100) * 0.07); m.visible = val.mulchCoverage > 1; } });
  });
  const profile = ui.soilProfile;
  const irrSpeed = () => 0.03 + (live.current.v.irrigationLevel / 100) * 0.16;
  const compostPts = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ p: [-4.5 + (i % 3) * 0.28 - 0.28, 0.12 + Math.floor(i / 3) * 0.28, 2.8 + (i % 2) * 0.05], s: [0.9, 0.12, 0.9] })), []);
  return (
    <group>
      {/* mulched pathways between beds */}
      <Box p={[-0.65, 0.01, -0.7]} s={[0.9, 0.03, 5.2]} m={mulchMat} />
      <Box p={[-0.65, 0.01, -0.7]} s={[9, 0.03, 0.6]} m={mulchMat} />
      {/* raised beds: wood frame + soil + variable mulch layer */}
      {!profile && O_BEDS.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <Box p={[0, 0.15, 0]} s={[O_BED_W, 0.3, O_BED_D]} m={M.woodDark} cast recv />
          <Box p={[0, 0.27, 0]} s={[O_BED_W - 0.1, 0.07, O_BED_D - 0.1]} m={soilMat} recv />
          <mesh ref={(el) => { mulchRef.current[i] = el; }} position={[0, 0.31, 0]} scale={[O_BED_W - 0.2, 0.05, O_BED_D - 0.2]} geometry={GEO.box} material={mulchMat} />
        </group>
      ))}
      {!profile && (
        <>
          {/* tomato plants: stakes, stems, canopy blobs, fruit */}
          {O_TOMATO.map((t, i) => (
            <group key={i}>
              <Cyl p={[t.x, 0.3 + t.h / 2, t.z]} r={0.012} h={t.h} m={M.wood} />
              <Cyl p={[t.x, 0.3 + t.h / 2, t.z]} r={0.03} h={t.h * 0.95} m={M.stem} />
              <Ball p={[t.x, 0.3 + t.h * 0.75, t.z]} s={[0.28, 0.24, 0.28]} m={M.foliage} cast />
              <Ball p={[t.x + 0.1, 0.3 + t.h * 0.5, t.z - 0.08]} s={[0.2, 0.18, 0.2]} m={M.foliage} />
            </group>
          ))}
          <Instances items={O_FRUIT} geometry={GEO.sphere} material={mc("#ffffff", { roughness: 0.35 })} />
          <LeafyPlants plants={O_LEAFY} leaves={8} leafSize={0.2} colors={O_COL_LEAFY} clock={clock} sway={0.04} />
          <LeafyPlants plants={O_LEGUME} leaves={5} leafSize={0.16} colors={O_COL_LEG} clock={clock} sway={0.05} upright={0.25} />
          <LeafyPlants plants={O_ROOTLEAF} leaves={6} leafSize={0.18} colors={O_COL_ROOT} clock={clock} sway={0.05} upright={0.4} />
          {/* companion flowers between rows */}
          <Instances items={O_FLOWER_STEMS} geometry={GEO.cyl} material={M.stem} />
          <Instances items={O_FLOWERS} geometry={GEO.sphere} material={mc("#ffffff", { emissive: "#442200", emissiveIntensity: 0.2 })} />
        </>
      )}
      {/* soil profile view: horizons, organic matter, roots, conceptual organisms */}
      {profile && (
        <group position={[0, 1.55, 0]}>
          {/* floating soil monolith: horizons are stacked slabs, front faces toward the camera */}
          <Box p={[0, 0.1, 0]} s={[6.4, 0.5, 1.0]} m={mc(lerpHex("#4a3322", "#1a0f06", clamp(v.organicMatter / 8, 0, 1)))} cast />
          <Box p={[0, -0.45, 0]} s={[6.4, 0.6, 1.0]} m={mc(lerpHex("#7a5636", "#3a2514", clamp(v.soilMoisture / 45, 0, 1) * 0.6))} cast />
          <Box p={[0, -1.05, 0]} s={[6.4, 0.6, 1.0]} m={mc("#8c6a46")} cast />
          <Box p={[0, -1.6, 0]} s={[6.4, 0.5, 1.0]} m={mc("#a6865f")} cast />
          <Box p={[0, 0.4, 0]} s={[6.4, 0.08, 1.0]} m={mulchMat} />
          <Label position={[-3.0, 0.1, 0.6]} text="O horizon (litter / humus)" color={C.amber} />
          <Label position={[-3.0, -0.45, 0.6]} text="A horizon (topsoil)" color={C.sage} />
          <Label position={[-3.0, -1.05, 0.6]} text="B horizon (subsoil)" color={C.sage} />
          <Label position={[-3.0, -1.6, 0.6]} text="C horizon (parent material)" color={C.sage} />
          <group position={[0, 0.34, 0.52]}>
            <RootField anchors={O_PROFILE_ANCHORS} opts={O_PROFILE_ROOTS} color="#F4ECD6" />
          </group>
          <Label position={[0, 0.95, 0.6]} text="Conceptual illustration of soil organisms (not to scale)" color={C.amber} />
        </group>
      )}
      <group position={[0, 1.55, 0.58]}><SoilLife live={live} clock={clock} active={profile} /></group>
      {/* irrigation channel with moving water; intensity changes flow and opacity */}
      <Box p={[0, 0.12, 2.1]} s={[9.6, 0.24, 0.5]} m={M.concrete} cast recv />
      <Box p={[0, 0.2, 2.1]} s={[9.4, 0.08, 0.34]} m={waterMat} />
      <PathFlow paths={[[[-4.7, 0.28, 2.1], [4.6, 0.28, 2.1]]]} perPath={36} speed={irrSpeed} color="#9bdcff" size={0.07} clock={clock} seed={23} />
      {/* compost bin: wooden slats, layered organic matter */}
      <group position={[-4.6, 0, 3.05]}>
        {[0.15, 0.4, 0.65].map((y) => [[0, 0.55], [0, -0.55]].map((s, k) => <Box key={y + "f" + k} p={[0, y, s[1]]} s={[1.2, 0.2, 0.05]} m={M.wood} cast />))}
        {[0.15, 0.4, 0.65].map((y) => [-0.6, 0.6].map((x) => <Box key={y + "s" + x} p={[x, y, 0]} s={[0.05, 0.2, 1.1]} m={M.wood} cast />))}
        {[-0.6, 0.6].map((x) => [-0.55, 0.55].map((z) => <Box key={x + "p" + z} p={[x, 0.4, z]} s={[0.07, 0.85, 0.07]} m={M.woodDark} />))}
        <Box p={[0, 0.2, 0]} s={[1.08, 0.2, 1.0]} m={mc("#2e1d0f")} />
        <Box p={[0, 0.4, 0]} s={[1.08, 0.18, 1.0]} m={mc("#6e8a3a")} />
        <Box p={[0, 0.56, 0]} s={[1.0, 0.16, 0.9]} m={mc("#9c7a45")} />
        <Ball p={[0.1, 0.7, 0.1]} s={[0.4, 0.14, 0.35]} m={mc("#3f6b2f")} />
      </group>
      {/* green manure strip */}
      <LeafyPlants plants={Array.from({ length: 8 }, (_, i) => ({ p: [2.8 + (i % 2) * 0.5, 0.05, 2.9 + Math.floor(i / 2) * 0.35 - 0.3], s: 0.7, seed: 200 + i }))} leaves={6} leafSize={0.17} colors={["#6aa84f", "#9bd16b"]} clock={clock} sway={0.06} upright={0.35} />
      {/* hedgerow and trees */}
      <Instances items={O_HEDGE} geometry={GEO.sphere} material={mc("#ffffff", { roughness: 0.9 })} cast />
      {[[-5.4, -2.8], [5.4, -2.4]].map((tp, i) => (
        <group key={i} position={[tp[0], 0, tp[1]]}>
          <Cyl p={[0, 0.7, 0]} r={0.12} h={1.4} m={M.woodDark} cast />
          <Ball p={[0, 1.7, 0]} s={[0.8, 0.7, 0.8]} m={mc("#2f7d3a")} cast />
          <Ball p={[0.3, 1.5, 0.2]} s={[0.5, 0.45, 0.5]} m={mc("#3c9145")} />
        </group>
      ))}
      <Readout position={[4.6, 1.5, 0.2]} title="Soil status" accent={C.soil}
        rows={[["Moisture", `${Math.round(v.soilMoisture)} %`, paramStatus(PRACTICES.organic.params[0], v.soilMoisture).color], ["Org. matter", `${v.organicMatter.toFixed(1)} %`], ["Mulch", `${Math.round(v.mulchCoverage)} %`], ["Irrigation", `${Math.round(v.irrigationLevel)} %`]]} />
      {ui.scientific && (
        <>
          <Label position={[-1.2, 1.3, -1.9]} text="N-fixing legumes & diverse rotation" color={C.emerald} />
          <Label position={[-4.6, 1.3, 3.05]} text="Aerobic composting" color={C.amber} />
          <Label position={[0, 0.7, 2.1]} text="Irrigation channel →" color={C.aqua} />
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 8. SCENE 5: INTEGRATED FARMING SYSTEM (architectural-model style)   */
/* ------------------------------------------------------------------ */
export const basicWhite = new THREE.MeshBasicMaterial({ color: "#ffffff" });
export const FLOW_COLORS = { residue: C.emerald, manure: "#d4a373", slurry: "#bef264", compost: "#a3b18a", water: C.aqua };
export const I_FLOWS = [
  { id: "residue", label: "Crop residues → feed", color: FLOW_COLORS.residue, pts: [[-0.9, 0.35, -2.2], [0.5, 0.35, -2.4], [1.4, 0.35, -2.4]], dens: "recycling" },
  { id: "manure-gas", label: "Manure → digester", color: FLOW_COLORS.manure, pts: [[2.3, 0.35, -1.3], [1.6, 0.4, -0.9], [1.0, 0.55, -0.5]], dens: "recycling" },
  { id: "manure-compost", label: "Manure → compost", color: FLOW_COLORS.manure, pts: [[3.3, 0.3, -1.2], [1.9, 0.3, -0.4], [0.5, 0.3, 1.0], [-0.2, 0.3, 1.9]], dens: "recycling" },
  { id: "slurry", label: "Digester slurry → crops", color: FLOW_COLORS.slurry, pts: [[-0.6, 0.3, 0.1], [-1.0, 0.3, -0.6], [-1.3, 0.3, -1.2]], dens: "recycling" },
  { id: "compost", label: "Compost → crops", color: FLOW_COLORS.compost, pts: [[-1.1, 0.3, 2.2], [-1.3, 0.3, 1.2], [-1.6, 0.3, 0.4]], dens: "recycling" },
  { id: "water", label: "Pond water/nutrients → crops", color: FLOW_COLORS.water, pts: [[1.8, 0.3, 2.0], [0.9, 0.3, 1.8], [-0.3, 0.3, 0.9], [-1.0, 0.3, 0.7]], dens: "pond" },
];
/** Cone arrowheads placed along a path, rendered as one instanced mesh. */
export function arrowItems(pts, color) {
  const s = samplePath(pts, 40);
  const items = [], up = new THREE.Vector3(0, 1, 0);
  [10, 22, 34].forEach((k) => {
    const a = new THREE.Vector3(s.data[(k - 1) * 3], s.data[(k - 1) * 3 + 1], s.data[(k - 1) * 3 + 2]);
    const b = new THREE.Vector3(s.data[(k + 1) * 3], s.data[(k + 1) * 3 + 1], s.data[(k + 1) * 3 + 2]);
    const dir = b.clone().sub(a).normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    items.push({ p: [s.data[k * 3], s.data[k * 3 + 1] + 0.03, s.data[k * 3 + 2]], r: [e.x, e.y, e.z], s: [0.08, 0.22, 0.08], c: color });
  });
  return items;
}
export const I_ARROWS = I_FLOWS.flatMap((f) => arrowItems(f.pts, f.color));
export const I_PATHS = I_FLOWS.map((f) => f.pts);
export const I_FIELD = { x0: -5.6, x1: -0.8, z0: -3.7, z1: 0.5 };
export const I_POSTS = (() => {
  const out = [], { x0, x1, z0, z1 } = I_FIELD;
  for (let x = x0; x <= x1 + 0.01; x += 0.8) { out.push({ p: [x, 0.18, z0], s: [0.05, 0.36, 0.05] }); out.push({ p: [x, 0.18, z1], s: [0.05, 0.36, 0.05] }); }
  for (let z = z0 + 0.84; z < z1; z += 0.84) { out.push({ p: [x0, 0.18, z], s: [0.05, 0.36, 0.05] }); out.push({ p: [x1, 0.18, z], s: [0.05, 0.36, 0.05] }); }
  return out;
})();
export const I_BIOGAS_PIPE = [[0.2, 1.5, -0.2], [0.2, 1.75, -0.2], [1.9, 1.75, -0.2], [1.9, 1.75, 0.9], [1.9, 0.75, 0.9]];
export const I_COW_COLORS = ["#8b5a2b", "#e8e4d8", "#2b2b2b", "#b8763a"];
export const I_ANIMAL_SLOTS = Array.from({ length: 10 }, (_, i) => ({ p: [2.0 + (i % 5) * 0.62 - 0.1, 0.06, -3.15 + Math.floor(i / 5) * 0.95], rot: i % 2 ? 0.2 : -0.25 }));
export const I_COL = ["#d9b441", "#8fbf4a"];

export function Animal({ slot, color, clock, phase }) {
  const g = useRef();
  const bodyMat = useMemo(() => mc(color), [color]);
  useFrame(() => { if (g.current) { g.current.position.y = slot.p[1] + Math.sin(clock.current.t * 1.3 + phase) * 0.012; g.current.rotation.z = Math.sin(clock.current.t * 0.6 + phase) * 0.015; } });
  return (
    <group ref={g} position={slot.p} rotation={[0, slot.rot, 0]} scale={0.62}>
      <Box p={[0, 0.5, 0]} s={[0.85, 0.36, 0.38]} m={bodyMat} cast />
      <group position={[0.52, 0.66, 0]}>
        <Box p={[0, 0, 0]} s={[0.3, 0.26, 0.26]} m={bodyMat} cast />
        <Box p={[0.17, -0.06, 0]} s={[0.14, 0.14, 0.2]} m={mc("#d9a7a0")} />
        <Box p={[-0.02, 0.17, 0.14]} s={[0.05, 0.12, 0.05]} m={M.white} />
        <Box p={[-0.02, 0.17, -0.14]} s={[0.05, 0.12, 0.05]} m={M.white} />
      </group>
      {[[0.3, 0.12], [0.3, -0.12], [-0.3, 0.12], [-0.3, -0.12]].map((l, i) => <Cyl key={i} p={[l[0], 0.16, l[1]]} r={0.035} h={0.32} m={bodyMat} />)}
      <Box p={[-0.47, 0.5, 0]} s={[0.1, 0.05, 0.05]} m={bodyMat} r={[0, 0, 0.6]} />
    </group>
  );
}
export function FishSchool({ live, clock, center }) {
  const N = 12, body = useRef(), tail = useRef();
  const d = useMemo(() => new THREE.Object3D(), []);
  const st = useMemo(() => { const r = rand(131); return Array.from({ length: N }, () => ({ rad: 0.5 + r() * 0.9, sp: (0.25 + r() * 0.25) * (r() > 0.5 ? 1 : -1), ph: r() * 6.28, dy: r() * 0.04 })); }, []);
  useLayoutEffect(() => { [body.current, tail.current].forEach((m) => { if (m) { for (let i = 0; i < N; i++) m.setColorAt(i, tmpColor.set(i % 3 === 0 ? "#f59e0b" : i % 3 === 1 ? "#e5e7eb" : "#fb923c")); if (m.instanceColor) m.instanceColor.needsUpdate = true; } }); }, []);
  useFrame(() => {
    const { v } = live.current, t = clock.current.t;
    const top = 0.06 + (v.pondLevel / 100) * 0.15;
    const y = Math.max(0.03, top - 0.045);
    st.forEach((f, i) => {
      const a = t * f.sp + f.ph, dir = Math.sign(f.sp);
      const x = center[0] + Math.cos(a) * f.rad, z = center[2] + Math.sin(a) * f.rad;
      const th = Math.atan2(-Math.cos(a) * dir, -Math.sin(a) * dir);
      d.position.set(x, y + f.dy, z); d.rotation.set(0, th, 0); d.scale.set(0.13, 0.05, 0.045); d.updateMatrix(); body.current.setMatrixAt(i, d.matrix);
      const tx = x + Math.sin(a) * dir * 0.14, tz = z - Math.cos(a) * dir * 0.14;
      d.position.set(tx, y + f.dy, tz); d.rotation.set(0, th, Math.PI / 2); d.scale.set(0.05, 0.09, 0.012); d.updateMatrix(); tail.current.setMatrixAt(i, d.matrix);
    });
    body.current.instanceMatrix.needsUpdate = true; tail.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={body} args={[GEO.sphere, mc("#ffffff", { roughness: 0.4 }), N]} frustumCulled={false} />
      <instancedMesh ref={tail} args={[GEO.cone, mc("#ffffff", { roughness: 0.5 }), N]} frustumCulled={false} />
    </group>
  );
}

export function IntegratedFarmScene({ v, ui }) {
  const live = useLive(v, ui);
  const clock = useSimClock(live);
  const flameRef = useRef();
  const domeRef = useRef();
  const gasIdx = v.livestock * (v.recycling / 100);
  const rows = Math.round(clamp(2 + (v.cropArea / 70) * 7, 2, 9));
  const cropPlants = useMemo(() => {
    const out = [], r = rand(141), { x0, x1, z0 } = I_FIELD;
    for (let rI = 0; rI < rows; rI++) for (let i = 0; i < 9; i++) out.push({ p: [x0 + 0.45 + i * ((x1 - x0 - 0.9) / 8), 0.06, z0 + 0.4 + rI * 0.42], s: 0.7 + r() * 0.35, seed: out.length + 3 });
    return out;
  }, [rows]);
  const waterTop = 0.06 + (v.pondLevel / 100) * 0.15;
  const pileH = 0.1 + (v.recycling / 100) * 0.45;
  const domeH = 0.42 + (gasIdx / 10) * 0.55;
  useFrame(() => {
    const t = clock.current.t;
    if (flameRef.current) { const s = (0.4 + Math.min(1, gasIdx / 6) * 0.9) * (1 + Math.sin(t * 14) * 0.12); flameRef.current.scale.set(0.07 * s, 0.17 * s, 0.07 * s); flameRef.current.visible = gasIdx > 0.2; }
    if (domeRef.current) domeRef.current.scale.y += (live.current.domeH - domeRef.current.scale.y) * 0.1;
  });
  live.current.domeH = domeH;
  const dens = (f) => () => (f.dens === "pond" ? live.current.v.pondLevel / 100 : live.current.v.recycling / 100);
  const sp = () => 0.05 + (live.current.v.recycling / 100) * 0.16;
  return (
    <group>
      {/* model board and landscape */}
      <Patch p={[0, 0.012, 0]} s={[12, 10]} kind="grass" color="#e8f5d8" tile={2.2} />
      {/* 1. CROP PRODUCTION: field, rows (count follows allocation), fence, irrigation */}
      <Box p={[(I_FIELD.x0 + I_FIELD.x1) / 2, 0.035, (I_FIELD.z0 + I_FIELD.z1) / 2]} s={[I_FIELD.x1 - I_FIELD.x0, 0.04, I_FIELD.z1 - I_FIELD.z0]} m={mc("#5a3d27", { roughness: 1 })} recv />
      {Array.from({ length: rows }, (_, i) => <Box key={i} p={[(I_FIELD.x0 + I_FIELD.x1) / 2, 0.065, I_FIELD.z0 + 0.4 + i * 0.42]} s={[I_FIELD.x1 - I_FIELD.x0 - 0.3, 0.03, 0.18]} m={mc("#3d2918", { roughness: 1 })} />)}
      <LeafyPlants plants={cropPlants} leaves={5} leafSize={0.17} colors={I_COL} clock={clock} sway={0.06} upright={0.3} />
      <Instances items={I_POSTS} material={M.woodDark} />
      <Box p={[(I_FIELD.x0 + I_FIELD.x1) / 2, 0.07, 0.72]} s={[I_FIELD.x1 - I_FIELD.x0, 0.1, 0.22]} m={M.concrete} recv />
      <Box p={[(I_FIELD.x0 + I_FIELD.x1) / 2, 0.13, 0.72]} s={[I_FIELD.x1 - I_FIELD.x0 - 0.1, 0.03, 0.14]} m={M.water} />
      <PathFlow paths={[[[I_FIELD.x1, 0.16, 0.72], [I_FIELD.x0, 0.16, 0.72]]]} perPath={18} speed={() => 0.04 + live.current.v.pondLevel / 1500} color="#9bdcff" size={0.06} clock={clock} seed={5} />
      {/* 2. LIVESTOCK UNIT: shed + animals (count follows scale) + manure heap */}
      <group position={[0, 0, 0]}>
        <Box p={[3.3, 0.03, -2.6]} s={[4.2, 0.06, 2.6]} m={M.concrete} recv />
        {[[1.3, -3.8], [5.3, -3.8], [1.3, -1.4], [5.3, -1.4]].map((c, i) => <Cyl key={i} p={[c[0], 0.85, c[1]]} r={0.06} h={1.7} m={M.wood} cast />)}
        <Box p={[3.3, 1.0, -3.85]} s={[4.2, 1.8, 0.06]} m={mc("#6f4e32")} cast />
        <Box p={[3.3, 1.86, -3.2]} s={[4.7, 0.06, 1.8]} r={[0.4, 0, 0]} m={mc("#9a3b2e")} cast />
        <Box p={[3.3, 1.86, -2.0]} s={[4.7, 0.06, 1.8]} r={[-0.4, 0, 0]} m={mc("#9a3b2e")} cast />
        {I_ANIMAL_SLOTS.slice(0, Math.round(v.livestock)).map((s, i) => (
          <Animal key={i} slot={{ p: [s.p[0] + 0.7, s.p[1], s.p[2]], rot: s.rot }} color={I_COW_COLORS[i % 4]} clock={clock} phase={i * 1.3} />
        ))}
        <Ball p={[2.3, 0.13, -1.0]} s={[0.35 + v.livestock * 0.04, 0.12 + v.livestock * 0.012, 0.3]} m={mc("#3b2a1a")} />
      </group>
      {/* 3. FISH POND: embankment, water level, fish, circulation */}
      <group position={[3.4, 0, 2.3]}>
        <Cyl p={[0, 0.0, 0]} r={1.62} h={0.03} m={mc("#0c2a35")} recv />
        <Cyl p={[0, waterTop / 2, 0]} r={1.6} h={waterTop} m={M.water} />
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><torusGeometry args={[1.75, 0.15, 8, 44]} /><meshStandardMaterial color="#6b5a3a" roughness={1} /></mesh>
      </group>
      <FishSchool live={live} clock={clock} center={[3.4, 0, 2.3]} />
      <Ripples position={[3.4, waterTop + 0.01, 2.3]} radius={1.4} clock={clock} count={3} speed={0.18} />
      <PathFlow paths={[Array.from({ length: 25 }, (_, i) => [3.4 + Math.cos((i / 24) * 6.283) * 1.25, waterTop + 0.01, 2.3 + Math.sin((i / 24) * 6.283) * 1.25])]} perPath={16} speed={() => 0.02 + live.current.v.pondLevel / 2500} color={C.cyan} size={0.055} clock={clock} seed={8} />
      {/* 4. COMPOSTING UNIT: two-bay wooden pit, pile height follows recycling */}
      <group position={[-0.6, 0, 2.4]}>
        <Box p={[0, 0.16, 0.55]} s={[1.9, 0.32, 0.05]} m={M.wood} cast />
        <Box p={[0, 0.16, -0.55]} s={[1.9, 0.32, 0.05]} m={M.wood} cast />
        {[-0.95, 0, 0.95].map((x) => <Box key={x} p={[x, 0.16, 0]} s={[0.05, 0.32, 1.1]} m={M.wood} cast />)}
        <Box p={[-0.47, 0.04 + pileH / 2, 0]} s={[0.84, pileH, 1.0]} m={mc("#2e1d0f")} />
        <Box p={[-0.47, 0.04 + pileH + 0.03, 0]} s={[0.8, 0.06, 0.95]} m={mc("#6e8a3a")} />
        <Box p={[0.47, 0.04 + pileH * 0.55, 0]} s={[0.84, pileH * 1.1, 1.0]} m={mc("#4a3320")} />
      </group>
      {/* 5. BIOGAS DIGESTER: base, gas dome, inlet, outlet, gas line to a stove */}
      <group position={[0.2, 0, -0.2]}>
        <Cyl p={[0, 0.4, 0]} r={0.85} h={0.8} m={M.concrete} cast recv />
        <mesh ref={domeRef} position={[0, 0.8, 0]} scale={[0.85, domeH, 0.85]} castShadow>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#7da38b" roughness={0.5} metalness={0.15} />
        </mesh>
        <Cyl p={[0, 0.82, 0]} r={0.87} h={0.05} m={M.darkMetal} />
      </group>
      <Box p={[1.4, 0.2, -0.6]} s={[0.55, 0.4, 0.45]} m={M.concrete} cast />
      <Seg a={[1.15, 0.4, -0.5]} b={[0.65, 0.4, -0.3]} r={0.06} m={M.pvcDark} />
      <Box p={[-1.35, 0.17, 0.1]} s={[0.6, 0.34, 0.5]} m={M.concrete} cast />
      <Seg a={[-0.6, 0.3, 0.0]} b={[-1.05, 0.3, 0.08]} r={0.06} m={M.pvcDark} />
      <PipeRun pts={I_BIOGAS_PIPE} r={0.03} m={M.metal} />
      <PathFlow paths={[I_BIOGAS_PIPE]} perPath={14} speed={() => 0.03 + (gasIdx / 10) * 0.2} density={() => clamp(gasIdx / 4, 0.15, 1)} color={C.amber} size={0.06} clock={clock} seed={31} />
      <Box p={[1.9, 0.3, 0.9]} s={[0.5, 0.6, 0.4]} m={M.darkMetal} cast />
      <mesh ref={flameRef} position={[1.9, 0.72, 0.9]} geometry={GEO.cone} scale={[0.07, 0.17, 0.07]}><meshBasicMaterial color={C.amber} /></mesh>
      {/* RESOURCE FLOWS: ground trace, arrowheads, moving particles (density follows recycling) */}
      {I_FLOWS.map((f) => <Line key={f.id} points={f.pts} color={f.color} lineWidth={1.5} transparent opacity={0.35} />)}
      <Instances items={I_ARROWS} geometry={GEO.cone} material={basicWhite} />
      {I_FLOWS.map((f, i) => <PathFlow key={f.id} paths={[f.pts]} perPath={20} speed={sp} density={dens(f)} color={f.color} size={0.085} clock={clock} seed={50 + i} />)}
      <Readout position={[-5.1, 1.9, 2.6]} title="Farm model" accent={C.amber}
        rows={[["Crop area", `${Math.round(v.cropArea)} %`], ["Livestock", `${Math.round(v.livestock)} units`], ["Pond level", `${Math.round(v.pondLevel)} %`], ["Recycling", `${Math.round(v.recycling)} %`]]} />
      {ui.scientific && I_FLOWS.map((f) => {
        const m = f.pts[Math.floor(f.pts.length / 2)];
        return <Label key={f.id} position={[m[0], 0.75, m[2]]} text={f.label} color={f.color} />;
      })}
    </group>
  );
}
