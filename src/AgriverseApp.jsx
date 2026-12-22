import { useState, useEffect, useMemo, useCallback } from "react";
import { MotionConfig, motion } from "framer-motion";
import { Menu, X, FlaskConical, Presentation, Layers, ChevronDown, Sprout } from "lucide-react";
import { clamp, store, useMedia, webglSupported } from "./lib/utils.js";
import { CATEGORIES, DEFAULTS, ORDER, PRACTICES } from "./data/registry.js";
import { ErrorBoundary, ICONS } from "./ui/shared.jsx";
import { PracticeViewer } from "./views/viewer.jsx";
import { About, Landing, Library } from "./views/Landing.jsx";
import { ComparisonDashboard, Glossary } from "./views/tools.jsx";
import { useTheme } from "./theme/ThemeProvider.jsx";

const PAGES = [["overview", "Home"], ["models", "Models"], ["compare", "Compare"], ["glossary", "Glossary"], ["about", "About"]];

/** Grouped list of all models, used by the side rail and the mobile menu. */
function ModelList({ view, onSelect, studied }) {
  return CATEGORIES.filter((c) => c.ids.length).map((c) => (
    <div key={c.id} className="mb-4">
      <p className="agr-hand mb-1 px-2 text-xl" style={{ color: "var(--acc-2)" }}>{c.short}</p>
      {c.ids.map((id) => { const p = PRACTICES[id], Icon = ICONS[p.icon] || Sprout, on = view === id; return (
        <button key={id} type="button" aria-current={on ? "page" : undefined} onClick={() => onSelect(id)} className={`mb-1 flex w-full items-center gap-2 rounded-full border-2 px-3 py-1.5 text-left text-sm font-semibold transition ${on ? "border-ink text-white" : "border-transparent hover:translate-x-1 hover:border-line"}`} style={on ? { background: p.accent } : undefined}>
          <Icon size={15} style={{ color: on ? "#fff" : p.accent }} className="shrink-0" /><span className="flex-1">{p.name}</span>{studied[id] && <span aria-label="studied">✓</span>}
        </button>); })}
    </div>
  ));
}

const readHash = () => (window.location.hash || "").replace(/^#\/?/, "") || "overview";
export default function AgriverseApp() {
  const [view, setView] = useState(readHash);
  useEffect(() => { const h = () => setView(readHash()); window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h); }, []);
  const [drawer, setDrawer] = useState(false);
  const { id: themeId, setTheme, themes } = useTheme();
  const [mode, setMode] = useState("standard"); // standard | scientific | presentation
  const [params, setParams] = useState(() => {
    const saved = store.get("agriverse.params");
    const base = JSON.parse(JSON.stringify(DEFAULTS));
    if (saved && typeof saved === "object") ORDER.forEach((id) => { if (saved[id]) PRACTICES[id].params.forEach((p) => { const x = Number(saved[id][p.key]); if (Number.isFinite(x)) base[id][p.key] = clamp(x, p.min, p.max); }); });
    return base;
  });
  const [studied, setStudied] = useState(() => { const s = store.get("agriverse.studied"); return s && typeof s === "object" ? s : {}; });
  const prefersReduced = useMedia("(prefers-reduced-motion: reduce)");
  const gl = useMemo(() => webglSupported(), []);
  useEffect(() => { store.set("agriverse.params", params); }, [params]);
  useEffect(() => { store.set("agriverse.studied", studied); }, [studied]);
  const select = useCallback((id) => { if (window.location.hash !== "#/" + id) window.location.hash = "#/" + id; setView(id); setDrawer(false); setPicker(false); }, []);
  const setParam = useCallback((id, k, val) => setParams((p) => ({ ...p, [id]: { ...p[id], [k]: val } })), []);
  const setPreset = useCallback((id, preset) => setParams((p) => ({ ...p, [id]: { ...p[id], ...PRACTICES[id].presets[preset] } })), []);
  const resetParams = useCallback((id) => setParams((p) => ({ ...p, [id]: { ...DEFAULTS[id] } })), []);
  const isPractice = ORDER.includes(view);
  const practice = isPractice ? PRACTICES[view] : null;
  const current = PAGES.find((n) => n[0] === view);
  const [picker, setPicker] = useState(false);
  useEffect(() => { document.title = "AGRIVERSE 3D — " + (practice ? practice.name : current ? current[1] : "Home"); }, [current, practice]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="agr-root agr-bg flex h-screen w-full flex-col overflow-hidden" style={{ minHeight: 560 }}>
        <header className="z-40 flex shrink-0 items-center gap-2 border-b-2 border-ink bg-bg px-3 py-2 sm:px-5">
          <button type="button" onClick={() => setDrawer((d) => !d)} aria-label="Menu" aria-expanded={drawer} className="rounded-full border-2 border-ink p-1.5 md:hidden">{drawer ? <X size={17} /> : <Menu size={17} />}</button>
          <button type="button" onClick={() => select("overview")} className="flex items-center gap-2" aria-label="AGRIVERSE 3D home">
            <span className="agr-wobble flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-acc text-accink"><Sprout size={19} /></span>
            <span className="leading-none"><span className="agr-serif block text-lg font-extrabold">AGRIVERSE 3D</span><span className="agr-hand hidden text-base text-muted sm:block">by Kovid Dutt Sharma</span></span>
          </button>
          <nav className="ml-6 hidden gap-1 md:flex" aria-label="Main">
            {PAGES.map(([k, l]) => <button key={k} type="button" aria-current={view === k ? "page" : undefined} onClick={() => select(k)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${view === k ? "bg-ink text-bg" : "hover:underline hover:decoration-wavy hover:underline-offset-4"}`}>{l}</button>)}
          </nav>
          <div className="ml-auto flex items-center gap-1.5" role="group" aria-label="Colour theme">
            {themes.map((t) => <button key={t.id} type="button" title={t.name} aria-label={t.name + " theme"} aria-pressed={themeId === t.id} onClick={() => setTheme(t.id)} className={`h-7 w-7 rounded-full border-2 border-ink transition hover:scale-110 ${themeId === t.id ? "scale-110 shadow-[3px_3px_0_var(--shadow)]" : ""}`} style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)` }} />)}
          </div>
        </header>
        {drawer && (
          <div className="agr-scroll fixed inset-x-0 bottom-0 top-[58px] z-30 overflow-y-auto bg-bg p-4 md:hidden">
            <div className="mb-4 flex flex-wrap gap-2">{PAGES.map(([k, l]) => <button key={k} type="button" onClick={() => select(k)} className="agr-btn">{l}</button>)}</div>
            <ModelList view={view} onSelect={select} studied={studied} />
          </div>
        )}
        <div className="flex min-h-0 flex-1">
          {isPractice && <aside className="agr-scroll hidden w-60 shrink-0 overflow-y-auto border-r-2 border-ink bg-bg2 p-3 lg:block" aria-label="Models"><ModelList view={view} onSelect={select} studied={studied} /></aside>}
          <main className="flex min-w-0 flex-1 flex-col">
            {isPractice && (
              <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-1.5">
                <button type="button" onClick={() => setPicker((p) => !p)} aria-expanded={picker} className="agr-serif flex items-center gap-1.5 text-lg font-bold lg:pointer-events-none">{practice.name}<ChevronDown size={16} className="lg:hidden" /></button>
                <div className="ml-auto flex gap-1 rounded-full border-2 border-ink p-0.5" role="group" aria-label="Display mode">
                  {[["standard", "Standard", Layers], ["scientific", "Scientific", FlaskConical], ["presentation", "Present", Presentation]].map(([k, l, Icon]) => (
                    <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} title={l + " mode"} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${mode === k ? "bg-ink text-bg" : ""}`}><Icon size={13} /><span className="hidden sm:inline">{l}</span></button>))}
                </div>
                {picker && <div className="agr-scroll max-h-64 w-full overflow-y-auto lg:hidden"><ModelList view={view} onSelect={select} studied={studied} /></div>}
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
              <ErrorBoundary resetKey={view}>
                <motion.div key={view} className="h-full min-h-full" initial={{ opacity: 0, y: prefersReduced ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                  {!isPractice && !["models", "compare", "glossary", "about"].includes(view) && <Landing onSelect={select} studied={studied} reduced={prefersReduced} gl={gl} />}
                  {isPractice && (
                    <PracticeViewer practice={practice} values={params[view]} mode={mode} setMode={setMode} reduced={prefersReduced}
                      onChange={(k, v) => setParam(view, k, v)} onPreset={(p) => setPreset(view, p)} onReset={() => resetParams(view)}
                      studied={!!studied[view]} onToggleStudied={() => setStudied((s) => ({ ...s, [view]: !s[view] }))} />
                  )}
                  {view === "models" && <Library onSelect={select} studied={studied} />}
                  {view === "about" && <About onSelect={select} />}
                  {view === "compare" && <ComparisonDashboard reduced={prefersReduced} />}
                  {view === "glossary" && <Glossary />}
                </motion.div>
              </ErrorBoundary>
            </div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
