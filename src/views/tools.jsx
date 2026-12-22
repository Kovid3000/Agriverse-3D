import { useState, useMemo } from "react";

import { motion, AnimatePresence, animate } from "framer-motion";
import { X, Check, Search, Info } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";

import { GLOSSARY } from "../data/glossary.js";
import { GLOBAL_ASSUMPTIONS, METRIC_DEFS, SCORE_WORDS } from "../data/core.js";
import { COMPARABLE, PRACTICES } from "../data/registry.js";
import { Glass } from "../ui/shared.jsx";

function compareConclusion(sel) {
  if (sel.length < 2) return "Select at least two practices to see a comparative conclusion.";
  const P = sel.map((id) => PRACTICES[id]);
  const best = (k, hi = true) => { const m = hi ? Math.max(...P.map((p) => p.metrics[k])) : Math.min(...P.map((p) => p.metrics[k])); const w = P.filter((p) => p.metrics[k] === m); return w.length === P.length ? null : w.map((p) => p.name).join(" and "); };
  const parts = [];
  const w = best("water"); if (w) parts.push(`${w} show${w.includes(" and ") ? "" : "s"} the highest relative water efficiency in this teaching comparison`);
  const e = best("energy", false); if (e) parts.push(`${e} depend${e.includes(" and ") ? "" : "s"} least on external energy`);
  const c = best("capital", false); if (c) parts.push(`${c} need${c.includes(" and ") ? "" : "s"} the lowest relative capital`);
  const u = best("urban"), r = best("rural");
  if (u) parts.push(`${u} suit${u.includes(" and ") ? "" : "s"} urban settings best`);
  if (r) parts.push(`${r} suit${r.includes(" and ") ? "" : "s"} rural farms best`);
  const text = parts.length ? parts.join("; ") + "." : "The selected systems are rated similarly on the main criteria; differences lie in crop range and management detail.";
  return `${text} No single practice is "best": the right choice depends on crop, climate, capital, energy supply, skills and market. These are qualitative ratings, not measured results.`;
}
export function ComparisonDashboard({ reduced }) {
  const [sel, setSel] = useState(["vertical", "hydroponics", "organic"]);
  const [chart, setChart] = useState("bar");
  const toggle = (id) => setSel((s) => (s.includes(id) ? (s.length > 2 ? s.filter((x) => x !== id) : s) : [...s, id]));
  const data = useMemo(() => METRIC_DEFS.map(([k, label]) => ({ metric: label, ...Object.fromEntries(sel.map((id) => [PRACTICES[id].name, PRACTICES[id].metrics[k]])) })), [sel]);
  const tick = { fill: "var(--muted)", fontSize: 11 };
  return (
    <div className="agr-scroll h-full overflow-y-auto overflow-x-hidden p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <div>
          <h1 className="agr-serif text-3xl font-bold">Comparative Analysis</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">Compare practices on ordinal 1–5 teaching ratings. Criteria use different units, so they are shown side by side and never summed into a single score.</p>
        </div>
        <Glass className="p-3">
          <div className="mb-2 text-xs font-semibold text-muted">Select two or more practices (minimum two)</div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Practices to compare">
            {COMPARABLE.map((id) => { const on = sel.includes(id), p = PRACTICES[id]; return (
              <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)} className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition" style={on ? { background: p.accent, color: "#fff", borderColor: p.accent } : { borderColor: "var(--line)", color: "inherit" }}>
                {on && <Check size={12} />}{p.name}</button>); })}
          </div>
        </Glass>
        <Glass className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Qualitative rating (1 = very low, 5 = very high)</h2>
            <div className="flex gap-1 rounded-lg bg-ink/10 p-1" role="tablist">
              {[["bar", "Grouped bars"], ["radar", "Radar"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={chart === k} onClick={() => setChart(k)} className={`rounded-md px-3 py-1 text-xs font-semibold ${chart === k ? "bg-acc text-accink" : "text-muted"}`}>{l}</button>)}
            </div>
          </div>
          <div className="h-[22rem] w-full sm:h-[26rem]" role="img" aria-label="Comparison chart of selected practices; the table below has the same data">
            <ResponsiveContainer width="100%" height="100%">
              {chart === "bar" ? (
                <BarChart data={data} margin={{ top: 5, right: 10, left: -18, bottom: 70 }}>
                  <CartesianGrid stroke="rgba(128,128,128,.08)" vertical={false} />
                  <XAxis dataKey="metric" tick={tick} interval={0} angle={-35} textAnchor="end" height={80} />
                  <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={tick} />
                  <RTooltip contentStyle={{ background: "var(--surface)", border: "2px solid var(--ink)", color: "var(--ink)", borderRadius: 10, fontSize: 12 }} formatter={(v) => `${v} — ${SCORE_WORDS[v]}`} cursor={{ fill: "rgba(128,128,128,.05)" }} />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 12 }} />
                  {sel.map((id) => <Bar key={id} dataKey={PRACTICES[id].name} fill={PRACTICES[id].accent} radius={[4, 4, 0, 0]} isAnimationActive={!reduced} />)}
                </BarChart>
              ) : (
                <RadarChart data={data} outerRadius="68%">
                  <PolarGrid stroke="rgba(128,128,128,.15)" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: "currentColor", fontSize: 10 }} />
                  <PolarRadiusAxis domain={[0, 5]} tick={{ fill: "#7F918A", fontSize: 9 }} axisLine={false} />
                  {sel.map((id) => <Radar key={id} name={PRACTICES[id].name} dataKey={PRACTICES[id].name} stroke={PRACTICES[id].accent} fill={PRACTICES[id].accent} fillOpacity={0.18} isAnimationActive={!reduced} />)}
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <RTooltip contentStyle={{ background: "var(--surface)", border: "2px solid var(--ink)", color: "var(--ink)", borderRadius: 10, fontSize: 12 }} />
                </RadarChart>
              )}
            </ResponsiveContainer>
          </div>
        </Glass>
        <Glass className="p-4">
          <h2 className="mb-2 text-sm font-semibold">Comparison table</h2>
          <div className="agr-scroll overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-xs">
              <thead><tr className="text-muted"><th className="py-2 pr-3 font-medium">Criterion</th>{sel.map((id) => <th key={id} className="px-2 py-2 font-semibold" style={{ color: PRACTICES[id].accent }}>{PRACTICES[id].name}</th>)}</tr></thead>
              <tbody>{METRIC_DEFS.map(([k, label, dir]) => (
                <tr key={k} className="border-t border-line"><td className="py-2 pr-3"><div className="font-medium">{label}</div><div className="text-[10px] text-faint">{dir}</div></td>
                  {sel.map((id) => <td key={id} className="px-2 py-2 text-ink/80">{SCORE_WORDS[PRACTICES[id].metrics[k]]}</td>)}</tr>))}</tbody>
            </table>
          </div>
        </Glass>
        <Glass className="border-acc/30 p-4">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-acc"><Info size={15} />Comparative conclusion</h2>
          <p className="text-sm leading-relaxed text-ink/80">{compareConclusion(sel)}</p>
        </Glass>
        <Glass className="p-4">
          <h2 className="mb-2 text-sm font-semibold">Explanatory notes and data assumptions</h2>
          <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted">{GLOBAL_ASSUMPTIONS.map((t, i) => <li key={i}>{t}</li>)}
            {sel.map((id) => <li key={id}><b style={{ color: PRACTICES[id].accent }}>{PRACTICES[id].name}:</b> {PRACTICES[id].assumptions}</li>)}</ul>
        </Glass>
      </div>
    </div>
  );
}

/* ---------------------------- GLOSSARY ---------------------------- */
export function Glossary() {
  const [q, setQ] = useState("");
  const [letter, setLetter] = useState("All");
  const sorted = useMemo(() => [...GLOSSARY].sort((a, b) => a[0].localeCompare(b[0])), []);
  const letters = useMemo(() => [...new Set(sorted.map(([t]) => t[0].toUpperCase()))], [sorted]);
  const items = sorted.filter(([t, d]) => (letter === "All" || t[0].toUpperCase() === letter) && (!q.trim() || (t + " " + d).toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <div className="agr-scroll h-full overflow-y-auto overflow-x-hidden p-4 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-4">
        <div><h1 className="agr-serif text-3xl font-bold">Agricultural Glossary</h1><p className="mt-1 text-sm text-muted">{GLOSSARY.length} terms from agronomy, soil science, plant physiology and agricultural engineering.</p></div>
        <Glass className="p-3">
          <label htmlFor="gl-search" className="sr-only">Search glossary</label>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-ink/10 px-3">
            <Search size={16} className="text-muted" />
            <input id="gl-search" type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms or definitions…" className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-faint" />
            {q && <button type="button" aria-label="Clear search" onClick={() => setQ("")}><X size={14} /></button>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Filter by letter">
            {["All", ...letters].map((l) => <button key={l} type="button" aria-pressed={letter === l} onClick={() => setLetter(l)} className={`min-w-8 rounded-md px-2 py-1 text-xs font-semibold ${letter === l ? "bg-acc text-accink" : "bg-ink/5 text-ink/80 hover:bg-ink/10"}`}>{l}</button>)}
          </div>
        </Glass>
        <div aria-live="polite" className="text-xs text-muted">{items.length} term{items.length === 1 ? "" : "s"} shown</div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {items.map(([t, d]) => (
              <motion.div key={t} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Glass className="h-full p-3.5"><div className="agr-serif text-base font-bold text-acc">{t}</div><p className="mt-1 text-[13px] leading-relaxed text-ink/80">{d}</p></Glass>
              </motion.div>))}
          </AnimatePresence>
        </div>
        {items.length === 0 && <Glass className="p-6 text-center text-sm text-muted">No matching terms. Try a different search or letter.</Glass>}
      </div>
    </div>
  );
}
