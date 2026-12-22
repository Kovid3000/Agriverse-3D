

export const GLOSSARY = [
  ["Aeroponics", "Soilless cultivation in which roots hang in air inside a dark chamber and are periodically wetted by a fine mist of nutrient solution."],
  ["Aquaculture", "Farming of aquatic organisms such as fish, prawns and aquatic plants under managed conditions, for example in ponds and tanks."],
  ["Biofertilizer", "A preparation of living microorganisms (e.g., Rhizobium, Azotobacter, phosphate-solubilizing bacteria, mycorrhiza) that improves nutrient availability to crops."],
  ["Biogas Digestion", "Anaerobic breakdown of organic material (manure, residues) by microbes producing methane-rich biogas and a nutrient-bearing slurry."],
  ["Biological Nitrogen Fixation", "Conversion of atmospheric N2 into plant-usable ammonium by microbes, notably Rhizobium in legume root nodules."],
  ["Companion Planting", "Growing different species together so that they benefit one another, for example by repelling pests, attracting natural enemies or sharing resources."],
  ["Composting", "Controlled aerobic decomposition of organic residues into stable, humus-like material that improves soil structure and supplies nutrients."],
  ["Controlled Environment Agriculture", "Crop production in enclosed or semi-enclosed structures where light, temperature, humidity, CO2 and nutrients are actively managed."],
  ["Crop Rotation", "Growing different crops in planned sequence on the same land to break pest cycles, balance nutrient demand and sustain soil fertility."],
  ["Daily Light Integral", "Total photosynthetically active photons received per square metre in a day (mol m-2 d-1); roughly light intensity multiplied by photoperiod."],
  ["Dissolved Oxygen", "Concentration of molecular oxygen dissolved in water (mg/L). In hydroponics it supports aerobic root respiration and suppresses anaerobic pathogens."],
  ["Drip Irrigation", "Slow, localized application of water directly to the root zone through emitters, reducing evaporation and runoff losses."],
  ["Electrical Conductivity", "Measure of how well a solution conducts current (mS/cm); in nutrient solutions it is a proxy for total dissolved salt concentration."],
  ["Fertigation", "Delivery of dissolved fertilizers through an irrigation system, allowing nutrient dose and timing to match crop demand."],
  ["Green Manuring", "Growing and incorporating fast-growing crops (e.g., sunnhemp, dhaincha) into soil to add organic matter and, for legumes, nitrogen."],
  ["Hydroponics", "Growing plants in water-based nutrient solutions, with or without an inert support medium, instead of soil."],
  ["Integrated Farming System", "A farm design that links crops, livestock, fish, trees and bio-energy so that by-products of one enterprise become inputs for another."],
  ["Mineralization", "Microbial conversion of organic nutrient forms (e.g., organic N) into inorganic ions (e.g., NH4+, NO3-) available to plants."],
  ["Mulching", "Covering soil with organic or synthetic material to conserve moisture, moderate temperature and suppress weeds."],
  ["Nutrient Cycling", "Movement and transformation of nutrients between soil, plants, animals, microbes and the environment, which closed-loop farms try to keep within the system."],
  ["Nutrient Film Technique", "Hydroponic method in which a thin stream of nutrient solution flows along sloped channels past the root mat and is recirculated."],
  ["Nutrient Solution", "Water containing dissolved macro- and micronutrients in balanced proportions, used to feed soilless crops."],
  ["Photoperiod", "Length of the daily light period; in indoor farming it is programmed, along with intensity, to set the daily light integral."],
  ["Photosynthetically Active Radiation", "Light in the 400-700 nm band that plants use for photosynthesis, usually reported as photon flux density (umol m-2 s-1)."],
  ["Rhizosphere", "The narrow soil zone around roots where root exudates drive intense microbial activity and nutrient exchange."],
  ["Soil Organic Carbon", "Carbon held in soil organic matter; a key indicator of soil fertility, structure, water retention and biological activity."],
  ["Vapour Pressure Deficit", "Difference between the moisture air holds and the moisture it could hold at saturation; drives transpiration rate."],
  ["Vermicomposting", "Composting that uses earthworms (e.g., Eisenia fetida) to convert organic waste into nutrient-rich castings."],
  ["Water-Use Efficiency", "Crop output per unit of water used, expressed in many ways (e.g., kg per m3); values depend on the baseline and boundary chosen."],
];
export const GLOSS_LOOKUP = Object.fromEntries(GLOSSARY.map(([t, d]) => [t, d]));
export const GLOSS_LOWER = Object.fromEntries(GLOSSARY.map(([t]) => [t.toLowerCase(), t]));
export const GLOSS_ALIAS = { PAR: "Photosynthetically Active Radiation", DLI: "Daily Light Integral", EC: "Electrical Conductivity", CEA: "Controlled Environment Agriculture", VPD: "Vapour Pressure Deficit", NFT: "Nutrient Film Technique", IFS: "Integrated Farming System" };
export const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const GLOSS_RE = new RegExp(
  "\\b(" + [...GLOSSARY.map(([t]) => t), ...Object.keys(GLOSS_ALIAS)].sort((a, b) => b.length - a.length).map(escapeRe).join("|") + ")\\b", "gi"
);
export function resolveTerm(piece) {
  if (GLOSS_ALIAS[piece]) return GLOSS_ALIAS[piece];
  return GLOSS_LOWER[piece.toLowerCase()] || null;
}