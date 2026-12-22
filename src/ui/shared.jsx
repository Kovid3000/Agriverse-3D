import { Leaf, FlaskConical, Zap } from "lucide-react";
import { Droplet, Wheat, Waves, CloudRain, Sun, Fish, Bird, Bug, Flower2, Apple, Cherry, Carrot, Tractor, Mountain, Gauge, Home, Thermometer, TreePine, Trees, Milk, Beef, Egg, Satellite, Shovel, Warehouse, Waypoints, Worm, Activity, Package } from "lucide-react";
import { Fragment, useState, useEffect, useLayoutEffect, useMemo, useRef, Component } from "react";
import { createPortal } from "react-dom";

import { motion, AnimatePresence, animate } from "framer-motion";
import { Layers, Droplets, Wind, Sprout, Recycle, BarChart3, RotateCcw, Tag, ChevronDown, Info, Cpu, SlidersHorizontal } from "lucide-react";

import { clamp } from "../lib/utils.js";
import { GLOSS_LOOKUP, GLOSS_RE, resolveTerm } from "../data/glossary.js";
import { GLOBAL_ASSUMPTIONS, METRIC_DEFS, PRESET_LABELS, SCORE_WORDS, paramStatus } from "../data/core.js";

export const ICONS = { Layers, Droplets, Droplet, Wind, Sprout, Recycle, Wheat, Leaf, Waves, CloudRain, Sun, Fish, Bird, Bug, Flower2, Apple, Cherry, Carrot, Tractor, Mountain, Gauge, Cpu, Home, Thermometer, TreePine, Trees, Milk, Beef, Egg, FlaskConical, Satellite, Shovel, Warehouse, Waypoints, Worm, Activity, Zap, Package };

export function Glass({ className = "", children, as: Tag = "div", ...rest }) {
  return (
    <Tag className={`bg-surface backdrop-blur-xl border-2 border-ink rounded-2xl shadow-[4px_4px_0_var(--shadow)] ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** Hover/focus tooltip for scientific terms, rendered in a portal so scrolling panels never clip it. */
export function Term({ name, children }) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  const id = useRef("tt" + Math.random().toString(36).slice(2, 8)).current;
  const desc = GLOSS_LOOKUP[name];
  const show = () => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({ x: clamp(r.left + r.width / 2, 150, window.innerWidth - 150), y: r.top, below: r.top < 150, bottom: r.bottom });
  };
  const hide = () => setPos(null);
  useEffect(() => {
    if (!pos) return undefined;
    const h = () => setPos(null);
    window.addEventListener("scroll", h, true);
    return () => window.removeEventListener("scroll", h, true);
  }, [pos]);
  if (!desc) return <>{children}</>;
  return (
    <>
      <span ref={ref} tabIndex={0} aria-describedby={pos ? id : undefined} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}
        onKeyDown={(e) => e.key === "Escape" && hide()}
        className="cursor-help border-b border-dotted border-acc/70 text-acc">
        {children}
      </span>
      {pos && createPortal(
        <div id={id} role="tooltip" style={{ position: "fixed", left: pos.x, top: pos.below ? pos.bottom + 8 : pos.y - 8, transform: pos.below ? "translateX(-50%)" : "translate(-50%,-100%)", zIndex: 9999, maxWidth: 280 }}
          className="pointer-events-none rounded-xl border border-acc/30 bg-bg/95 px-3 py-2 text-xs leading-relaxed text-ink shadow-2xl">
          <div className="mb-0.5 font-semibold text-acc">{name}</div>{desc}
        </div>, document.body)}
    </>
  );
}
/** Wraps the first occurrence of each glossary term in a Term tooltip. */
export function RichText({ text }) {
  const nodes = useMemo(() => {
    const seen = new Set();
    return String(text).split(GLOSS_RE).map((piece, i) => {
      if (i % 2 === 1) {
        const term = resolveTerm(piece);
        if (term && !seen.has(term)) { seen.add(term); return <Term key={i} name={term}>{piece}</Term>; }
      }
      return <Fragment key={i}>{piece}</Fragment>;
    });
  }, [text]);
  return <>{nodes}</>;
}

export function StatusBadge({ status }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ color: status.color, background: status.color + "1f", border: `1px solid ${status.color}55` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.color }} aria-hidden="true" />{status.label}
    </span>
  );
}

export function AnimatedNumber({ value, decimals = 0, reduced }) {
  const ref = useRef(null);
  const prev = useRef(Number(value) || 0);
  useLayoutEffect(() => {
    const node = ref.current;
    const to = Number(value) || 0;
    if (!node) return undefined;
    if (reduced) { node.textContent = to.toFixed(decimals); prev.current = to; return undefined; }
    const ctl = animate(prev.current, to, { duration: 0.6, ease: "easeOut", onUpdate: (v) => { node.textContent = v.toFixed(decimals); } });
    prev.current = to;
    return () => ctl.stop();
  }, [value, decimals, reduced]);
  return <span ref={ref} />;
}

export function ParamSlider({ param, value, onChange, accent, compact = false }) {
  const pct = ((value - param.min) / (param.max - param.min)) * 100;
  const status = paramStatus(param, value);
  const id = "sl-" + param.key;
  const decimals = param.step < 1 ? 1 : 0;
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-ink">{param.label}</label>
        <span className="agr-mono shrink-0 text-sm font-semibold" style={{ color: accent }}>{Number(value).toFixed(decimals)} <span className="text-[11px] font-normal text-muted">{param.unit}</span></span>
      </div>
      <input id={id} type="range" className="agr-range" min={param.min} max={param.max} step={param.step} value={value}
        style={{ "--a": accent, "--p": pct + "%" }}
        aria-valuetext={`${Number(value).toFixed(decimals)} ${param.unit}, ${status.label}`}
        onChange={(e) => onChange(param.key, parseFloat(e.target.value))} />
      <div className="mt-1 flex justify-between text-[10px] text-muted agr-mono"><span>{param.min}</span><span>{param.max} {param.unit}</span></div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
        <StatusBadge status={status} />
        <span className="text-[10px] text-muted agr-mono">suggested {param.range[0]}–{param.range[1]}</span>
      </div>
      {!compact && <p className="mt-1.5 text-[11px] leading-snug text-muted">{param.tip}</p>}
    </div>
  );
}

export function Accordion({ title, index, open, onToggle, accent, children }) {
  const panelId = `acc-panel-${index}`;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId}
        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-ink/5">
        <span className="agr-mono flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold" style={{ background: accent + "26", color: accent }}>{String(index + 1).padStart(2, "0")}</span>
        <span className="flex-1 text-sm font-semibold text-ink">{title}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}><ChevronDown size={16} className="text-muted" /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={panelId} role="region" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="px-3.5 pb-3.5 pt-0.5 text-[13px] leading-relaxed text-ink/80">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SectionBody({ section }) {
  if (section.kind === "ul") return <ul className="list-disc space-y-1.5 pl-4 marker:text-acc">{section.items.map((t, i) => <li key={i}><RichText text={t} /></li>)}</ul>;
  if (section.kind === "ol") return <ol className="list-decimal space-y-1.5 pl-4 marker:text-acc">{section.items.map((t, i) => <li key={i}><RichText text={t} /></li>)}</ol>;
  return <div className="space-y-2">{section.items.map((t, i) => <p key={i}><RichText text={t} /></p>)}</div>;
}

export class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidUpdate(prev) { if (this.state.err && prev.resetKey !== this.props.resetKey) this.setState({ err: null }); }
  render() {
    if (this.state.err) return this.props.fallback || <div className="p-6 text-sm text-[#c2412d]">Something went wrong in this view. Try selecting another practice.</div>;
    return this.props.children;
  }
}

/** Slider panel + presets + derived indicators + educational guidance for one practice. */
export function ParameterControls({ practice, values, onChange, onPreset, onReset, onPart, reduced }) {
  const derived = useMemo(() => practice.derived(values), [practice, values]);
  const guide = useMemo(() => practice.guide(values), [practice, values]);
  return (
    <div className="space-y-4">
      {(practice.selects || []).map((sel) => (
        <div key={sel.key}>
          <div className="mb-1.5 text-sm font-semibold">{sel.label}</div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={sel.label}>
            {sel.options.map(([val, label]) => (
              <button key={val} type="button" aria-pressed={values[sel.key] === val} onClick={() => onChange(sel.key, val)}
                className={`rounded-full border-2 border-ink px-3 py-1 text-xs font-bold transition ${values[sel.key] === val ? "bg-acc text-accink" : "bg-surface"}`}>{label}</button>
            ))}
          </div>
        </div>
      ))}
      {onPart && practice.hotspots?.length > 0 && (
        <div>
          <div className="mb-1.5 text-sm font-semibold">Explore the parts</div>
          <div className="flex flex-wrap gap-1.5">
            {practice.hotspots.map((h, i) => (
              <button key={h.id} type="button" onClick={() => onPart(h)} className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs hover:border-ink"><b style={{ color: practice.accent }}>{i + 1}</b> {h.title}</button>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal size={15} style={{ color: practice.accent }} />Simulation Presets</h3>
          <button type="button" onClick={onReset} className="flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs text-ink transition hover:bg-ink/10">
            <RotateCcw size={12} />Reset Parameters
          </button>
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {Object.keys(PRESET_LABELS).map((k) => (
            <button key={k} type="button" onClick={() => onPreset(k)} className="rounded-lg border border-line bg-ink/5 px-2 py-2 text-xs font-medium transition hover:border-line hover:bg-ink/10" style={{ color: practice.accent }}>
              {PRESET_LABELS[k]}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-muted">Presets are illustrative teaching configurations, not universal production recommendations.</p>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {practice.params.map((p) => <ParamSlider key={p.key} param={p} value={values[p.key]} onChange={onChange} accent={practice.accent} />)}
      </div>
      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Cpu size={15} style={{ color: practice.accent }} />Derived Indicators</h3>
        <div className="space-y-1.5">
          {derived.map((d) => (
            <div key={d.label} className="rounded-lg border border-line bg-surface px-3 py-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-muted"><RichText text={d.label} /></span>
                <span className="agr-mono text-sm font-semibold" style={{ color: practice.accent }}>
                  {typeof d.value === "number" || /^[\d.]+$/.test(String(d.value)) ? <AnimatedNumber value={parseFloat(d.value)} decimals={String(d.value).includes(".") ? String(d.value).split(".")[1].length : 0} reduced={reduced} /> : d.value}{" "}
                  <span className="text-[10px] font-normal text-muted">{d.unit}</span>
                </span>
              </div>
              <p className="text-[10px] leading-snug text-faint">{d.note}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl border p-3" style={{ borderColor: practice.accent + "44", background: practice.accent + "0f" }}>
        <h3 className="mb-1.5 flex items-center gap-2 text-sm font-semibold"><Info size={15} style={{ color: practice.accent }} />Scientific Guidance</h3>
        <ul className="space-y-1.5 text-[12px] leading-relaxed text-ink/80">
          {guide.map((g, i) => <li key={i}>{g}</li>)}
        </ul>
        <p className="mt-2 text-[10px] leading-snug text-muted">Ideal values depend on crop, cultivar, growth stage and environment. These simplified controls are not a validated predictive crop-growth model.</p>
      </div>
    </div>
  );
}

export function MetricsPanel({ practice, reduced }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><BarChart3 size={15} style={{ color: practice.accent }} />Scientific Metrics (qualitative)</h3>
      <div className="space-y-2">
        {METRIC_DEFS.map(([k, label, dir]) => {
          const s = practice.metrics[k];
          return (
            <div key={k}>
              <div className="flex justify-between text-[11px]"><span>{label}</span><span className="text-muted">{SCORE_WORDS[s]}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10" role="img" aria-label={`${label}: ${SCORE_WORDS[s]} (${dir})`}>
                <motion.div initial={reduced ? false : { width: 0 }} animate={{ width: (s / 5) * 100 + "%" }} transition={{ duration: 0.7 }} className="h-full rounded-full" style={{ background: practice.accent }} />
              </div>
              <div className="text-[9px] text-faint">{dir}</div>
            </div>
          );
        })}
      </div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-3 flex w-full items-center justify-between rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:bg-ink/5">
        Data Assumptions <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-2 space-y-2 rounded-lg bg-surface p-3 text-[11px] leading-relaxed text-ink/80">
          <p>{practice.assumptions}</p>
          {Object.entries(practice.metricNotes).map(([k, t]) => <p key={k}><b className="text-ink">{METRIC_DEFS.find((m) => m[0] === k)?.[1]}:</b> {t}</p>)}
          <ul className="list-disc space-y-1 pl-4 text-muted">{GLOBAL_ASSUMPTIONS.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
