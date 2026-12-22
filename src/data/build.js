import { S, paramStatus, METRIC_DEFS } from "./core.js";

/**
 * Compact authoring format for the model library. `defineModel` expands one spec into the runtime shape used by
 * the viewer, information panel, comparison page and dashboard.
 *
 * param: { key,label,unit,min,max,step,def,range:[lo,hi],tip, g:{below,within,above} }  (g = guidance sentences per status)
 * metrics: array of 10 ordinal scores 1–5 in METRIC_DEFS order, or null for concept demos that are not production systems.
 */
export function defineModel(spec) {
  const sections = [
    S("Overview and Definition", [spec.intro]),
    S("Scientific Principles", spec.principles, "ul"),
    S("How It Works", spec.how, "ol"),
    S("Important Components", spec.parts.map(([n, d]) => `${n}: ${d}`), "ul"),
    S("Practical Applications", spec.uses, "ul"),
    S("Indian Agricultural Context", [spec.india]),
    S("Limitations and Challenges", spec.limits, "ul"),
    S("Future Research Opportunities", [spec.future]),
  ];
  const params = spec.params.map((p) => ({ ...p, range: p.range || [p.min, p.max] }));
  const guide = (v) => {
    const g = [];
    params.forEach((p) => {
      if (!p.g) return;
      const st = paramStatus(p, v[p.key]).key;
      const key = st === "monitor" ? (v[p.key] < p.range[0] ? "below" : "above") : st;
      if (p.g[key]) g.push(p.g[key]);
    });
    return g;
  };
  const metrics = spec.metrics ? Object.fromEntries(METRIC_DEFS.map(([k], i) => [k, spec.metrics[i]])) : {};
  return {
    selects: [], hotspots: [], legend: [], facts: [], extent: 9, ...spec,
    comparable: !!spec.metrics, sections, params, guide, metrics,
    assumptions: spec.assumptions || "Educational estimates only. Suggested ranges are illustrative teaching values, not production recommendations; the simulation is not a validated predictive model.",
  };
}
