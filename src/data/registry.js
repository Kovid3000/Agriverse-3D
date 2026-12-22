import { CORE } from "./core.js";
import { MODELS } from "./models/all.js";


/** Four learning categories. Ids listed here that have no implemented model yet are skipped automatically. */
export const CATEGORIES = [
  { id: "systems", name: "Crop Production & Farming Systems", short: "Farming Systems", blurb: "Whole-farm approaches from traditional cropping to precision agriculture.", ids: ["traditional", "greenhouse", "vertical", "ifs", "precision", "organic", "zerotill"] },
  { id: "tech", name: "Modern Farming Technologies", short: "Farm Technologies", blurb: "Soilless culture, irrigation, water harvesting and automation.", ids: ["hydroponics", "aeroponics", "aquaponics", "drip", "sprinkler", "rainwater", "autogreenhouse"] },
  { id: "soil", name: "Soil & Natural Resource Management", short: "Soil & Resources", blurb: "Soil profiles, erosion, composting, watersheds and soil water.", ids: ["soil", "erosion", "compost", "vermi", "watershed", "moisture"] },
  { id: "allied", name: "Horticulture & Allied Agriculture", short: "Horticulture & Allied", blurb: "Orchards, mushrooms, bees, nurseries, livestock and fish.", ids: ["orchard", "mushroom", "bee", "nursery", "fruitveg", "dairy", "poultry", "fish"] },
];
const all = { ...CORE };
MODELS.forEach((m) => { all[m.id] = m; });
export const PRACTICES = all;
CATEGORIES.forEach((c) => { c.ids = c.ids.filter((id) => all[id]); });
export const ORDER = CATEGORIES.flatMap((c) => c.ids);
export const COMPARABLE = ORDER.filter((id) => Object.keys(all[id].metrics || {}).length > 0);
export const DEFAULTS = Object.fromEntries(ORDER.map((id) => [id, {
  ...Object.fromEntries(all[id].params.map((p) => [p.key, p.def])),
  ...Object.fromEntries((all[id].selects || []).map((s) => [s.key, s.def])),
}]));
export const catOf = (id) => CATEGORIES.find((c) => c.ids.includes(id));
export const FEATURED = ["vertical", "hydroponics", "aeroponics", "organic", "ifs"];
