import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Droplets, Sun, RotateCcw } from "lucide-react";
import { CATEGORIES, FEATURED, ORDER, PRACTICES, catOf } from "../data/registry.js";
import { GLOSSARY } from "../data/glossary.js";
import { ICONS } from "../ui/shared.jsx";
import { NoWebGL, SceneCanvas } from "./viewer.jsx";
import { DEFAULTS } from "../data/registry.js";

const reveal = { initial: { opacity: 0, y: 34 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.5 } };
const Mark = ({ children }) => (
  <span className="agr-mark">{children}<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 10 C40 2, 70 13, 110 7 S170 3, 197 8" /></svg></span>
);
const H2 = ({ note, children }) => (
  <motion.div {...reveal} className="mb-8">
    <p className="agr-hand text-2xl" style={{ color: "var(--acc-2)" }}>{note}</p>
    <h2 className="agr-serif text-3xl font-extrabold sm:text-5xl">{children}</h2>
  </motion.div>
);

export function ModelCard({ id, onSelect, studied }) {
  const p = PRACTICES[id], Icon = ICONS[p.icon] || ICONS.Sprout;
  return (
    <button type="button" onClick={() => onSelect(id)} className="agr-box agr-lift group flex h-full flex-col overflow-hidden text-left">
      <span className="relative flex h-28 items-center justify-center overflow-hidden border-b-2 border-ink" style={{ background: p.accent }}>
        <svg className="absolute inset-x-0 bottom-0 h-14 w-full opacity-30" viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 Q50 5 100 28 T200 20 V50 H0Z" fill="#fff" /><path d="M0 42 Q60 22 120 40 T200 34 V50 H0Z" fill="#1F2A1E" /></svg>
        <Icon size={46} strokeWidth={1.6} color="#fff" className="agr-wobble relative" />
        {studied?.[id] && <span className="agr-sticker absolute right-2 top-2">studied ✓</span>}
      </span>
      <span className="flex flex-1 flex-col p-4">
        <span className="agr-serif text-lg font-bold">{p.name}</span>
        <span className="mt-1 flex-1 text-sm text-muted">{p.tagline}</span>
        <span className="mt-3 flex items-center gap-1 text-sm font-bold" style={{ color: p.accent }}>Open the 3D model <ArrowRight size={15} className="transition group-hover:translate-x-1.5" /></span>
      </span>
    </button>
  );
}

function HeroShowcase({ reduced, gl, onSelect }) {
  const [id, setId] = useState("organic");
  const p = PRACTICES[id];
  const ui = useMemo(() => ({ autoRotate: !reduced, paused: false, labels: false, scientific: false, cutaway: false, soilProfile: false, reduced, hot: null, setHot: () => {}, noPins: true }), [reduced]);
  return (
    <div className="agr-box agr-tape agr-hero relative p-2.5" style={{ rotate: "1deg" }}>
      <div className="relative h-[300px] overflow-hidden rounded-xl border-2 border-ink sm:h-[420px]">
        {gl ? <SceneCanvas practiceId={id} values={DEFAULTS[id]} ui={ui} resetKey={id} dpr={[1, 1.4]} /> : <NoWebGL practice={p} />}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {FEATURED.map((f) => (
          <button key={f} type="button" aria-pressed={f === id} onClick={() => setId(f)} className="rounded-full border-2 border-ink px-3 py-1 text-xs font-bold" style={f === id ? { background: PRACTICES[f].accent, color: "#fff" } : undefined}>{PRACTICES[f].name.replace(" System", "")}</button>
        ))}
        <button type="button" onClick={() => onSelect(id)} className="ml-auto flex items-center gap-1 text-sm font-bold underline decoration-2 underline-offset-4">Step inside {p.name.split(" ")[0]} <ArrowRight size={14} /></button>
      </div>
      <span className="agr-hand agr-float absolute -left-3 -top-8 text-2xl" style={{ color: "var(--acc-2)" }}>drag it around! ↴</span>
    </div>
  );
}

/** A small hands-on toy: keep a seedling happy by balancing water and sun. */
function GrowToy() {
  const [water, setWater] = useState(35), [sun, setSun] = useState(40);
  const fit = (x) => Math.max(0, 1 - Math.abs(x - 62) / 55);
  const h = Math.round(Math.min(fit(water), fit(sun)) * 100);
  const msg = water > 85 ? "Glug! The roots can't breathe in waterlogged soil." : water < 30 ? "Thirsty… the leaves are drooping." : sun > 88 ? "Too harsh. It's scorching." : sun < 30 ? "Reaching for light, pale and leggy." : h > 80 ? "Happy plant! You found the sweet spot." : "Getting there. Nudge the sliders.";
  const s = 0.35 + h / 150, droop = water < 30 ? 28 : 0, col = sun > 88 ? "#B7771B" : sun < 30 ? "#A7BF6A" : "#3E8E52";
  return (
    <motion.div {...reveal} className="agr-box grid gap-6 p-5 md:grid-cols-2">
      <svg viewBox="0 0 240 220" className="w-full rounded-xl border-2 border-ink" style={{ background: "#CDE9F2" }} role="img" aria-label={`Seedling health ${h} percent`}>
        <circle cx="196" cy="40" r={10 + sun / 6} fill="#F2B134" />
        <rect y="180" width="240" height="40" fill={water > 85 ? "#4A6A7A" : water < 30 ? "#B58A5A" : "#6B4A30"} />
        <path d="M82 180 h76 l-8 34 h-60z" fill="#C4603A" stroke="#1F2A1E" strokeWidth="2" />
        <g style={{ transform: `translate(120px,180px) scale(${s})`, transition: "transform .5s cubic-bezier(.3,1.6,.5,1)" }} fill={col} stroke="#1F2A1E" strokeWidth="1.5">
          <path d="M-3 0 Q4 -50 -1 -110 L4 -110 Q10 -50 4 0Z" />
          {[[-1, -35, -1], [2, -60, 1], [0, -86, -1], [2, -108, 1]].map(([x, y, d], i) => (
            <g key={i} style={{ transform: `translate(${x}px,${y}px) rotate(${d * (-18 + droop)}deg)`, transition: "transform .5s" }}><path d={`M0 0 Q${d * 25} -22 ${d * 52} 0 Q${d * 25} 16 0 0Z`} /></g>
          ))}
          {h > 80 && <g transform="translate(1,-118)"><circle r="13" fill="#E4572E" /><circle r="5" fill="#F2B134" /></g>}
        </g>
      </svg>
      <div className="flex flex-col justify-center gap-4">
        <p className="agr-hand text-3xl" aria-live="polite">{msg}</p>
        {[["Water", water, setWater, Droplets, "#1F7FBF"], ["Sunlight", sun, setSun, Sun, "#E4572E"]].map(([l, v, set, Icon, c]) => (
          <label key={l} className="block text-sm font-bold"><span className="mb-2 flex items-center gap-2"><Icon size={16} style={{ color: c }} />{l}<span className="agr-mono ml-auto">{v}</span></span>
            <input type="range" className="agr-range" min="0" max="100" value={v} onChange={(e) => set(+e.target.value)} style={{ "--a": c, "--p": v + "%" }} /></label>
        ))}
        <p className="text-xs text-faint">A playful illustration of one idea: growth is limited by whichever factor is furthest from its suitable range. Not a crop model.</p>
      </div>
    </motion.div>
  );
}

const QUIZ = [
  ["How much space do you have?", [["A room or rooftop", ["vertical", "aeroponics", "hydroponics", "mushroom"]], ["A small plot", ["organic", "fruitveg", "drip", "compost", "bee"]], ["A whole farm", ["ifs", "precision", "orchard", "dairy", "watershed"]]]],
  ["What's in short supply?", [["Water", ["aeroponics", "hydroponics", "drip", "rainwater"]], ["Money to start", ["organic", "compost", "zerotill", "mushroom", "vermi"]], ["Good soil", ["hydroponics", "vertical", "aeroponics"]]]],
  ["What sounds most fun?", [["Gadgets and sensors", ["vertical", "aeroponics", "precision", "autogreenhouse"]], ["Living soil", ["organic", "vermi", "soil", "zerotill"]], ["Animals in the mix", ["ifs", "aquaponics", "fish", "poultry", "dairy", "bee"]]]],
];
function Matcher({ onSelect }) {
  const [picks, setPicks] = useState([]);
  const step = picks.length;
  const best = useMemo(() => {
    const score = {};
    picks.forEach((ids) => ids.forEach((i) => { if (PRACTICES[i]) score[i] = (score[i] || 0) + 1; }));
    return Object.entries(score).sort((a, b) => b[1] - a[1])[0]?.[0];
  }, [picks]);
  return (
    <motion.div {...reveal} className="agr-box p-6 sm:p-8" style={{ background: "#2F6B3C", color: "#FFFDF6" }}>
      <p className="agr-hand text-2xl" style={{ color: "#F2B134" }}>{step < 3 ? `question ${step + 1} of 3` : "your starting point"}</p>
      {step < 3 ? (
        <>
          <h3 className="agr-serif mb-5 text-2xl font-bold sm:text-4xl">{QUIZ[step][0]}</h3>
          <div className="flex flex-wrap gap-3">{QUIZ[step][1].map(([l, ids]) => <button key={l} type="button" onClick={() => setPicks([...picks, ids])} className="agr-btn" style={{ background: "#FFFDF6", color: "#1F2A1E" }}>{l}</button>)}</div>
        </>
      ) : (
        <>
          <h3 className="agr-serif mb-1 text-3xl font-extrabold sm:text-5xl">{PRACTICES[best]?.name}</h3>
          <p className="mb-5 max-w-xl opacity-90">{PRACTICES[best]?.tagline}. A suggestion for what to explore first, not farming advice.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="agr-btn" style={{ background: "#F2B134", color: "#1F2A1E" }} onClick={() => onSelect(best)}>Take me there <ArrowRight size={16} /></button>
            <button type="button" className="agr-btn" style={{ background: "transparent", color: "#FFFDF6" }} onClick={() => setPicks([])}><RotateCcw size={15} />Again</button>
          </div>
        </>
      )}
    </motion.div>
  );
}

const FLIPS = [
  ["Can plants grow without soil?", "Yes. Soil is mainly a store of water, nutrients and anchorage. Supply those another way, plus oxygen at the roots, and many crops grow well.", "#1F7FBF"],
  ["Why do farmers grow legumes in rotation?", "Bacteria in legume root nodules fix nitrogen from the air, some of which benefits the soil and later crops.", "#4E8A2E"],
  ["Why do leaves look green?", "Chlorophyll absorbs mostly red and blue light and reflects or transmits more of the green.", "#B0479E"],
  ["What do bees do besides honey?", "They pollinate. Many fruit, vegetable and oilseed crops set better with visiting pollinators.", "#B7771B"],
];

export function Landing({ onSelect, studied, reduced, gl }) {
  const [cat, setCat] = useState("all");
  const [flip, setFlip] = useState({});
  const cats = CATEGORIES.filter((c) => c.ids.length);
  const list = cat === "all" ? ORDER : cats.find((c) => c.id === cat).ids;
  const done = ORDER.filter((i) => studied[i]).length;
  const words = [...ORDER.map((i) => PRACTICES[i].name), "Soil", "Water", "Seeds", "Pollinators"];
  return (
    <div className="agr-scroll h-full overflow-y-auto overflow-x-hidden">
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-8 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="agr-sticker">an interactive farm you can poke</span>
          <h1 className="agr-serif mt-5 text-4xl font-extrabold leading-[1.04] sm:text-6xl">Farming makes more sense when you can <Mark>play</Mark> with it.</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">Spin a greenhouse, starve a root of oxygen, turn up the rain. {ORDER.length} hands-on 3D models of how food is grown, with the science written in plain words.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" className="agr-btn agr-btn-main" onClick={() => onSelect("models")}>Explore the models <ArrowRight size={17} /></button>
            <button type="button" className="agr-btn" onClick={() => document.getElementById("toy")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" })}>Grow a seedling</button>
          </div>
          <p className="agr-hand mt-6 text-2xl text-muted">built with curiosity by Kovid Dutt Sharma</p>
        </motion.div>
        <HeroShowcase reduced={reduced} gl={gl} onSelect={onSelect} />
      </section>

      <div className="agr-marquee" aria-hidden="true"><div>{[0, 1].map((k) => <span key={k} className="flex shrink-0">{words.map((w) => <span key={w} className="agr-serif whitespace-nowrap px-5 py-3 text-xl font-bold">{w} <span style={{ color: "var(--acc-2)" }}>✿</span></span>)}</span>)}</div></div>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <H2 note="pick a patch">What would you like to <Mark>dig into?</Mark></H2>
        <div className="mb-7 flex flex-wrap gap-2">
          {[{ id: "all", short: "Everything", ids: ORDER }, ...cats].map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)} className={`rounded-full border-2 border-ink px-4 py-1.5 text-sm font-bold ${cat === c.id ? "bg-ink text-bg" : "bg-surface"}`}>{c.short} <span className="opacity-60">{c.ids.length}</span></button>)}
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((id, i) => <motion.div key={id} {...reveal} transition={{ delay: (i % 3) * 0.08 }} style={{ rotate: `${[-0.6, 0.5, -0.3][i % 3]}deg` }}><ModelCard id={id} onSelect={onSelect} studied={studied} /></motion.div>)}
        </div>
      </section>

      <section id="toy" className="mx-auto max-w-5xl px-4 pb-20 sm:px-8">
        <H2 note="try it yourself">Can you keep this one <Mark>alive?</Mark></H2>
        <GrowToy />
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-8">
        <H2 note="not sure where to start?">Find your <Mark>first field</Mark></H2>
        <Matcher onSelect={onSelect} />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-8">
        <H2 note="tap a card to flip it">Small questions, <Mark>good answers</Mark></H2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FLIPS.map(([q, a, c], i) => (
            <button key={q} type="button" className="agr-flip min-h-60" aria-pressed={!!flip[i]} onClick={() => setFlip({ ...flip, [i]: !flip[i] })}>
              <span>
                <span className="agr-box flex flex-col justify-between p-5" aria-hidden={!!flip[i]} style={{ background: c, color: "#fff" }}><span className="agr-serif text-2xl font-bold">{q}</span><span className="agr-hand text-xl">flip me →</span></span>
                <span className="agr-box p-5 text-base" aria-hidden={!flip[i]}>{a}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:px-8 md:grid-cols-3">
        {[["Your progress", `${done} of ${ORDER.length} models studied`, "Keep exploring", "models"], ["Compare side by side", "See trade-offs in water, land, cost and skill.", "Open comparison", "compare"], ["Words worth knowing", `${Object.keys(GLOSSARY).length} terms explained simply.`, "Open glossary", "glossary"]].map(([t, d, cta, to]) => (
          <motion.div key={t} {...reveal} className="agr-box p-6">
            <h3 className="agr-serif text-2xl font-bold">{t}</h3><p className="mt-2 text-muted">{d}</p>
            {to === "models" && <div className="mt-3 h-4 overflow-hidden rounded-full border-2 border-ink"><div className="h-full bg-acc transition-all" style={{ width: (done / ORDER.length) * 100 + "%" }} /></div>}
            <button type="button" className="agr-btn mt-5" onClick={() => onSelect(to)}>{cta}</button>
          </motion.div>
        ))}
      </section>
      <Footer onSelect={onSelect} />
    </div>
  );
}

export function Footer({ onSelect }) {
  return (
    <footer className="border-t-2 border-ink px-4 py-10 sm:px-8" style={{ background: "#1F2A1E", color: "#F6F1E4" }}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6">
        <div><div className="agr-serif text-3xl font-extrabold">AGRIVERSE 3D</div><p className="mt-1 max-w-md text-sm opacity-80">An educational project about modern agriculture and learning by doing. Values shown are teaching illustrations, not farm recommendations.</p></div>
        <div className="text-right"><button type="button" onClick={() => onSelect("about")} className="text-sm font-bold underline underline-offset-4">About the creator</button><p className="agr-hand mt-2 text-2xl" style={{ color: "#F2B134" }}>Designed &amp; Developed by Kovid Dutt Sharma</p></div>
      </div>
    </footer>
  );
}

export function Library({ onSelect, studied }) {
  const [q, setQ] = useState("");
  const match = (id) => (PRACTICES[id].name + PRACTICES[id].tagline + catOf(id).name).toLowerCase().includes(q.toLowerCase());
  const groups = CATEGORIES.map((c) => ({ ...c, list: c.ids.filter(match) })).filter((c) => c.list.length);
  return (
    <div className="agr-scroll h-full overflow-y-auto">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <h1 className="agr-serif text-4xl font-extrabold sm:text-5xl">The model <Mark>library</Mark></h1>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: water, roots, bees…" aria-label="Search models" className="agr-box mt-6 w-full max-w-md bg-surface px-5 py-3 outline-none" />
        {!groups.length && <p className="agr-hand mt-10 text-3xl">Nothing growing under that name yet.</p>}
        {groups.map((c) => (
          <section key={c.id} className="mt-10">
            <h2 className="agr-serif text-2xl font-bold">{c.name}</h2><p className="mb-5 text-muted">{c.blurb}</p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{c.list.map((id) => <ModelCard key={id} id={id} onSelect={onSelect} studied={studied} />)}</div>
          </section>
        ))}
      </div>
      <Footer onSelect={onSelect} />
    </div>
  );
}

export function About({ onSelect }) {
  return (
    <div className="agr-scroll h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8">
        <motion.div {...reveal} className="agr-box agr-tape relative p-8 sm:p-12">
          <p className="agr-hand text-3xl" style={{ color: "var(--acc-2)" }}>hello, I&apos;m</p>
          <h1 className="agr-serif text-4xl font-extrabold sm:text-6xl">Kovid Dutt <Mark>Sharma</Mark></h1>
          <p className="mt-6 text-lg">I designed and developed AGRIVERSE 3D, a personal project built out of a passion for agriculture and technology.</p>
          <p className="mt-4 text-muted">The idea is simple: farming is full of systems you can&apos;t easily see, such as roots breathing, water moving through soil, or nutrients cycling between animals and crops. Turning them into models you can rotate and change makes them easier to understand.</p>
          <p className="mt-4 text-muted">It is an educational tool. The sliders teach relationships and are not a substitute for local agronomic advice.</p>
          <button type="button" className="agr-btn agr-btn-main mt-8" onClick={() => onSelect("models")}>See what&apos;s inside <ArrowRight size={16} /></button>
        </motion.div>
      </div>
      <Footer onSelect={onSelect} />
    </div>
  );
}
