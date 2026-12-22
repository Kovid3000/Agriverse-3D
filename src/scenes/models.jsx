import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Ball, Box, Cyl, Instances, LeafyPlants, M, PathFlow, PipeRun, Seg, Tank, GEO, mc, useLive, useSimClock } from "../three/kit.jsx";
import { Cow, Emitter, Fence, FarmHouse, FishSchool, GableRoof, Hen, Patch, Rain, Tree, WaterSurface, gridPoints } from "../three/extras.jsx";

/* ---------- shared building blocks ---------- */
const useClock = (v, ui) => useSimClock(useLive(v, ui));
const SEE = { transparent: true, opacity: 0.22, depthWrite: false };

function Plants({ x0, x1, z0, z1, nx, nz, y = 0, s = 0.5, colors, clock, leaves = 6 }) {
  const plants = useMemo(() => gridPoints(x0, x1, z0, z1, nx, nz, 0.06, 3, y).map((p, i) => ({ p, s, seed: i + 2 })), [x0, x1, z0, z1, nx, nz, y, s]);
  return <LeafyPlants plants={plants} leaves={leaves} colors={colors} clock={clock} />;
}
/** Many copies of one shape. `items` is rebuilt only when `deps` change. */
function Many({ make, deps, geometry = GEO.sphere, color }) {
  const items = useMemo(make, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return items.length ? <Instances items={items} geometry={geometry} material={mc(color)} cast /> : null;
}
const scatter = (n, cx, cy, cz, rx, ry, rz, s) => Array.from({ length: n }, (_, i) => {
  const a = i * 2.399963, t = Math.sqrt((i + 0.5) / n);
  return { p: [cx + Math.cos(a) * t * rx, cy + ((i * 0.618) % 1) * ry, cz + Math.sin(a) * t * rz], s, r: [a, a * 0.7, 0] };
});
const Bed = ({ p, w = 1.2, d = 4, soil = "#4a3220" }) => (
  <group position={p}>
    <Box p={[0, 0.14, 0]} s={[w, 0.28, d]} m={M.woodDark} cast recv />
    <Box p={[0, 0.29, 0]} s={[w - 0.1, 0.05, d - 0.1]} m={mc(soil, { roughness: 1 })} recv />
  </group>
);
/** Moves its children in a slow loop (drone, bees, drill). */
function Orbit({ clock, rx = 2, rz = 2, y = 2, speed = 0.4, phase = 0, bob = 0.1, children }) {
  const ref = useRef();
  useFrame(() => {
    const a = clock.current.t * speed + phase;
    ref.current.position.set(Math.cos(a) * rx, y + Math.sin(a * 3) * bob, Math.sin(a) * rz);
    ref.current.rotation.y = -a;
  });
  return <group ref={ref}>{children}</group>;
}

/* ---------- crop production ---------- */
function Traditional({ v, ui }) {
  const clock = useClock(v, ui);
  const rows = [-3, -1.8, -0.6, 0.6, 1.8];
  return (
    <group>
      <Patch p={[-0.6, 0.02, 0]} s={[7, 7]} kind="soil" />
      {rows.map((x) => <group key={x}>
        <Box p={[x, 0.09, 0]} s={[0.55, 0.14, 6]} m={M.soil} recv />
        <Plants x0={x} x1={x} z0={-2.8} z1={2.8} nx={1} nz={15} y={0.16} s={0.35 + Math.min(v.irrigation, v.nitrogen) / 300} colors={v.nitrogen < 55 ? ["#b9b04a", "#d8c25a"] : ["#5d9a35", "#c9a227"]} clock={clock} />
        <WaterSurface p={[x + 0.6, 0.04, 0]} size={[0.4, 6]} opacity={v.irrigation / 130} clock={clock} flow={[0, 0.05]} />
      </group>)}
      <Many color="#3f7d32" deps={[v.weeding]} make={() => scatter(Math.round((100 - v.weeding) * 1.2), -0.6, 0.08, 0, 3.2, 0.04, 3.2, 0.07)} />
      <FarmHouse p={[4.4, 0, -3]} rot={-0.4} />
      <Tree p={[-5.5, 0, -3]} h={3.4} />
    </group>
  );
}

function Frame({ vent = 0, open = true }) {
  const posts = [-4, -2, 0, 2, 4];
  return (
    <group>
      {posts.map((x) => [-3, 3].map((z) => <Seg key={x + "_" + z} a={[x, 0, z]} b={[x, 2.4, z]} m={M.pvc} r={0.05} />))}
      {posts.map((x) => <PipeRun key={x} pts={[[x, 2.4, -3], [x, 3.5, 0], [x, 2.4, 3]]} r={0.045} />)}
      {[[2.4, -3], [3.5, 0], [2.4, 3]].map(([y, z]) => <Seg key={z} a={[-4, y, z]} b={[4, y, z]} r={0.045} />)}
      {open && <>
        <Box p={[0, 1.2, -3]} s={[8, 2.4, 0.02]} m={M.glass} />
        <Box p={[0, 2.95, -1.5]} r={[-0.35, 0, 0]} s={[8, 0.02, 3.2]} m={M.glass} />
        <Box p={[0, 2.95 + vent * 0.6, 1.5]} r={[0.35 - vent * 0.6, 0, 0]} s={[8, 0.02, 3.2]} m={M.glass} />
      </>}
    </group>
  );
}
const Fan = ({ p, clock, on }) => {
  const ref = useRef();
  useFrame(() => { if (on) ref.current.rotation.x += clock.current.dt * 9; });
  return (
    <group position={p}>
      <Box s={[0.15, 1, 1]} m={M.darkMetal} />
      <group ref={ref} position={[-0.12, 0, 0]}>{[0, 1, 2].map((i) => <group key={i} rotation={[(i * Math.PI) / 3, 0, 0]}><Box s={[0.04, 0.82, 0.14]} m={M.white} /></group>)}</group>
    </group>
  );
};
function Greenhouse({ v, ui }) {
  const clock = useClock(v, ui);
  return (
    <group>
      <Frame vent={v.vent / 100} />
      {[-2.6, 0, 2.6].map((x) => <group key={x}>
        <Bed p={[x, 0, 0]} d={5} />
        <Plants x0={x - 0.3} x1={x + 0.3} z0={-2.2} z1={2.2} nx={2} nz={9} y={0.34} s={0.6} colors={v.temperature > 32 ? ["#9a9a35", "#b5a843"] : ["#2f8f42", "#63bd5a"]} clock={clock} />
        <Many color="#d9362b" deps={[x]} make={() => scatter(30, x, 0.45, 0, 0.4, 0.3, 2.2, 0.06)} />
        <Seg a={[x, 0.36, -2.4]} b={[x, 0.36, 2.4]} m={M.blackPlastic} r={0.025} />
      </group>)}
      <Fan p={[-4, 1.5, -1.2]} clock={clock} on />
      <Fan p={[-4, 1.5, 1.2]} clock={clock} on />
      <Emitter count={120} origins={[[-2, 2.3, 0], [0, 2.3, 0], [2, 2.3, 0]]} spread={[1, 2]} vel={[0, -0.4, 0]} life={[1, 2]} opacity={v.humidity / 160} clock={clock} />
    </group>
  );
}

function Drone({ clock }) {
  const rot = useRef([]);
  useFrame(() => rot.current.forEach((r) => { if (r) r.rotation.y += clock.current.dt * 30; }));
  return (
    <group>
      <Box s={[0.5, 0.14, 0.34]} m={mc("#e8552d")} cast />
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z], i) => <group key={i}>
        <Seg a={[0, 0, 0]} b={[x * 0.45, 0.05, z * 0.45]} m={M.darkMetal} r={0.025} />
        <group ref={(el) => { rot.current[i] = el; }} position={[x * 0.45, 0.12, z * 0.45]}><Box s={[0.46, 0.012, 0.05]} m={M.pvcDark} /></group>
      </group>)}
      <Ball p={[0, -0.12, 0]} r={0.09} m={M.blackPlastic} />
    </group>
  );
}
function Precision({ v, ui }) {
  const clock = useClock(v, ui);
  const zones = [[-2, -2, 0], [1, -2, 1], [-2, 1.5, 0], [1, 1.5, 0]];
  const nS = Math.round(2 + v.sensors / 8);
  return (
    <group>
      {zones.map(([x, z, weak], i) => <group key={i}>
        <Patch p={[x, 0.02 + i * 0.001, z]} s={[2.8, 3.2]} kind="soil" color={weak ? "#d9a36a" : "#ffffff"} />
        <Plants x0={x - 1.1} x1={x + 1.1} z0={z - 1.3} z1={z + 1.3} nx={6} nz={7} y={0.04} s={weak ? 0.32 : 0.5} colors={weak ? ["#b59a2e", "#d9b23a"] : ["#2f8f42", "#57b352"]} clock={clock} />
      </group>)}
      {gridPoints(-3, 2.2, -3, 2.6, 6, 4).slice(0, nS).map(([x, , z]) => <group key={x + "_" + z} position={[x, 0, z]}>
        <Cyl p={[0, 0.3, 0]} r={0.025} h={0.6} m={M.pvc} />
        <Ball p={[0, 0.64, 0]} r={0.08} m={mc("#2563c9", { emissive: "#2563c9", emissiveIntensity: 0.8 })} />
      </group>)}
      {v.flights > 0 && <Orbit clock={clock} rx={2.6} rz={2.4} y={3} speed={0.15 + v.flights / 20}><Drone clock={clock} /><Cyl p={[0, -1.5, 0]} r={0.5} h={2.8} m={mc("#7ec8ff", { ...SEE, opacity: 0.1 })} /></Orbit>}
      <group position={[4.2, 0, -3]}>
        <Seg a={[0, 0, 0]} b={[0, 2, 0]} m={M.metal} r={0.06} />
        <Box p={[0, 1.6, 0]} s={[0.6, 0.45, 0.2]} m={M.white} cast />
        <Box p={[0, 2.15, 0]} r={[-0.5, 0, 0]} s={[0.8, 0.04, 0.5]} m={mc("#1f3a63", { metalness: 0.5 })} />
      </group>
    </group>
  );
}

function ZeroTill({ v, ui }) {
  const clock = useClock(v, ui);
  const drill = useRef();
  useFrame(() => { drill.current.position.x = ((clock.current.t * 0.4) % 7) - 3.5; });
  return (
    <group>
      <Patch p={[0, 0.02, 0]} s={[8.5, 7]} kind="soil" />
      <Many color="#d9b866" geometry={GEO.box} deps={[v.residue]} make={() => scatter(Math.round(v.residue * 7), 0, 0.04, 0, 4.2, 0.06, 3.5, [0.42, 0.018, 0.035])} />
      {[-2.4, -1.2, 0].map((z) => <Plants key={z} x0={-3.6} x1={3.6} z0={z} z1={z} nx={20} nz={1} y={0.05} s={0.24} clock={clock} />)}
      <group ref={drill} position={[0, 0, 1.6]}>
        <Box p={[0, 0.75, 0]} s={[0.8, 0.3, 1.8]} m={mc("#c2412d")} cast />
        <Box p={[0, 1.05, 0]} s={[0.6, 0.3, 1.6]} m={mc("#e8a13a")} cast />
        {[-0.7, -0.23, 0.23, 0.7].map((z) => <group key={z}>
          <Cyl p={[0.2, 0.3, z]} r={0.28} h={0.06} rot={[Math.PI / 2, 0, 0]} m={M.darkMetal} cast />
          <Seg a={[-0.2, 0.7, z]} b={[-0.4, 0.05, z]} m={M.metal} r={0.035} />
        </group>)}
        <Seg a={[0.4, 0.75, 0]} b={[1.4, 0.5, 0]} m={M.darkMetal} r={0.06} />
      </group>
      <Tree p={[-6, 0, -3]} h={3} />
    </group>
  );
}

/* ---------- technology and water ---------- */
function Aquaponics({ v, ui }) {
  const clock = useClock(v, ui);
  const loop = [[[-2, 0.9, 0], [-0.6, 1.2, 0], [0.8, 0.95, 0], [4, 0.85, 0], [4, 0.2, 1.4], [-3, 0.2, 1.4], [-3, 0.6, 0.6]]];
  return (
    <group>
      <Tank p={[-3, 0, 0]} r={1.1} h={1.2} level={0.85} />
      <FishSchool center={[-3, 0, 0]} radius={[0.25, 0.85]} y={0.55} count={10} size={0.8} speed={v.oxygen < 4 ? 0.3 : 1} clock={clock} />
      <Tank p={[-0.6, 0, 0]} r={0.55} h={1.4} level={0.9} shell={mc("#5f7d8c", { transparent: true, opacity: 0.55 })} />
      {[-0.9, 0.9].map((z) => <group key={z}>
        <Box p={[2.5, 0.65, z]} s={[3.2, 0.3, 1.1]} m={M.blackPlastic} cast />
        <WaterSurface p={[2.5, 0.82, z]} size={[3, 0.95]} clock={clock} />
        <Box p={[2.5, 0.86, z]} s={[3.1, 0.06, 1]} m={M.white} />
        <Plants x0={1.2} x1={3.8} z0={z - 0.25} z1={z + 0.25} nx={6} nz={2} y={0.9} s={0.35 + Math.min(v.feed, 180) / 600} clock={clock} />
        {[1.2, 3.8].map((x) => <Seg key={x} a={[x, 0, z]} b={[x, 0.55, z]} m={M.metal} />)}
      </group>)}
      <PipeRun pts={loop[0]} r={0.07} />
      <PathFlow paths={loop} perPath={70} speed={() => 0.07} size={0.09} clock={clock} />
    </group>
  );
}

function AutoGreenhouse({ v, ui }) {
  const clock = useClock(v, ui);
  const lamp = v.light < 40;
  return (
    <group>
      <Frame vent={v.temperature > 28 ? 1 : 0} />
      {[-1.6, 1.4].map((x) => <group key={x}>
        <Bed p={[x, 0, 0]} w={1.6} d={4.6} soil={v.soil < 35 ? "#8a6440" : "#33210f"} />
        <Plants x0={x - 0.45} x1={x + 0.45} z0={-2} z1={2} nx={3} nz={8} y={0.34} s={0.55} clock={clock} />
        <Box p={[x, 2.3, 0]} s={[0.3, 0.08, 4.4]} m={lamp ? mc("#e6b3ff", { emissive: "#b04dff", emissiveIntensity: 1.6 }) : M.white} />
        <Seg a={[x, 1.2, -2.2]} b={[x, 1.2, 2.2]} m={M.pvc} r={0.035} />
        {v.soil < 35 && <Emitter count={110} origins={[[x, 1.15, -1.4], [x, 1.15, 0], [x, 1.15, 1.4]]} vel={[0, -0.8, 0]} gravity={2} life={[0.4, 0.7]} floorY={0.32} clock={clock} />}
      </group>)}
      <Fan p={[4, 1.6, -1]} clock={clock} on={v.temperature > 28} />
      <Fan p={[4, 1.6, 1]} clock={clock} on={v.temperature > 28} />
      <Box p={[-3.6, 1.4, -1.6]} s={[0.3, 0.9, 0.7]} m={M.darkMetal} cast />
      {[v.temperature > 28, v.soil < 35, lamp].map((on, i) => <Ball key={i} p={[-3.43, 1.65 - i * 0.25, -1.6]} r={0.07} m={mc(on ? "#3ee27a" : "#4a5358", { emissive: on ? "#3ee27a" : "#000000" })} />)}
    </group>
  );
}

function Drip({ v, ui }) {
  const clock = useClock(v, ui);
  const rows = [-1.8, 0, 1.8];
  const xs = [-2, -0.6, 0.8, 2.2, 3.6];
  const wet = 0.25 + Math.min(1, (v.flow * v.hours) / 12) * 0.5;
  return (
    <group>
      <Patch p={[0.6, 0.02, 0]} s={[7.5, 5.5]} kind="soil" color="#e3c9a4" />
      <Tank p={[-4.2, 0.4, 0]} r={0.8} h={1.4} shell={mc("#2b6ea8", { transparent: true, opacity: 0.55 })} />
      <PipeRun pts={[[-4.2, 0.5, 0.8], [-3, 0.2, 0.8], [-3, 0.2, -1.8]]} r={0.07} />
      <Cyl p={[-3, 0.35, 0.3]} r={0.18} h={0.4} m={mc("#e8552d")} />
      <Seg a={[-3, 0.2, 0.8]} b={[-3, 0.2, 1.8]} r={0.07} />
      {rows.map((z) => <group key={z}>
        <Seg a={[-3, 0.2, z]} b={[4.2, 0.2, z]} m={M.blackPlastic} r={0.035} />
        {xs.map((x) => <Patch key={x} circle p={[x, 0.035, z]} s={[wet * 1.6, wet * 1.6]} kind="soil" color="#5a3d26" />)}
        <Plants x0={-2} x1={3.6} z0={z} z1={z} nx={5} nz={1} y={0.04} s={0.45 + wet * 0.5} clock={clock} />
      </group>)}
      <Emitter count={Math.round(60 + v.flow * 20)} origins={rows.flatMap((z) => xs.filter((_, i) => i * 20 >= v.clog - 1 || v.clog < 10).map((x) => [x + 0.18, 0.2, z]))} spread={[0.02, 0.02]} vel={[0, -0.1, 0]} gravity={1.2} life={[0.25, 0.45]} size={0.07} floorY={0.04} active={v.hours > 0 ? 1 : 0} clock={clock} />
    </group>
  );
}

function Sprinkler({ v, ui }) {
  const clock = useClock(v, ui);
  const arm = useRef();
  const pivot = v.layout === "pivot";
  useFrame(() => { if (arm.current) arm.current.rotation.y += clock.current.dt * 0.18; });
  const reach = Math.sqrt(v.pressure);
  const spray = (origins) => <Emitter count={pivot ? 260 : 90} origins={origins} vel={[v.wind * 0.04, reach * 1.1, 0]} jitter={[reach * 0.6, 0.3, reach * 0.6]} gravity={3.4} life={[0.7, 1.1]} floorY={0.05} active={v.hours > 0 ? 1 : 0} clock={clock} />;
  return (
    <group>
      <Patch p={[0, 0.02, 0]} s={[8, 8]} kind="soil" circle={pivot} />
      <Plants x0={-3} x1={3} z0={-3} z1={3} nx={11} nz={11} y={0.04} s={0.3} clock={clock} />
      {pivot ? <group ref={arm}>
        <Cyl p={[0, 0.8, 0]} r={0.14} h={1.6} m={M.metal} />
        <Seg a={[0, 1.55, 0]} b={[4, 1.3, 0]} r={0.07} m={M.metal} />
        {[2, 4].map((x) => <group key={x}><Seg a={[x, 1.4, 0]} b={[x, 0.2, -0.4]} m={M.metal} /><Seg a={[x, 1.4, 0]} b={[x, 0.2, 0.4]} m={M.metal} />{[-0.4, 0.4].map((z) => <Cyl key={z} p={[x, 0.2, z]} r={0.2} h={0.1} rot={[0, 0, Math.PI / 2]} m={M.blackPlastic} />)}</group>)}
        {[1, 2.2, 3.4].map((x) => <group key={x} position={[x, 0, 0]}><Emitter count={70} origins={[[0, 1.3, 0]]} vel={[0, 0, 0]} jitter={[reach * 0.4, 0.2, reach * 0.4]} gravity={3} life={[0.5, 0.9]} floorY={0.05} clock={clock} /></group>)}
      </group> : gridPoints(-2, 2, -1.8, 1.8, 2, 2).map(([x, , z]) => <group key={x + "_" + z}>
        <Cyl p={[x, 0.55, z]} r={0.04} h={1.1} m={M.metal} />
        <Ball p={[x, 1.14, z]} r={0.1} m={mc("#d99a1f")} />
        {spray([[x, 1.2, z]])}
      </group>)}
      <Box p={[-4.5, 0.35, 3]} s={[0.9, 0.7, 0.7]} m={mc("#2b6ea8")} cast />
    </group>
  );
}

function Rainwater({ v, ui }) {
  const clock = useClock(v, ui);
  const fill = Math.max(0.03, Math.min(1, (v.rain * v.area * v.coef) / 100 / 10000));
  const path = [[[-1.5, 3, 1.1], [0.5, 2.1, 1.3], [1.2, 2, 1.3], [1.6, 1.8, 1.2], [1.8, 1.2, 1.2]]];
  return (
    <group>
      <FarmHouse p={[-1.5, 0, 0]} w={3.6} d={2.4} h={2.1} />
      <Seg a={[-3.4, 2.1, 1.35]} b={[0.5, 2.1, 1.35]} r={0.09} m={M.metal} />
      <PipeRun pts={[[0.5, 2.1, 1.35], [1.8, 2.1, 1.2], [1.8, 1.6, 1.2]]} r={0.08} />
      <Tank p={[1.8, 0, 1.2]} r={0.85} h={1.7} level={fill} />
      <Cyl p={[3.8, 0.12, 2.4]} r={0.9} h={0.24} m={M.concrete} />
      <WaterSurface circle p={[3.8, 0.26, 2.4]} size={[1.6, 1.6]} opacity={fill >= 1 ? 0.85 : 0.2} clock={clock} />
      {fill >= 1 && <PipeRun pts={[[2.6, 1.5, 1.2], [3.6, 1.2, 2], [3.8, 0.3, 2.4]]} r={0.06} />}
      {v.rain > 0 && <><Rain area={[9, 7]} intensity={v.rain / 200} top={6} clock={clock} /><PathFlow paths={path} perPath={30} speed={() => 0.2} size={0.1} clock={clock} /></>}
      <Tree p={[-5, 0, 2]} h={2.6} />
    </group>
  );
}

/* ---------- soil and resources ---------- */
function SoilProfile({ v, ui }) {
  const clock = useClock(v, ui);
  const a = 0.35 + v.topsoil / 45;
  const b = 1.3, c = 1.1;
  const dark = v.organic > 4 ? "#2a1a0d" : v.organic > 2 ? "#3b2716" : "#6b4a30";
  return (
    <group>
      <Box p={[0, c / 2, 0]} s={[5.4, c, 3]} m={mc("#8d877c", { roughness: 1 })} cast recv />
      <Box p={[0, c + b / 2, 0]} s={[5.4, b, 3]} m={mc("#9a6235", { roughness: 1 })} cast />
      <Box p={[0, c + b + a / 2, 0]} s={[5.4, a, 3]} m={mc(dark, { roughness: 1 })} cast />
      <Box p={[0, c + b + a + 0.05, 0]} s={[5.4, 0.1, 3]} m={mc("#4f8a35")} />
      <Many color="#6f685e" deps={[]} make={() => scatter(60, 0, 0.15, 1.5, 2.6, 0.8, 0.05, 0.13)} />
      <Many color="#b9b2a5" deps={[v.compaction]} make={() => scatter(Math.round(v.compaction), 0, c + 0.15, 1.52, 2.6, b - 0.3, 0.02, 0.05)} />
      {[-2, -0.7, 0.6, 1.9].map((x) => <group key={x}>
        {[-0.25, 0, 0.3].map((dx, i) => <PipeRun key={i} pts={[[x, c + b + a, 1.53], [x + dx * 0.6, c + b + a * 0.45, 1.53], [x + dx, c + b + a * (v.compaction > 50 ? 0.3 : -0.25), 1.53]]} r={0.02} m={mc("#eadfc4")} />)}
      </group>)}
      <Plants x0={-2.3} x1={2.3} z0={-0.9} z1={0.9} nx={9} nz={4} y={c + b + a + 0.1} s={0.35 + v.organic / 25} clock={clock} />
    </group>
  );
}

function Erosion({ v, ui }) {
  const clock = useClock(v, ui);
  const ang = Math.atan(v.slope / 45);
  const lenY = (z) => 0.9 - z * Math.tan(ang);
  const slab = (x, color) => <group position={[x, 0.9, 0]} rotation={[ang, 0, 0]}><Box s={[2.8, 0.5, 4.4]} m={mc(color, { roughness: 1 })} cast recv /></group>;
  const runoff = (x, amt) => <group>
    <PathFlow paths={[[[x, lenY(-2) + 0.35, -2], [x, lenY(0) + 0.32, 0], [x, lenY(2.1) + 0.3, 2.1], [x, 0.15, 3]]]} perPath={Math.max(3, Math.round(amt))} color="#8a5a2b" jitter={0.5} speed={() => 0.05 + v.slope / 200} size={0.11} clock={clock} />
    <Cyl p={[x, 0.05, 3.2]} r={0.2 + Math.min(1, amt / 90)} h={0.1} m={mc("#8a5a2b")} />
  </group>;
  const loss = (v.rain * v.slope) / 20;
  return (
    <group>
      {slab(-2.4, "#9a6235")}
      {slab(2.4, "#6b4a30")}
      {[-1.6, -0.8, 0, 0.8, 1.6].map((z) => <Plants key={z} x0={1.3} x1={3.5} z0={z} z1={z} nx={Math.max(1, Math.round(v.cover / 9))} nz={1} y={lenY(z) + 0.24} s={v.cover < 3 ? 0 : 0.4} clock={clock} />)}
      {v.rain > 0 && <Rain area={[8, 5]} intensity={v.rain / 100} top={5.5} clock={clock} />}
      {runoff(-2.4, loss)}
      {runoff(2.4, loss * (1 - v.cover * 0.0085))}
    </group>
  );
}

function Compost({ v, ui }) {
  const clock = useClock(v, ui);
  const heaps = [[-2.6, "#6d9a3a", "#c9a45c", 0.9], [0, "#6b4a30", "#4a3220", 1.25], [2.6, "#2e1d10", "#3b2716", 0.7]];
  return (
    <group>
      {heaps.map(([x, c1, c2, h]) => <group key={x}>
        {[[0, -1.15, 2.4, 0.12], [-1.2, 0, 0.12, 2.4], [1.2, 0, 0.12, 2.4]].map(([dx, z, w, d], i) => <Box key={i} p={[x + dx, 0.45, z]} s={[w, 0.9, d]} m={M.wood} cast />)}
        <Many color={c1} geometry={GEO.box} deps={[x]} make={() => scatter(90, x, 0.1, 0, 0.95, h, 0.95, [0.24, 0.07, 0.14])} />
        <Many color={c2} deps={[x]} make={() => scatter(70, x, 0.08, 0, 1, h * 0.8, 1, 0.13)} />
      </group>)}
      <Emitter count={90} origins={[[0, 1.4, 0]]} spread={[1, 1]} vel={[0, 0.5, 0]} color="#ffffff" size={0.09} opacity={Math.max(0, 0.5 - Math.abs(v.cn - 30) / 60 - Math.abs(v.moisture - 55) / 80)} clock={clock} />
      <Seg a={[1.3, 0, 1.8]} b={[1.6, 1.5, 1.4]} m={M.woodDark} r={0.05} />
      <Tree p={[-5.5, 0, -2]} h={3} />
    </group>
  );
}

function Vermi({ v, ui }) {
  const clock = useClock(v, ui);
  const worms = useRef([]);
  const n = Math.round(10 + v.density * 14);
  useFrame(() => worms.current.forEach((w, i) => { if (w) w.rotation.y = i + Math.sin(clock.current.t * (v.temperature > 32 ? 0.3 : 1.4) + i) * 0.6; }));
  return (
    <group>
      {[-1.8, 1.8].map((x) => <group key={x}>
        <Box p={[x, 0.3, 0]} s={[2.6, 0.6, 1.8]} m={M.concrete} cast recv />
        <Box p={[x, 0.62, 0]} s={[2.4, 0.06, 1.6]} m={mc(x < 0 ? "#6b4a30" : "#2e1d10", { roughness: 1 })} />
      </group>)}
      {Array.from({ length: n }, (_, i) => { const p = scatter(n, -1.8, 0.68, 0, 1.1, 0.03, 0.72, 1)[i].p; return <group key={i} position={p} ref={(el) => { worms.current[i] = el; }}>
        <Seg a={[-0.12, 0, 0]} b={[0, 0.02, 0.05]} r={0.028} m={mc("#d46a6a")} /><Seg a={[0, 0.02, 0.05]} b={[0.13, 0, 0]} r={0.028} m={mc("#d46a6a")} />
      </group>; })}
      <Many color="#3b2716" deps={[]} make={() => scatter(140, 1.8, 0.67, 0, 1.1, 0.12, 0.72, 0.055)} />
      {[-3.5, 3.5].map((x) => [-1.3, 1.3].map((z) => <Seg key={x + "_" + z} a={[x, 0, z]} b={[x, 2, z]} m={M.woodDark} r={0.07} />))}
      <GableRoof p={[0, 2, 0]} w={7} d={2.6} rise={0.7} m={mc("#c9a45c", { roughness: 1 })} gable={M.wood} />
    </group>
  );
}

function Watershed({ v, ui }) {
  const clock = useClock(v, ui);
  const stream = [[[0, 1.7, -4], [0.6, 1, -2.4], [0, 0.45, -0.5], [-0.5, 0.2, 1.8], [0, 0.15, 4.2]]];
  const dams = [[0.5, 0.9, -2.2], [0, 0.45, -0.5], [-0.35, 0.25, 0.9], [-0.45, 0.15, 2], [-0.2, 0.1, 3]];
  const nT = Math.round(v.forest / 5);
  return (
    <group>
      {[[-4.4, -3, 3.4, 2.2], [4.4, -3, 3.4, 2.4], [0, -6, 4.5, 2.8]].map(([x, z, r, h]) => <Ball key={x + "_" + z} p={[x, 0, z]} s={[r, h, r]} m={mc("#8c9a55", { roughness: 1 })} />)}
      {Array.from({ length: nT }, (_, i) => { const s = i % 2 ? 1 : -1, a = Math.floor(i / 2); const dx = (a % 3) - 1, dz = Math.floor(a / 3) % 3 - 1; return <Tree key={i} p={[s * (4.4 + dx), 1.7 - Math.abs(dx) * 0.35 - Math.abs(dz) * 0.3, -3 + dz]} h={1} crown={0.8} />; })}
      {dams.slice(0, v.dams).map(([x, y, z]) => <group key={z}>
        <Box p={[x, y, z]} s={[1.5, 0.35, 0.25]} m={M.concrete} cast />
        <WaterSurface p={[x, y + 0.05, z - 0.45]} size={[1.1, 0.7]} clock={clock} />
      </group>)}
      <PathFlow paths={stream} perPath={Math.round(30 + v.rain / 10)} jitter={0.3} size={0.11} speed={() => 0.12 - v.dams * 0.016} clock={clock} />
      <WaterSurface circle p={[0, 0.08, 4.5]} size={[2.6, 2.2]} clock={clock} />
      {[-2.8, 2.8].map((x) => <group key={x}><Patch p={[x, 0.02, 2.2]} s={[2.6, 3.4]} kind="soil" /><Plants x0={x - 1} x1={x + 1} z0={1} z1={3.4} nx={5} nz={6} y={0.04} s={0.3} clock={clock} /></group>)}
    </group>
  );
}

function Moisture({ v, ui }) {
  const clock = useClock(v, ui);
  const lost = v.evap * 3 * (1 - v.mulch / 200);
  const cols = [[-2.6, "#d8b978", 20], [0, "#8a5a34", 48], [2.6, "#a2503a", 45]];
  return (
    <group>
      {cols.map(([x, color, cap]) => {
        const held = Math.max(0, Math.min(v.water, cap) - lost);
        return <group key={x} position={[x, 0, 0]}>
          <Cyl p={[0, 1, 0]} r={0.75} h={1.8} m={mc(color, { roughness: 1 })} cast />
          <Cyl p={[0.95, 1, 0]} r={0.12} h={1.8} m={M.glass} />
          <Cyl p={[0.95, 0.1 + (held / 48) * 0.9, 0]} r={0.1} h={Math.max(0.02, (held / 48) * 1.8)} m={mc("#2f9fe0", { emissive: "#145a8c", emissiveIntensity: 0.5 })} />
          <Many color="#d9b866" geometry={GEO.box} deps={[v.mulch]} make={() => scatter(Math.round(v.mulch), 0, 1.92, 0, 0.7, 0.05, 0.7, [0.2, 0.02, 0.03])} />
          <Plants x0={0} x1={0} z0={0} z1={0} nx={1} nz={1} y={1.95} s={1.1} leaves={11} colors={held > 10 ? ["#2f8f42", "#63bd5a"] : ["#a08a30", "#c2a24a"]} clock={clock} />
          {cap === 20 && v.water > cap && <Emitter count={40} origins={[[0, 0.1, 0.6]]} vel={[0, -0.2, 0.2]} life={[0.3, 0.6]} floorY={0.02} clock={clock} />}
        </group>;
      })}
    </group>
  );
}

/* ---------- horticulture and allied ---------- */
function Orchard({ v, ui }) {
  const clock = useClock(v, ui);
  const gap = 1.6 + v.spacing / 5;
  const pts = gridPoints(-gap, gap, -gap * 0.8, gap * 0.8, 3, 2);
  return (
    <group>
      {pts.map(([x, , z]) => <group key={x + "_" + z}>
        <Tree p={[x, 0, z]} h={2.4 - v.pruning / 80} crown={1.4 - v.pruning / 120} />
        <Many color="#f5a20b" deps={[x, z, v.water]} make={() => scatter(Math.round(6 + v.water / 7), x, 1.5, z, 0.85, 0.9, 0.85, 0.085)} />
        <Patch circle p={[x, 0.02, z]} s={[1.5, 1.5]} kind="soil" />
        <WaterSurface circle p={[x, 0.035, z]} size={[1.2, 1.2]} opacity={v.water / 220} clock={clock} />
      </group>)}
      <Fence a={[-6, 0, 4]} b={[6, 0, 4]} posts={12} />
    </group>
  );
}

function Mushroom({ v, ui }) {
  const clock = useClock(v, ui);
  const bags = [-2, 0, 2].flatMap((x) => [0.9, 2.1].map((y) => [x, y]));
  const size = 0.14 - Math.abs(v.temperature - 24) * 0.005;
  return (
    <group>
      {[-3, -1, 1, 3].map((x) => [-0.5, 0.5].map((z) => <Seg key={x + "_" + z} a={[x, 0, z]} b={[x, 3, z]} m={M.metal} />))}
      {[0.45, 1.65].map((y) => <Box key={y} p={[0, y, 0]} s={[6.2, 0.08, 1.2]} m={M.wood} cast />)}
      {bags.map(([x, y]) => <group key={x + "_" + y}>
        <Cyl p={[x, y, 0]} r={0.42} h={0.85} m={mc("#e9e0cc", { roughness: 0.9 })} cast />
        <Many color="#cfc3ae" deps={[x, y, v.temperature, v.humidity]} make={() => scatter(Math.round(Math.max(3, (v.humidity - 55) / 2.5)), x, y - 0.25, 0.46, 0.34, 0.5, 0.08, [size, size * 0.35, size])} />
      </group>)}
      <Box p={[3.8, 0.4, 2]} s={[0.6, 0.8, 0.6]} m={M.white} cast />
      <Emitter count={200} origins={[[3.8, 0.9, 2]]} vel={[-0.7, 0.4, -0.3]} jitter={[0.4, 0.3, 0.4]} life={[1.5, 3]} size={0.09} opacity={Math.max(0, (v.humidity - 55) / 90)} clock={clock} />
    </group>
  );
}

function Nursery({ v, ui }) {
  const clock = useClock(v, ui);
  return (
    <group>
      {[-3.2, 3.2].map((x) => [-2, 2].map((z) => <Seg key={x + "_" + z} a={[x, 0, z]} b={[x, 2.6, z]} m={M.metal} r={0.06} />))}
      <Box p={[0, 2.62, 0]} s={[6.6, 0.03, 4.2]} m={mc("#1f6b46", { transparent: true, opacity: 0.1 + v.shade / 200, depthWrite: false })} />
      {[-1.6, 1.6].map((x) => <group key={x}>
        <Box p={[x, 0.75, 0]} s={[2.6, 0.08, 3]} m={M.wood} cast />
        {[-1.2, 1.2].map((dx) => <Seg key={dx} a={[x + dx, 0, 0]} b={[x + dx, 0.75, 0]} m={M.woodDark} r={0.07} />)}
        <Box p={[x, 0.86, 0]} s={[2.3, 0.14, 2.7]} m={M.blackPlastic} />
        <Plants x0={x - 0.95} x1={x + 0.95} z0={-1.15} z1={1.15} nx={7} nz={8} y={0.95} s={0.08 + v.age / 130} leaves={4} clock={clock} />
      </group>)}
      {[1, 2, 3].map((i) => <group key={i} position={[4.4, 0, i * 1.1 - 2]}>
        <Cyl p={[0, 0.22, 0]} r={0.28} h={0.44} m={mc("#b5623b")} cast />
        <Tree p={[0, 0.4, 0]} h={0.9} crown={0.45} r={0.05} />
      </group>)}
      <Emitter count={Math.round(v.water * 30) + 1} origins={[[-1.6, 2, 0], [1.6, 2, 0]]} spread={[1, 1.2]} vel={[0, -0.5, 0]} active={v.water > 0 ? 1 : 0} clock={clock} />
    </group>
  );
}

function FruitVeg({ v, ui }) {
  const clock = useClock(v, ui);
  const kinds = ["#d62f2f", "#f59e0b", "#7c3aa8", "#e86a1f", "#f4d03f", "#b91c5c", "#4d9a2f", "#e5e7eb"];
  return (
    <group>
      {[-3, -1, 1, 3].map((x, i) => <group key={x}>
        <Bed p={[x, 0, 1]} w={1.4} d={3} soil={v.mulch > 40 ? "#a8884e" : "#4a3220"} />
        <Plants x0={x - 0.4} x1={x + 0.4} z0={-0.2} z1={2.2} nx={3} nz={6} y={0.33} s={0.3 + v.water / 300} clock={clock} />
        <Many color={kinds[i % v.crops]} deps={[x]} make={() => scatter(16, x, 0.45, 1, 0.55, 0.18, 1.3, 0.085)} />
      </group>)}
      {[-3, -1, 1, 3].map((x) => <Seg key={x} a={[x, 0, -2]} b={[x, 2, -2]} m={M.woodDark} r={0.06} />)}
      {[0.8, 1.4, 2].map((y) => <Seg key={y} a={[-3, y, -2]} b={[3, y, -2]} m={M.metal} r={0.015} />)}
      <Plants x0={-2.8} x1={2.8} z0={-2} z1={-2} nx={14} nz={1} y={0.9} s={0.55} leaves={10} clock={clock} />
      <Many color="#d62f2f" deps={[]} make={() => scatter(30, 0, 0.6, -1.9, 2.8, 1.2, 0.1, 0.08)} />
      {[0, 1].map((i) => <group key={i}>
        <Box p={[4.6, 0.25, 1 + i * 1.1]} s={[0.9, 0.5, 0.8]} m={M.wood} cast />
        <Many color={kinds[i]} deps={[i]} make={() => scatter(18, 4.6, 0.52, 1 + i * 1.1, 0.36, 0.14, 0.32, 0.11)} />
      </group>)}
    </group>
  );
}

function Bee({ v, ui }) {
  const clock = useClock(v, ui);
  const n = Math.round(6 + v.forage / 6);
  const hives = Math.min(8, v.hives);
  return (
    <group>
      {Array.from({ length: hives }, (_, i) => <group key={i} position={[-3.4 + (i % 4) * 1.3, 0, -1.2 + Math.floor(i / 4) * 1.8]}>
        {[-0.3, 0.3].map((x) => <Box key={x} p={[x, 0.15, 0]} s={[0.1, 0.3, 0.7]} m={M.woodDark} />)}
        {[0.52, 0.95].map((y, k) => <Box key={y} p={[0, y, 0]} s={[0.85, 0.4, 0.75]} m={mc(k ? "#e8c27a" : "#d9a95a")} cast />)}
        <Box p={[0, 1.2, 0]} s={[0.98, 0.1, 0.88]} m={mc("#8a5a2b")} cast />
        <Box p={[0, 0.38, 0.39]} s={[0.4, 0.05, 0.02]} m={M.blackPlastic} />
      </group>)}
      {Array.from({ length: n }, (_, i) => <Orbit key={i} clock={clock} rx={1 + (i % 5) * 0.6} rz={0.8 + (i % 4) * 0.55} y={0.8 + (i % 6) * 0.25} speed={0.6 + (i % 3) * 0.35} phase={i * 1.7}>
        <Ball s={[0.11, 0.075, 0.075]} m={mc("#f4c430")} />
        <Box s={[0.035, 0.155, 0.155]} m={M.blackPlastic} />
        <Ball p={[0, 0.09, 0]} s={[0.05, 0.012, 0.1]} m={M.white} />
      </Orbit>)}
      <Plants x0={1.8} x1={5} z0={-2.5} z1={2.5} nx={7} nz={10} y={0.02} s={0.3} clock={clock} />
      <Many color="#f4d000" deps={[v.forage]} make={() => scatter(Math.round(v.forage * 2.4), 3.4, 0.25, 0, 1.9, 0.25, 2.7, 0.07)} />
      <Tree p={[-5.5, 0, -2.5]} h={3.4} />
    </group>
  );
}

function Shed({ w = 7, d = 3.4, z = -1 }) {
  return (
    <group position={[0, 0, z]}>
      {[-w / 2, 0, w / 2].map((x) => [-d / 2, d / 2].map((dz) => <Seg key={x + "_" + dz} a={[x, 0, dz]} b={[x, 2.2, dz]} m={M.woodDark} r={0.09} />))}
      <GableRoof p={[0, 2.2, 0]} w={w} d={d} rise={0.8} m={mc("#a2432f")} gable={M.wood} />
    </group>
  );
}
function Dairy({ v, ui }) {
  const clock = useClock(v, ui);
  return (
    <group>
      <Patch p={[0, 0.02, 0]} s={[9, 6]} kind="concrete" />
      <Shed />
      {[[-2.3, "#e8e4d8", "#2b2b2b"], [0, "#7a4a2b", "#e8e4d8"], [2.3, "#2e2e33", "#44444c"]].map(([x, c, s], i) => <Cow key={x} p={[x, 0, -0.4]} rot={-Math.PI / 2} color={c} spot={s} clock={clock} phase={i * 2} graze={v.heat > 32 ? 0.15 : 0.8} />)}
      <Box p={[0, 0.25, 1.1]} s={[6.2, 0.4, 0.6]} m={M.concrete} cast />
      <Many color="#6f9a35" geometry={GEO.box} deps={[v.feed]} make={() => scatter(Math.round(v.feed * 1.5), 0, 0.46, 1.1, 3, 0.1, 0.22, [0.2, 0.025, 0.035])} />
      <Box p={[4.3, 0.3, 1.6]} s={[1, 0.6, 1.6]} m={M.concrete} cast />
      <WaterSurface p={[4.3, 0.62, 1.6]} size={[0.8, 1.4]} opacity={v.water / 120} clock={clock} />
      {[0, 1, 2].map((i) => <group key={i} position={[-4.4, 0, 0.8 + i * 0.6]}><Cyl p={[0, 0.3, 0]} r={0.23} h={0.6} m={M.metal} cast /><Cyl p={[0, 0.68, 0]} r={0.13} h={0.18} m={M.metal} /></group>)}
      <Fence a={[-6, 0, 3.6]} b={[6, 0, 3.6]} posts={12} />
    </group>
  );
}
function Poultry({ v, ui }) {
  const clock = useClock(v, ui);
  const hens = useMemo(() => gridPoints(-2.6, 3, -0.2, 2.6, 5, 3, 0.7, 9), []);
  const n = Math.round(Math.max(5, 15 - v.space * 1.5));
  return (
    <group>
      <Patch p={[0, 0.02, 0]} s={[8.5, 6.5]} kind="sand" />
      <FarmHouse p={[-2.6, 0, -2.2]} w={2.8} d={1.8} h={1.3} wall="#c99a5b" />
      {hens.slice(0, n).map(([x, , z], i) => <Hen key={i} p={[x, 0, z]} rot={i * 2.1} color={i % 3 ? "#c9772f" : "#efe6d8"} clock={clock} phase={i} peck={v.temperature > 32 ? 0.2 : 1} />)}
      {[0, 2].map((x) => <group key={x} position={[x, 0, 0.8]}><Cyl p={[0, 0.12, 0]} r={0.35} h={0.1} m={mc("#c2412d")} /><Cyl p={[0, 0.35, 0]} r={0.18} h={0.38} m={M.metal} /></group>)}
      <Fence a={[-4.5, 0, 3.4]} b={[4.5, 0, 3.4]} posts={14} />
      <Fence a={[4.5, 0, 3.4]} b={[4.5, 0, -3]} posts={10} />
      <Fence a={[-4.5, 0, 3.4]} b={[-4.5, 0, -3]} posts={10} />
    </group>
  );
}
function FishPond({ v, ui }) {
  const clock = useClock(v, ui);
  return (
    <group>
      {[[0, -2.7, 7.6, 0.7], [0, 2.7, 7.6, 0.7], [-3.6, 0, 0.7, 4.8], [3.6, 0, 0.7, 4.8]].map(([x, z, w, d]) => <Box key={x + "_" + z} p={[x, 0.3, z]} s={[w, 0.6, d]} m={M.soil} cast recv />)}
      <Box p={[0, 0.02, 0]} s={[6.6, 0.04, 4.8]} m={mc("#23443a")} />
      <WaterSurface p={[0, 0.5, 0]} size={[6.5, 4.7]} opacity={0.45} color={v.oxygen < 4 ? "#6b7d3a" : "#3aa6d8"} clock={clock} />
      <FishSchool center={[-0.6, 0, 0]} radius={[0.4, 2]} y={v.oxygen < 4 ? 0.46 : 0.22} count={Math.round(8 + v.stock * 1.6)} speed={v.oxygen < 4 ? 0.3 : 1} clock={clock} />
      <Box p={[2, 0.55, -1]} s={[0.8, 0.15, 0.8]} m={mc("#d99a1f")} cast />
      <Emitter count={150} origins={[[2, 0.65, -1]]} vel={[0, 1.6, 0]} jitter={[0.8, 0.4, 0.8]} gravity={3.5} life={[0.5, 0.9]} floorY={0.5} active={v.oxygen >= 5 ? 1 : 0.4} clock={clock} />
      <Box p={[-3, 0.68, 2.2]} s={[1.4, 0.08, 1]} m={M.wood} cast />
      <Tree p={[-5.5, 0, -2]} h={3} />
      <Tree p={[5.6, 0, 1]} h={2.4} />
    </group>
  );
}

export const SCENES = {
  traditional: Traditional, greenhouse: Greenhouse, precision: Precision, zerotill: ZeroTill,
  aquaponics: Aquaponics, autogreenhouse: AutoGreenhouse, drip: Drip, sprinkler: Sprinkler, rainwater: Rainwater,
  soil: SoilProfile, erosion: Erosion, compost: Compost, vermi: Vermi, watershed: Watershed, moisture: Moisture,
  orchard: Orchard, mushroom: Mushroom, nursery: Nursery, fruitveg: FruitVeg, bee: Bee, dairy: Dairy, poultry: Poultry, fish: FishPond,
};
