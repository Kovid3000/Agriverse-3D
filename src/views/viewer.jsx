import { Suspense, useState, useEffect, useMemo, useRef } from "react";

import { ACESFilmicToneMapping } from "three";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";

import { motion, AnimatePresence, animate } from "framer-motion";
import { Layers, BarChart3, BookOpen, RotateCcw, Pause, Play, Tag, FlaskConical, Maximize, Camera, Download, Check, SlidersHorizontal, Minimize, RefreshCw, Scissors } from "lucide-react";
import { Legend } from "recharts";

import { downloadBlob, webglSupported } from "../lib/utils.js";
import { GLOBAL_ASSUMPTIONS, METRIC_DEFS, SCORE_WORDS, paramStatus } from "../data/core.js";
import { PRACTICES } from "../data/registry.js";
import { Accordion, ErrorBoundary, Glass, MetricsPanel, ParamSlider, ParameterControls, SectionBody } from "../ui/shared.jsx";
import { CameraRig, HotspotLayer, SceneEnter } from "../three/kit.jsx";
import { Stage } from "../three/stage.jsx";
import { sceneFor } from "../scenes/index.js";
import { useTheme } from "../theme/ThemeProvider.jsx";

/* 9. SCENE CANVAS, PRACTICE VIEWER, INFORMATION PANEL                 */
/* ------------------------------------------------------------------ */
export function SceneCanvas({ practiceId, values, ui, resetKey, glRef, onLost, dpr = [1, 1.75], focus }) {
  const { id: themeId, t3 } = useTheme();
  const practice = PRACTICES[practiceId];
  const Scene = sceneFor(practiceId);
  const cfg = practice.camera;
  return (
    <Canvas shadows dpr={dpr} gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMapping: ACESFilmicToneMapping }}
      camera={{ fov: 42, near: 0.1, far: 220, position: cfg.pos }}
      onCreated={({ gl }) => {
        if (glRef) glRef.current = gl;
        gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (onLost) onLost(); });
      }}>
      <Stage key={"st-" + practiceId + themeId} kind={practice.stage} t3={t3} themeId={themeId} extent={practice.extent} hall={practice.hall} reduced={ui.reduced} />
      <CameraRig cfg={cfg} resetKey={resetKey} autoRotate={ui.autoRotate} reduced={ui.reduced} focus={focus} />
      <ContactShadows key={"cs-" + practiceId} position={[0, 0.012, 0]} opacity={0.5} scale={24} blur={2.6} far={5} resolution={512} frames={1} />
      <Suspense fallback={null}>
        <SceneEnter key={"sc-" + practiceId} reduced={ui.reduced}>
          {Scene && <Scene v={values} ui={{ ...ui, t3 }} />}
          <HotspotLayer list={practice.hotspots} ui={ui} accent={practice.accent} />
        </SceneEnter>
      </Suspense>
    </Canvas>
  );
}
export function NoWebGL({ practice }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
      <Layers size={36} style={{ color: practice.accent }} />
      <h3 className="agr-serif text-xl font-bold">3D view unavailable</h3>
      <p className="max-w-md text-sm text-muted">WebGL could not be initialised in this browser or environment. All scientific content, simulation controls, metrics and the glossary remain fully available in the panels.</p>
      <ul className="max-w-md space-y-1 text-left text-xs text-ink/80">
        {practice.legend.map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{t}</li>)}
      </ul>
    </div>
  );
}
export function ViewButton({ icon: Icon, label, active, onClick, accent, disabled }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active === undefined ? undefined : active} disabled={disabled} onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-md transition hover:scale-105 disabled:opacity-40 ${active ? "border-ink text-accink" : "border-line bg-bg/70 text-ink hover:bg-ink/10"}`}
      style={active ? { background: accent } : undefined}>
      <Icon size={16} />
    </button>
  );
}

export function PracticeViewer({ practice, values, onChange, onPreset, onReset, mode, setMode, studied, onToggleStudied, reduced }) {
  const [autoRotate, setAutoRotate] = useState(false);
  const [paused, setPaused] = useState(false);
  const [labels, setLabels] = useState(true);
  const [cutaway, setCutaway] = useState(false);
  const [soilProfile, setSoilProfile] = useState(false);
  const [hot, setHot] = useState(null);
  const [focus, setFocus] = useState(null);
  const onPart = (h) => { setHot(h.id); setFocus({ pos: h.p, k: Date.now() }); };
  const [resetKey, setResetKey] = useState(0);
  const [fs, setFs] = useState(false);
  const [lost, setLost] = useState(false);
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState("simulate");
  const wrapRef = useRef(null);
  const glRef = useRef(null);
  const gl = useMemo(() => webglSupported(), []);
  const scientific = mode === "scientific";
  const presentation = mode === "presentation";
  useEffect(() => { setHot(null); setFocus(null); setCutaway(false); setSoilProfile(false); setLost(false); }, [practice.id]);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    const h = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);
  const ui = useMemo(() => ({ autoRotate, paused, labels, scientific, cutaway, soilProfile, reduced, hot, setHot }), [autoRotate, paused, labels, scientific, cutaway, soilProfile, reduced, hot]);
  const toggleFs = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    if (fs) { setFs(false); return; }
    if (el.requestFullscreen) el.requestFullscreen().catch(() => setFs(true)); else setFs(true); // CSS fallback when the Fullscreen API is blocked
  };
  const snapshot = () => {
    try {
      const canvas = glRef.current && glRef.current.domElement;
      if (!canvas) throw new Error("no canvas");
      canvas.toBlob((blob) => {
        if (!blob) { setToast("Snapshot is not supported in this environment."); return; }
        downloadBlob(blob, `agriverse-${practice.id}.png`);
        setToast("Snapshot saved (3D canvas only; labels are not included).");
      }, "image/png");
    } catch { setToast("Snapshot is not supported in this environment."); }
  };
  const exportNotes = () => {
    const md = buildMarkdown(practice, values);
    downloadBlob(new Blob([md], { type: "text/markdown" }), `agriverse-${practice.id}-notes.md`);
    setToast("Notes exported as Markdown.");
  };
  const fsClass = fs && !document.fullscreenElement ? "fixed inset-0 z-[60]" : "";
  const IconFs = fs ? Minimize : Maximize;
  return (
    <div className="flex min-h-full flex-col lg:h-full lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col lg:h-full">
        <div ref={wrapRef} className={`relative h-[60vh] min-h-[380px] w-full overflow-hidden bg-bg lg:h-full ${fsClass}`}>
          {gl && !lost ? (
            <ErrorBoundary resetKey={practice.id} fallback={<NoWebGL practice={practice} />}>
              <SceneCanvas focus={focus} practiceId={practice.id} values={values} ui={ui} resetKey={resetKey} glRef={glRef} onLost={() => setLost(true)} />
            </ErrorBoundary>
          ) : <NoWebGL practice={practice} />}
          <motion.div key={practice.id} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.8 }} className="pointer-events-none absolute inset-0 bg-bg" aria-hidden="true" />
          {/* floating view controls */}
          <div className="absolute left-3 top-3 z-40 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1.5" role="toolbar" aria-label="3D viewport controls">
            <ViewButton icon={RotateCcw} label="Reset View" onClick={() => setResetKey((k) => k + 1)} />
            <ViewButton icon={RefreshCw} label="Auto Rotate" active={autoRotate} accent={practice.accent} onClick={() => setAutoRotate((a) => !a)} />
            <ViewButton icon={paused ? Play : Pause} label={paused ? "Resume Simulation" : "Pause Simulation"} active={paused} accent={practice.accent} onClick={() => setPaused((p) => !p)} />
            <ViewButton icon={Tag} label="Toggle Labels" active={labels} accent={practice.accent} onClick={() => setLabels((l) => !l)} />
            <ViewButton icon={FlaskConical} label="Toggle Scientific View" active={scientific} accent={practice.accent} onClick={() => setMode(scientific ? "standard" : "scientific")} />
            <ViewButton icon={IconFs} label={fs ? "Exit Fullscreen" : "Fullscreen View"} active={fs} accent={practice.accent} onClick={toggleFs} />
            <ViewButton icon={Camera} label="Capture Snapshot" onClick={snapshot} disabled={!gl || lost} />
            {practice.id === "aeroponics" && <ViewButton icon={Scissors} label="Chamber Cutaway" active={cutaway} accent={practice.accent} onClick={() => setCutaway((c) => !c)} />}
            {practice.id === "organic" && <ViewButton icon={Layers} label={soilProfile ? "Show Surface View" : "Show Soil Profile View"} active={soilProfile} accent={practice.accent} onClick={() => setSoilProfile((s) => !s)} />}
          </div>
          <div className="pointer-events-none absolute bottom-3 right-3 z-30 hidden max-w-[45%] rounded-xl border-2 border-ink bg-surface px-3 py-1.5 text-right sm:block">
            <div className="agr-serif text-xl font-bold leading-tight" style={{ color: practice.accent }}>{practice.name}</div>
            <div className="text-[11px] text-muted">{practice.tagline}</div>
          </div>
          {/* legend */}
          <Glass className="pointer-events-none absolute bottom-3 left-3 z-40 max-w-[70%] px-3 py-2">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted">Legend</div>
            <ul className="space-y-0.5">{practice.legend.map(([c, t]) => <li key={t} className="flex items-center gap-2 text-[11px]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c, boxShadow: `0 0 6px ${c}` }} />{t}</li>)}</ul>
            {practice.id === "aeroponics" && <div className="mt-1 text-[10px] text-muted">{cutaway ? "Cutaway on: roots and mist visible." : "Enable Chamber Cutaway to see roots."}</div>}
            {practice.id === "organic" && <div className="mt-1 text-[10px] text-muted">{soilProfile ? "Soil Profile: organisms are a conceptual illustration." : "Surface View. Try Soil Profile."}</div>}
          </Glass>
          {presentation && (
            <Glass className="absolute bottom-3 right-3 z-40 w-[min(22rem,60%)] p-2.5">
              <div className="grid grid-cols-2 gap-2">
                {practice.params.map((p) => <ParamSlider key={p.key} param={p} value={values[p.key]} onChange={onChange} accent={practice.accent} compact />)}
              </div>
            </Glass>
          )}
          <AnimatePresence>
            {toast && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className="absolute bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full border border-line bg-black/80 px-4 py-1.5 text-xs">{toast}</motion.div>}
          </AnimatePresence>
        </div>
      </div>
      {!presentation && (
        <InformationPanel practice={practice} values={values} onChange={onChange} onPart={onPart} onPreset={onPreset} onReset={onReset} tab={tab} setTab={setTab}
          studied={studied} onToggleStudied={onToggleStudied} onExport={exportNotes} scientific={scientific} reduced={reduced} />
      )}
    </div>
  );
}

export function buildMarkdown(practice, values) {
  const L = [`# ${practice.name}`, `*${practice.tagline}* — AGRIVERSE 3D academic notes`, ""];
  practice.sections.forEach((s, i) => {
    L.push(`## ${i + 1}. ${s.title}`);
    s.items.forEach((t, k) => L.push(s.kind === "ol" ? `${k + 1}. ${t}` : s.kind === "ul" ? `- ${t}` : t + "\n"));
    L.push("");
  });
  L.push("## Current simulation parameters");
  practice.params.forEach((p) => L.push(`- ${p.label}: ${values[p.key]} ${p.unit} (suggested teaching range ${p.range[0]}–${p.range[1]}; ${paramStatus(p, values[p.key]).label})`));
  L.push("", "### Derived indicators");
  practice.derived(values).forEach((d) => L.push(`- ${d.label}: ${d.value} ${d.unit} — ${d.note}`));
  L.push("", "## Qualitative metrics (1–5, ordinal)");
  METRIC_DEFS.forEach(([k, label, dir]) => L.push(`- ${label} (${dir}): ${SCORE_WORDS[practice.metrics[k]]}`));
  L.push("", "## Data assumptions", practice.assumptions, "");
  GLOBAL_ASSUMPTIONS.forEach((t) => L.push(`- ${t}`));
  L.push("", "---", "Generated by AGRIVERSE 3D — educational estimates, not production recommendations.");
  return L.join("\n");
}

export function InformationPanel({ practice, values, onChange, onPreset, onReset, tab, setTab, studied, onToggleStudied, onExport, onPart, scientific, reduced }) {
  const [open, setOpen] = useState(0);
  useEffect(() => setOpen(0), [practice.id]);
  const tabs = [["simulate", "Simulate", SlidersHorizontal], ["learn", "Learn", BookOpen], ["metrics", "Metrics", BarChart3]];
  return (
    <motion.aside key={practice.id} initial={{ opacity: 0, x: reduced ? 0 : 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}
      className="agr-scroll w-full shrink-0 border-t border-line bg-bg2/70 backdrop-blur-xl lg:h-full lg:w-[26rem] lg:overflow-y-auto lg:border-l lg:border-t-0" aria-label="Agricultural Knowledge Center">
      <div className="sticky top-0 z-10 border-b border-line bg-bg2/90 p-3 backdrop-blur-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Agricultural Knowledge Center</div>
            <h2 className="agr-serif text-xl font-bold" style={{ color: practice.accent }}>{practice.name}</h2>
          </div>
          <div className="flex gap-1.5">
            <button type="button" onClick={onToggleStudied} aria-pressed={studied} title="Mark as studied"
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${studied ? "border-acc/60 bg-acc/20 text-acc" : "border-line hover:bg-ink/10"}`}>
              <Check size={12} />{studied ? "Studied" : "Mark studied"}
            </button>
            <button type="button" onClick={onExport} title="Export notes as Markdown" className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium transition hover:bg-ink/10">
              <Download size={12} />Export
            </button>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-ink/10 p-1" role="tablist">
          {tabs.map(([k, label, Icon]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${tab === k ? "text-accink" : "text-muted hover:text-ink"}`} style={tab === k ? { background: practice.accent } : undefined}>
              <Icon size={13} />{label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-4 p-3 pb-8">
        {tab === "simulate" && (
          <>
            <ParameterControls practice={practice} values={values} onChange={onChange} onPreset={onPreset} onReset={onReset} onPart={onPart} reduced={reduced} />
            {scientific && (
              <div className="rounded-xl border border-line bg-black/20 p-3 text-[11px] leading-relaxed text-ink/80">
                <div className="mb-1 font-semibold" style={{ color: practice.accent }}>Scientific mode notes</div>
                {practice.assumptions}
              </div>
            )}
          </>
        )}
        {tab === "learn" && (
          <div className="space-y-2">
            {practice.sections.map((s, i) => (
              <Accordion key={s.title} title={s.title} index={i} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} accent={practice.accent}>
                <SectionBody section={s} />
              </Accordion>
            ))}
            <p className="px-1 pt-2 text-[10px] leading-snug text-faint">Hover or focus dotted terms for quick definitions. Content is educational and context-dependent; no field-trial results or citations are quoted.</p>
          </div>
        )}
        {tab === "metrics" && <MetricsPanel practice={practice} reduced={reduced} />}
      </div>
    </motion.aside>
  );
}
