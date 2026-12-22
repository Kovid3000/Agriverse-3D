import { Component } from "react";

import { Layers, Droplets, Wind, Sprout, Recycle } from "lucide-react";

import { C, clamp, store } from "../lib/utils.js";

export const S = (title, items, kind = "p") => ({ title, items, kind });

/** Status of a parameter against the suggested teaching range. */
export function paramStatus(p, v) {
  const [lo, hi] = p.range;
  const margin = (hi - lo) * 0.15;
  if (v >= lo && v <= hi) return { key: "within", label: "Within Suggested Range", color: "#2f8f4e" };
  if (v < lo) return v >= lo - margin ? { key: "monitor", label: "Requires Monitoring", color: "#b7771b" } : { key: "below", label: "Below Suggested Range", color: "#1f7fbf" };
  return v <= hi + margin ? { key: "monitor", label: "Requires Monitoring", color: "#b7771b" } : { key: "above", label: "Above Suggested Range", color: "#c2412d" };
}
const HYDRO_VARIANTS = {
  nft: "Nutrient Film Technique: a thin stream flows along sloped channels past the root mat. Fast and water-efficient, but a pump failure dries roots within hours.",
  dwc: "Deep Water Culture: plants sit on floating rafts with roots hanging in an aerated tank. The large volume buffers pH, EC and temperature, but every plant shares one solution, so oxygenation and sanitation are critical.",
  drip: "Drip system: a timed pump delivers solution to each plant through emitters into a growing medium (coco, perlite, rockwool); the excess drains back or runs to waste. It suits larger, heavier fruiting crops.",
};
export const svp = (t) => 0.6108 * Math.exp((17.27 * t) / (t + 237.3));

export const CORE = {
  /* ============================ VERTICAL FARMING ============================ */
  vertical: {
    id: "vertical", name: "Vertical Farming", cat: "systems", stage: "room", accent: "#B0479E", accent2: "#7C4DBE", icon: "Layers",
    short: "Stacked, LED-lit growing tiers inside a fully controlled indoor environment.",
    tagline: "Controlled Environment Agriculture in stacked layers",
    camera: { pos: [8.6, 5.0, 10.2], target: [0.3, 2.0, 0], min: 5, max: 22 },
    legend: [[C.pink, "Red/blue LED photon flux"], [C.aqua, "Nutrient solution flow"], [C.emerald, "Leafy crop canopy"], [C.amber, "Sensor readout panel"]],
    params: [
      { key: "lightIntensity", label: "Light Intensity", unit: "%", min: 0, max: 100, step: 1, def: 75, range: [50, 90], tip: "Share of maximum LED output. Leafy greens usually saturate well below the fixture maximum." },
      { key: "photoperiod", label: "Photoperiod", unit: "h", min: 8, max: 20, step: 1, def: 16, range: [14, 18], tip: "Hours of light per day. Together with intensity it sets the Daily Light Integral." },
      { key: "temperature", label: "Temperature", unit: "°C", min: 16, max: 32, step: 0.5, def: 24, range: [18, 26], tip: "Air temperature in the canopy. Warm air raises growth rate but also transpiration and disease pressure." },
      { key: "humidity", label: "Relative Humidity", unit: "%", min: 40, max: 90, step: 1, def: 65, range: [55, 75], tip: "Moisture in the air. Interacts with temperature to set vapour pressure deficit." },
    ],
    presets: {
      conservation: { lightIntensity: 50, photoperiod: 14, temperature: 21, humidity: 60 },
      balanced: { lightIntensity: 75, photoperiod: 16, temperature: 24, humidity: 65 },
      intensive: { lightIntensity: 95, photoperiod: 18, temperature: 26, humidity: 70 },
    },
    derived: (v) => {
      const dli = (v.lightIntensity / 100) * 400 * v.photoperiod * 3600 / 1e6;
      const vpd = svp(v.temperature) * (1 - v.humidity / 100);
      return [
        { label: "Daily Light Integral (illustrative)", value: dli.toFixed(1), unit: "mol m⁻² d⁻¹", note: "Assumes 100% output = 400 µmol m⁻² s⁻¹ at canopy." },
        { label: "Vapour Pressure Deficit", value: vpd.toFixed(2), unit: "kPa", note: "Many leafy crops are managed near 0.8–1.2 kPa." },
        { label: "Relative lighting energy", value: Math.round((v.lightIntensity / 100) * v.photoperiod * 10) / 10, unit: "intensity·h", note: "Proportional index, not kWh." },
      ];
    },
    guide: (v) => {
      const g = [];
      const dli = (v.lightIntensity / 100) * 400 * v.photoperiod * 3600 / 1e6;
      if (dli < 10) g.push("Low light integral: leafy crops may grow slowly and become leggy or pale; extending photoperiod is often cheaper than raising peak intensity.");
      else if (dli <= 20) g.push("Light integral is in a range commonly used for lettuce-type crops; actual optimum depends on cultivar, CO₂ and temperature.");
      else g.push("High light integral: gains diminish once photosynthesis saturates, while energy use and tipburn risk rise.");
      const vpd = svp(v.temperature) * (1 - v.humidity / 100);
      if (vpd < 0.5) g.push("Very low VPD limits transpiration and calcium delivery to young leaves, and favours fungal disease.");
      else if (vpd > 1.5) g.push("High VPD can drive stomatal closure and water stress even when roots are well supplied.");
      else g.push("VPD is moderate, supporting steady transpiration and nutrient transport.");
      if (v.temperature > 28) g.push("Warm canopies speed development but can cause bolting in lettuce and reduce quality.");
      return g;
    },
    sections: [
      S("Overview and Definition", ["Vertical farming is a form of Controlled Environment Agriculture in which crops are grown in vertically stacked layers inside buildings, containers or warehouses, normally without soil and under artificial light. Temperature, humidity, light and nutrition are managed so that production is largely decoupled from outdoor weather and season."]),
      S("Scientific Principles", ["Photosynthesis is driven by Photosynthetically Active Radiation (400–700 nm); chlorophyll absorbs red and blue strongly, so LED recipes emphasise these bands.", "Daily Light Integral = photon flux × photoperiod; it integrates the light a canopy receives and correlates with biomass accumulation.", "Vapour Pressure Deficit couples temperature and humidity to transpiration, which drives water and calcium transport.", "Mineral nutrition follows the same soilless principles as hydroponics: dissolved ions, controlled pH and electrical conductivity."]),
      S("Mechanism of Action", ["Seeds germinate in inert plugs and seedlings move to trays on the racks.", "A pump circulates nutrient solution through trays; pH and EC are monitored and corrected.", "LED fixtures deliver programmed intensity, spectrum and photoperiod to each tier.", "HVAC and dehumidifiers remove the heat released by lights and the water transpired by plants.", "Sensors feed a controller that adjusts set-points; crops are harvested on staggered cycles."], "ol"),
      S("Infrastructure and System Components", ["Multi-tier racks: carry trays and lights and multiply growing area per floor area.", "Trays or channels: hold roots and nutrient solution; shallow designs save water and weight.", "LED bars: efficient, low-heat light sources that can sit close to the canopy.", "Reservoir, pump and pipes: store and circulate nutrient solution.", "Monitoring unit and controller: log temperature, humidity, CO₂, pH and EC and drive actuators.", "Climate control: HVAC, dehumidification and air circulation fans."], "ul"),
      S("Resource Efficiency", ["Water: recirculation and a closed environment can substantially reduce water use compared with some open-field baselines; the size of the saving depends on crop, climate and baseline and is not a universal figure.", "Land: stacking raises output per square metre of floor, but not necessarily per unit of energy.", "Energy: lighting and climate control dominate operating inputs and decide both cost and carbon footprint.", "Labour: skilled monitoring and hygiene work; automation of seeding, moving trays and harvest is expanding."]),
      S("Ideal Crop Profiles", ["Lettuce, basil, spinach, rocket, kale, microgreens and many culinary herbs suit the system: they are compact, mature quickly, saturate at moderate light and command a high value per kilogram.", "Cereals, pulses and tall, high-biomass crops are poorly suited because the electricity needed per kilogram is large."]),
      S("Required Technology", ["Horticultural LED fixtures with dimming and spectrum control.", "Nutrient dosing pumps with pH and EC sensors.", "Temperature, humidity and optional CO₂ sensors with a programmable controller.", "Backup power and alarms for pump or climate failure."], "ul"),
      S("Environmental Benefits", ["Can produce fresh food close to consumers, reducing transport and spoilage, and can use non-arable or built space.", "Enclosure limits pesticide need and nutrient runoff.", "The net footprint depends strongly on the carbon intensity of the electricity supply; renewable power improves the balance."]),
      S("Limitations and Challenges", ["High capital and running cost, dominated by electricity.", "Narrow crop range; staple crops are not economical.", "Single points of failure: power, pumps, HVAC and recirculating-water pathogens.", "Needs trained operators and strict hygiene."], "ul"),
      S("Economic Considerations", ["Profitability depends on electricity price, achievable yield per rack, price premium, labour automation and facility utilisation. Because capital intensity is high, careful feasibility analysis is essential, and several commercial ventures worldwide have struggled on cost grounds."]),
      S("Practical Applications in India", ["Urban and peri-urban fresh greens and herbs for metros, hotels and retail chains; high-quality seedling and nursery production; research and teaching units at agricultural universities.", "High electricity tariffs and summer heat loads are challenges; solar-assisted designs and shaded or insulated spaces are being explored. It complements, rather than replaces, field production of staples."]),
      S("Future Research Opportunities", ["Spectrum and dynamic lighting recipes per cultivar; energy-efficient LEDs and heat pumps; renewable integration; crop breeding for indoor production; machine-vision phenotyping; digital twins and AI-based set-point optimisation; life-cycle assessments with transparent baselines."]),
    ],
    metrics: { water: 5, land: 5, capital: 5, energy: 5, complexity: 5, diversity: 2, labour: 3, urban: 5, rural: 1, env: 2 },
    metricNotes: {
      water: "Often reported as water-efficient because of recirculation; the extent depends on baseline.",
      land: "Very high output per floor area for leafy crops.",
      capital: "Highest relative capital intensity among the five systems.",
      energy: "Highest relative energy dependence (lighting plus climate control).",
      complexity: "Needs integrated control of light, climate and nutrition.",
    },
    assumptions: "Educational estimates only. The DLI shown assumes 100% LED output equals 400 µmol m⁻² s⁻¹ at canopy level for illustration. Suggested ranges are typical teaching values for leafy greens and are not production recommendations or validated crop-growth predictions.",
  },

  /* ============================ HYDROPONICS (NFT) ============================ */
  hydroponics: {
    id: "hydroponics", name: "Hydroponics", cat: "tech", stage: "greenhouse", accent: "#1F7FBF", accent2: "#3B6FD6", icon: "Droplets",
    short: "Soilless Nutrient Film Technique: a thin recirculating stream feeds roots in sloped channels.",
    tagline: "Nutrient Film Technique (NFT)",
    camera: { pos: [8.4, 5.4, 10.2], target: [0.9, 0.9, 0], min: 4, max: 22 },
    legend: [[C.aqua, "Nutrient solution particles"], [C.sage, "Root mat"], [C.emerald, "Lettuce canopy"], [C.cyan, "Return flow to reservoir"]],
    params: [
      { key: "pH", label: "Nutrient Solution pH", unit: "", min: 4.5, max: 8.0, step: 0.1, def: 6.0, range: [5.5, 6.5], tip: "Controls the chemical availability of nutrients such as iron, phosphorus and calcium." },
      { key: "ec", label: "Electrical Conductivity", unit: "mS/cm", min: 0.5, max: 3.5, step: 0.1, def: 1.8, range: [1.0, 2.0], tip: "Proxy for total dissolved salts. Leafy greens usually prefer moderate EC." },
      { key: "flowRate", label: "Water Flow Rate", unit: "L/min per channel", min: 0.2, max: 3.0, step: 0.1, def: 1.2, range: [0.5, 2.0], tip: "Flow along each channel; keeps the film thin and the solution mixed." },
      { key: "dissolvedOxygen", label: "Dissolved Oxygen", unit: "mg/L", min: 2, max: 12, step: 0.5, def: 7, range: [6, 10], tip: "Oxygen available for aerobic root respiration." },
    ],
    presets: {
      conservation: { pH: 6.0, ec: 1.2, flowRate: 0.8, dissolvedOxygen: 6 },
      balanced: { pH: 6.0, ec: 1.8, flowRate: 1.2, dissolvedOxygen: 7 },
      intensive: { pH: 6.2, ec: 2.2, flowRate: 2.0, dissolvedOxygen: 8 },
    },
    derived: (v) => [
      { label: "Total circulating flow (5 channels)", value: (v.flowRate * 5).toFixed(1), unit: "L/min", note: "Reservoir must be sized for this circulation and for evaporation." },
      { label: "Hydrogen ion concentration", value: (Math.pow(10, -v.pH) * 1e6).toFixed(2), unit: "µmol/L", note: "pH is logarithmic: one unit is a tenfold change." },
      { label: "Solution strength class", value: v.ec < 1 ? "Dilute" : v.ec <= 2 ? "Moderate" : v.ec <= 3 ? "Concentrated" : "Very high", unit: "", note: "Qualitative class from EC alone." },
    ],
    guide: (v) => {
      const g = [HYDRO_VARIANTS[v.system || "nft"]];
      if (v.pH < 5.5) g.push("Acidic solution: micronutrients stay soluble, but root tissue can be damaged and calcium and magnesium uptake may fall.");
      else if (v.pH <= 6.5) g.push("This pH range keeps most macro- and micronutrients reasonably available to leafy crops.");
      else g.push("Rising pH reduces availability of iron, manganese and phosphorus, so interveinal chlorosis can appear.");
      if (v.ec < 1) g.push("Low EC suggests dilute nutrition; young plants tolerate this better than fast-growing mature crops.");
      else if (v.ec > 2.5) g.push("High EC raises osmotic stress and can cause leaf burn or tipburn; many leafy greens do better at lower values.");
      else g.push("EC is moderate; adjust to cultivar, growth stage and climate, since transpiration changes uptake.");
      if (v.dissolvedOxygen < 6) g.push("Low dissolved oxygen can limit root respiration and encourages root-rot pathogens, especially in warm solutions.");
      else g.push("Oxygen status is supportive; note that warm solutions hold less oxygen than cool ones.");
      if (v.flowRate > 2.2) g.push("High flow thickens the film, which can reduce root aeration along the channel.");
      else if (v.flowRate < 0.5) g.push("Very low flow risks dry patches and nutrient depletion towards the channel end.");
      return g;
    },
    sections: [
      S("Overview and Definition", ["Hydroponics is the cultivation of plants in nutrient solution rather than soil. In the Nutrient Film Technique (NFT) a shallow stream of solution flows continuously through gently sloped channels, wetting the lower part of the root mat while the upper roots stay in moist air."]),
      S("Scientific Principles", ["Plants need about 14 essential mineral elements, supplied as dissolved ions such as nitrate, phosphate, potassium and calcium.", "pH controls ion speciation and therefore nutrient availability; Electrical Conductivity reflects total salt concentration and osmotic potential.", "Roots respire aerobically, so Dissolved Oxygen and the thin film that exposes roots to air are central to the design.", "Gravity flow along a slope, commonly around 1–2%, returns the solution to a reservoir for recirculation."]),
      S("Mechanism of Action", ["Seedlings are raised in small plugs and placed in net pots set into channel lids.", "A submersible pump lifts solution from the reservoir to a supply manifold.", "The manifold feeds each channel inlet; solution flows down the slope as a thin film.", "Roots form a mat in the channel and absorb water and ions.", "Excess solution drains to a return pipe and falls back into the reservoir, where pH and EC are corrected."], "ol"),
      S("Infrastructure and System Components", ["Channels (PVC or food-grade plastic): carry the film and support plants.", "Net pots: hold the plug and let roots reach the solution.", "Reservoir: stores solution; larger volumes buffer pH and EC swings.", "Pump and supply manifold: lift and distribute the solution.", "Return gutter or pipe: closes the loop.", "Support frame: sets the slope and height."], "ul"),
      S("Resource Efficiency", ["Water: closed recirculation limits drainage losses; savings versus soil-based production vary with crop, climate and baseline and should not be quoted as universal.", "Nutrients: dosed precisely and reused, so leaching is small when the system is well managed.", "Energy: mainly pumping, plus lighting if grown indoors; far lower than fully lit vertical farms when run in greenhouses.", "Labour: routine monitoring of pH, EC and flow; clean-up between crops."]),
      S("Ideal Crop Profiles", ["Lettuce, spinach, basil, mint, coriander, kale, pak choi and strawberries suit NFT because their roots are shallow and their nutrient demand is moderate.", "Heavy, deep-rooted or vining crops usually need extra support or other hydroponic designs."]),
      S("Required Technology", ["Pump, timers and flow control.", "pH and EC meters, ideally with inline sensing and dosing.", "Water temperature monitoring; chillers in hot climates.", "Optional aeration device and backup power."], "ul"),
      S("Environmental Benefits", ["Reduces nutrient runoff to groundwater and surface water when recirculation is maintained.", "Can use poor or contaminated land and rooftops.", "Pesticide pressure is often lower, though waterborne pathogens need hygiene."]),
      S("Limitations and Challenges", ["Pump or power failure can dry roots within hours, a serious risk in NFT.", "Warm solution loses oxygen and favours Pythium root rot.", "Requires skill to manage pH, EC and nutrient balance; disease can spread through shared water.", "Disposal of spent solution must be managed."], "ul"),
      S("Economic Considerations", ["Capital costs are moderate: structure, channels, pumps and sensors. Returns are best for high-value, fast-cycle crops with a reliable market. Operating cost is lower than for fully indoor lit systems, but depends on climate control and labour."]),
      S("Practical Applications in India", ["Greenhouse and shade-net production of lettuce, herbs and exotic vegetables near cities; rooftop and terrace systems; training units in agricultural universities and Krishi Vigyan Kendras.", "It can ease pressure in water-scarce regions and on small plots, but heat management, power reliability and market linkages are practical constraints."]),
      S("Future Research Opportunities", ["Low-cost sensors and automated dosing for smallholders; solar-powered pumping; recycling and sanitising of spent solution; cultivar selection for NFT; disease-suppressive microbiomes; integration with aquaculture as aquaponics."]),
    ],
    metrics: { water: 4, land: 4, capital: 3, energy: 3, complexity: 3, diversity: 2, labour: 3, urban: 4, rural: 3, env: 3 },
    metricNotes: {
      water: "Recirculation limits losses; savings are context-dependent.",
      land: "Compact channels allow dense planting of small crops.",
      capital: "Moderate: structure, pumps, sensors.",
      energy: "Mostly pumping, unless lighting is added.",
      complexity: "Solution chemistry demands routine monitoring.",
    },
    assumptions: "Suggested ranges are typical teaching values for lettuce-type crops. Ideal values depend on crop, cultivar, growth stage and environment. The simplified controls are not a validated crop-growth model.",
  },
};

/* ============================ AEROPONICS ============================ */
CORE.aeroponics = {
  id: "aeroponics", name: "Aeroponics", cat: "tech", stage: "room", accent: "#0F8B8D", accent2: "#14A892", icon: "Wind",
  short: "Roots hang in a dark chamber and are wetted by a fine, intermittent nutrient mist.",
  tagline: "Root-zone misting in an enclosed chamber",
  camera: { pos: [7.6, 4.4, 9.0], target: [0.7, 1.4, 0], min: 4, max: 20 },
  legend: [[C.cyan, "Nutrient mist droplets"], [C.sage, "Suspended root system"], [C.emerald, "Plant canopy above chamber"], [C.amber, "Nozzles and pressure line"]],
  params: [
    { key: "mistIntensity", label: "Mist Intensity", unit: "%", min: 0, max: 100, step: 1, def: 60, range: [40, 80], tip: "Droplet output while nozzles are on. Sets particle density in the chamber." },
    { key: "mistInterval", label: "Misting Interval", unit: "min", min: 1, max: 15, step: 1, def: 5, range: [3, 8], tip: "Time between mist events. Longer gaps expose roots to more air but risk drying." },
    { key: "mistDuration", label: "Misting Duration", unit: "s", min: 5, max: 60, step: 5, def: 15, range: [10, 30], tip: "Length of each mist event." },
    { key: "pH", label: "Nutrient pH", unit: "", min: 4.5, max: 8.0, step: 0.1, def: 5.8, range: [5.5, 6.5], tip: "Influences nutrient availability and droplet chemistry at the root surface." },
  ],
  presets: {
    conservation: { mistIntensity: 40, mistInterval: 8, mistDuration: 10, pH: 6.0 },
    balanced: { mistIntensity: 60, mistInterval: 5, mistDuration: 15, pH: 5.8 },
    intensive: { mistIntensity: 85, mistInterval: 3, mistDuration: 25, pH: 5.8 },
  },
  derived: (v) => {
    const duty = clamp((v.mistDuration / (v.mistInterval * 60)) * 100, 0, 100);
    return [
      { label: "Misting duty cycle", value: duty.toFixed(1), unit: "% of time wet", note: "Duration ÷ interval; the rest of the time roots are in humid air." },
      { label: "Mist events per 24 h", value: Math.round(1440 / v.mistInterval), unit: "events", note: "If misting runs around the clock." },
      { label: "Relative nutrient mist output", value: Math.round(v.mistIntensity * duty) / 100, unit: "index", note: "Intensity × duty cycle; a unitless teaching index, not litres." },
    ];
  },
  guide: (v) => {
    const duty = (v.mistDuration / (v.mistInterval * 60)) * 100;
    const g = [];
    if (duty < 2) g.push("Very low duty cycle: roots may dry between events, especially in warm chambers; hydration depends on chamber humidity.");
    else if (duty <= 8) g.push("Duty cycle is in a range where roots stay moist yet well aerated; tune against chamber temperature and crop.");
    else g.push("High duty cycle approaches continuous wetting, which reduces the aeration benefit and raises solution use.");
    if (v.mistIntensity < 30) g.push("Low mist density may leave parts of the root mass poorly wetted; check nozzle spread and coverage.");
    else if (v.mistIntensity > 85) g.push("Very high mist output can waterlog the chamber and increase pathogen risk.");
    if (v.pH < 5.5 || v.pH > 6.5) g.push("pH is outside the usual teaching window; with fine mist the root surface sees solution directly, so chemistry errors act quickly.");
    else g.push("pH supports typical nutrient availability; monitor drift since a small reservoir changes quickly.");
    return g;
  },
  sections: [
    S("Overview and Definition", ["Aeroponics is a soilless method in which plant roots are suspended in air inside a dark, enclosed chamber and are intermittently wetted with a fine mist of nutrient solution. The plant crown grows above the chamber, so roots receive water, nutrients and abundant oxygen without any growing medium."]),
    S("Scientific Principles", ["Root respiration needs oxygen; air has far higher oxygen concentration and diffusivity than water, so exposed roots can respire vigorously.", "Fine droplets give a very large wetted surface per unit of water, increasing contact for ion uptake.", "Intermittent misting balances moisture and aeration; the duty cycle is a key design variable.", "Darkness around the roots limits algal growth and mimics soil conditions."]),
    S("Mechanism of Action", ["Plants are held in collars on the chamber lid with roots hanging into the chamber.", "A pump pressurises nutrient solution from the reservoir through supply pipes to nozzles.", "A timer opens the nozzles for a set duration at a set interval, producing mist.", "Droplets coat the roots; the unused solution drains back to the reservoir.", "pH and EC are checked and corrected; the cycle repeats."], "ol"),
    S("Infrastructure and System Components", ["Enclosed chamber: opaque, sealed housing that keeps roots dark and humid.", "Plant collars or lids: support the crown and seal the chamber.", "Nozzles or foggers: generate droplets; low-pressure and high-pressure designs differ in droplet size.", "Pump, pressure line and timer: deliver solution on schedule.", "Reservoir with filtration: stores and cleans solution to avoid nozzle clogging.", "Support structure: frames the chamber and plumbing."], "ul"),
    S("Resource Efficiency", ["Water: the small wetted volume and recirculation can use less water than many other methods, though savings are context-dependent.", "Nutrients: delivered directly to the root surface with little loss.", "Energy: pumps and, for high-pressure systems, compressors; indoor lighting adds substantially.", "Labour: skilled; nozzle blockage and pump failures need quick response."]),
    S("Ideal Crop Profiles", ["Lettuce, herbs, strawberries and potato mini-tuber (seed potato) production have been widely demonstrated, as have cuttings and clonal propagation, because open root zones favour rapid rooting.", "Large, heavy or deep-rooted crops need stronger support structures."]),
    S("Required Technology", ["Pump with pressure regulation and fine filtration.", "Programmable timer or controller with solenoid valves.", "pH and EC sensors, chamber temperature and humidity monitoring.", "Failure alarms and backup power."], "ul"),
    S("Environmental Benefits", ["Efficient delivery of water and nutrients can lower input demand and reduce runoff.", "No substrate to dispose of; potential for pesticide-free production in clean chambers.", "Overall footprint still depends on energy source and system scale."]),
    S("Limitations and Challenges", ["Roots have almost no buffer; a pump or power failure can dry them within minutes to hours.", "Nozzle clogging and biofilm need regular maintenance.", "Higher capital cost and technical skill than basic hydroponics.", "Warm chambers favour root pathogens."], "ul"),
    S("Economic Considerations", ["Capital and maintenance costs exceed those of NFT or media-based hydroponics. Economic case is strongest for high-value propagation, seed-tuber production and research, where rapid rooting and clean material justify the cost."]),
    S("Practical Applications in India", ["Seed-potato mini-tuber production and plant tissue-culture hardening are well-known aeroponic applications for research institutes and nurseries.", "Urban and peri-urban herb and leafy-green pilots are possible; reliable power, water quality and trained operators remain the main hurdles for smallholders."]),
    S("Future Research Opportunities", ["Droplet-size optimisation for uptake versus clogging; sensor-based adaptive misting; low-energy ultrasonic foggers; solar-powered units; root-zone microbiome management; transferability to a wider crop range."]),
  ],
  metrics: { water: 5, land: 4, capital: 4, energy: 4, complexity: 4, diversity: 2, labour: 3, urban: 4, rural: 2, env: 3 },
  metricNotes: {
    water: "Highly efficient delivery in principle; results depend on design and management.",
    land: "Roots hang in air, allowing dense stacking of compact crops.",
    capital: "Above NFT because of pressure systems, nozzles and chambers.",
    energy: "Pumps and optional compressors; indoor lighting adds more.",
    complexity: "Timing, filtration and failure response need skill.",
  },
  assumptions: "Mist duty cycle and output index are teaching constructs. Real systems differ by nozzle type, pressure, chamber volume and crop; the suggested ranges are illustrative only and are not validated for any specific cultivar.",
};

/* ============================ ORGANIC FARMING ============================ */
CORE.organic = {
  id: "organic", name: "Organic Farming", cat: "systems", stage: "field", accent: "#4E8A2E", accent2: "#D99A1F", icon: "Sprout",
  short: "Ecological soil management with compost, green manures, mulch and crop diversity.",
  tagline: "Ecological soil system",
  camera: { pos: [11.5, 8.0, 12.5], target: [0, 0.3, 0.2], min: 6, max: 28 },
  legend: [[C.soil, "Soil and organic matter"], [C.emerald, "Crops and green manure"], [C.aqua, "Irrigation water"], [C.amber, "Conceptual soil organisms (illustration)"]],
  params: [
    { key: "soilMoisture", label: "Soil Moisture", unit: "%", min: 10, max: 45, step: 1, def: 28, range: [20, 35], tip: "Volumetric water content in the root zone." },
    { key: "organicMatter", label: "Organic Matter", unit: "%", min: 0.5, max: 8, step: 0.1, def: 3, range: [2, 6], tip: "Soil organic matter; many tropical arable soils are far below this teaching range." },
    { key: "mulchCoverage", label: "Mulch Coverage", unit: "%", min: 0, max: 100, step: 5, def: 50, range: [40, 80], tip: "Share of bed surface covered by mulch." },
    { key: "irrigationLevel", label: "Irrigation Level", unit: "%", min: 0, max: 100, step: 5, def: 40, range: [30, 60], tip: "Relative amount of irrigation water applied." },
  ],
  presets: {
    conservation: { soilMoisture: 22, organicMatter: 2.5, mulchCoverage: 80, irrigationLevel: 25 },
    balanced: { soilMoisture: 28, organicMatter: 3, mulchCoverage: 50, irrigationLevel: 40 },
    intensive: { soilMoisture: 35, organicMatter: 5, mulchCoverage: 60, irrigationLevel: 60 },
  },
  derived: (v) => [
    { label: "Soil Organic Carbon (approx.)", value: (v.organicMatter / 1.724).toFixed(2), unit: "%", note: "Uses the conventional Van Bemmelen factor (OM ÷ 1.724)." },
    { label: "Evaporation protection class", value: v.mulchCoverage < 25 ? "Low" : v.mulchCoverage < 65 ? "Moderate" : "High", unit: "", note: "Qualitative effect of mulch cover." },
    { label: "Relative biological activity index", value: Math.round(clamp(v.organicMatter / 8, 0, 1) * clamp(1 - Math.abs(v.soilMoisture - 28) / 20, 0.1, 1) * 100), unit: "/ 100", note: "Teaching index: peaks with organic matter and moderate moisture." },
  ],
  guide: (v) => {
    const g = [];
    if (v.soilMoisture < 20) g.push("Dry soil slows microbial mineralization and nutrient diffusion; roots may face drought stress.");
    else if (v.soilMoisture > 35) g.push("Wet soil reduces oxygen and can favour anaerobic processes such as denitrification and root diseases.");
    else g.push("Moisture is in a range that supports both root respiration and microbial activity.");
    if (v.organicMatter < 2) g.push("Low organic matter limits aggregation, water holding and nutrient supply; compost, green manure and residues are the main tools to raise it, usually slowly.");
    else g.push("Higher organic matter improves structure and cation exchange, but the speed of build-up depends on climate and management.");
    if (v.mulchCoverage < 25) g.push("Bare soil loses water and is exposed to temperature extremes and erosion.");
    else g.push("Mulch conserves moisture and suppresses weeds, though thick layers can harbour pests or slow soil warming.");
    if (v.irrigationLevel > 70) g.push("Heavy irrigation risks leaching and waterlogging.");
    return g;
  },
  sections: [
    S("Overview and Definition", ["Organic farming is a production system that sustains soil, ecosystems and people by relying on ecological processes, biodiversity and recycled organic inputs, while avoiding synthetic fertilizers, synthetic pesticides and genetically modified organisms. In India it is regulated through certification such as NPOP and PGS-India."]),
    S("Scientific Principles", ["Soil organic matter supports aggregation, water retention, cation exchange capacity and microbial habitat.", "Biological Nitrogen Fixation by legumes and Rhizobium supplies nitrogen; Mineralization releases nutrients from organic matter.", "Crop Rotation, Companion Planting and diversity break pest and disease cycles and enhance natural enemies.", "Nutrient Cycling aims to keep nutrients circulating within the farm instead of relying on external synthetic inputs."]),
    S("Mechanism of Action", ["Build soil organic matter with compost, farmyard manure, vermicompost and Green Manuring.", "Fix nitrogen through legumes in rotation or intercropping.", "Cover soil with mulch to conserve water and suppress weeds.", "Use biofertilizers and botanical or biological pest management when thresholds are crossed.", "Rotate crops and maintain hedgerows and flowering strips for beneficial insects."], "ol"),
    S("Infrastructure and System Components", ["Raised or well-drained beds: improve drainage and root zone depth.", "Compost bin or pit: aerobic decomposition of residues and manure.", "Mulched pathways and bed cover: conserve moisture and reduce erosion.", "Green manure and cover crops: add biomass and nitrogen.", "Irrigation channel or drip lines: efficient water delivery.", "Hedgerows and trees: windbreak, habitat and biomass source."], "ul"),
    S("Resource Efficiency", ["Water: improved soil organic matter and mulch can raise water-holding capacity and cut evaporation, but total demand still follows the crop and climate.", "Nutrients: mostly recycled on farm; supply is slower and more variable than with soluble fertilizers.", "Energy: low external energy; labour demand is higher.", "Land: yields in transition can be lower than conventional, and the gap varies widely with crop and management."]),
    S("Ideal Crop Profiles", ["Vegetables such as tomato, brinjal and leafy greens; legumes such as chickpea, pigeon pea and cowpea; root crops such as carrot and radish; cereals and millets in rotation; and companion flowers such as marigold.", "Diverse mixtures suit organic systems because they spread risk and support ecological pest control."]),
    S("Required Technology", ["Compost and vermicompost production units.", "Biofertilizer and biopesticide supply.", "Basic soil testing for organic carbon, pH and nutrients.", "Simple drip or channel irrigation and mulching tools."], "ul"),
    S("Environmental Benefits", ["Can build soil organic carbon, improve soil structure and support biodiversity.", "Avoids synthetic pesticide and fertilizer pollution.", "Carbon and climate effects depend on yield, land area and management; they should be assessed per unit of product as well as per hectare."]),
    S("Limitations and Challenges", ["Yield gaps are possible, especially during transition and for nutrient-demanding crops.", "Nutrient release is slower and less predictable; phosphorus and nitrogen balance needs planning.", "Labour-intensive weed, pest and manure management.", "Certification, record-keeping and market access take effort."], "ul"),
    S("Economic Considerations", ["Lower purchased input cost but higher labour and possibly lower yield. Price premiums and reduced input spending can compensate, yet access to certified markets and cash flow during the transition period are important."]),
    S("Practical Applications in India", ["Sikkim has been declared a fully organic state; many farmers across India use compost, vermicompost, Jeevamrut and neem-based inputs, and natural-farming programmes are expanding.", "Organic systems suit rainfed, small and marginal farms with livestock, support crop diversification and residue management, and help reduce dependence on subsidised fertilizers."]),
    S("Future Research Opportunities", ["Long-term nutrient budgets and yield stability; improved composting and microbial consortia; organic weed management robotics; breeding for low-input conditions; soil carbon monitoring methods; participatory research with farmers."]),
  ],
  metrics: { water: 2, land: 2, capital: 1, energy: 1, complexity: 2, diversity: 5, labour: 4, urban: 2, rural: 5, env: 4 },
  metricNotes: {
    water: "Soil organic matter and mulch help, but crops are field-grown and use more water than closed systems.",
    land: "Output per area is generally lower than intensive protected systems.",
    capital: "Low relative capital need.",
    energy: "Low external energy dependence.",
    complexity: "Agronomic knowledge rather than machinery.",
  },
  assumptions: "Soil Organic Carbon uses the conventional conversion factor and is approximate. The biological activity index is a teaching construct. Organic matter targets are illustrative; real soils respond slowly and vary by climate and soil type.",
};

/* ============================ INTEGRATED FARMING SYSTEM ============================ */
CORE.ifs = {
  id: "ifs", name: "Integrated Farming System", cat: "systems", stage: "field", accent: "#B7771B", accent2: "#3E8E52", icon: "Recycle",
  short: "Crops, livestock, fish, compost and biogas linked in a circular resource economy.",
  tagline: "Circular resource economy",
  camera: { pos: [12.5, 9.2, 13.5], target: [0, 0.3, 0.2], min: 6, max: 30 },
  legend: [[C.emerald, "Crop and residue flow"], [C.amber, "Manure and biogas flow"], [C.aqua, "Pond water and slurry reuse"], [C.sage, "Compost flow"]],
  params: [
    { key: "cropArea", label: "Crop Area Allocation", unit: "%", min: 10, max: 70, step: 1, def: 40, range: [30, 50], tip: "Share of farm area under crops." },
    { key: "livestock", label: "Livestock Unit Scale", unit: "units", min: 1, max: 10, step: 1, def: 4, range: [2, 6], tip: "Relative number of animals in the shed (illustrative)." },
    { key: "pondLevel", label: "Pond Water Level", unit: "%", min: 20, max: 100, step: 1, def: 70, range: [60, 90], tip: "Water depth in the fish pond relative to full level." },
    { key: "recycling", label: "Organic Waste Recycling", unit: "%", min: 0, max: 100, step: 5, def: 60, range: [50, 90], tip: "Share of residues and manure routed back into compost, biogas and fields." },
  ],
  presets: {
    conservation: { cropArea: 30, livestock: 3, pondLevel: 60, recycling: 50 },
    balanced: { cropArea: 40, livestock: 4, pondLevel: 70, recycling: 60 },
    intensive: { cropArea: 55, livestock: 7, pondLevel: 85, recycling: 85 },
  },
  derived: (v) => [
    { label: "Non-crop enterprise area", value: (100 - v.cropArea).toFixed(0), unit: "%", note: "Livestock, pond, compost, biogas, boundaries and tree area." },
    { label: "Relative biogas feedstock index", value: (Math.round(v.livestock * (v.recycling / 100) * 10) / 10).toFixed(1), unit: "index 0–10", note: "Teaching index: animals × share recycled; not a gas yield." },
    { label: "Relative nutrient loop closure", value: Math.round(v.recycling * clamp(v.pondLevel / 80, 0.4, 1)), unit: "/ 100", note: "Qualitative: how much of the on-farm nutrient flow is reused." },
  ],
  guide: (v) => {
    const g = [];
    if (v.cropArea > 55) g.push("A very large crop share leaves little room for livestock and pond; residue and manure loops weaken and external inputs may be needed.");
    else if (v.cropArea < 30) g.push("Small crop share reduces residue supply and revenue diversity; check that on-farm food and fodder needs are still met.");
    else g.push("A balanced allocation lets crop residues feed animals while manure and slurry return nutrients to fields.");
    if (v.livestock > 7) g.push("Large herds raise manure supply but need more fodder, water and waste handling; overloading ponds with nutrients can reduce oxygen.");
    if (v.pondLevel < 40) g.push("Low pond level raises temperature and stocking stress for fish and limits water for irrigation.");
    if (v.recycling < 40) g.push("Low recycling means nutrients leave the farm as waste; composting and digestion should be strengthened.");
    else g.push("Higher recycling shortens nutrient loops and lowers purchased fertilizer need, subject to safe handling of manure and slurry.");
    return g;
  },
  sections: [
    S("Overview and Definition", ["An Integrated Farming System (IFS) combines compatible enterprises, such as crops, livestock, fish, composting and bio-energy, on one farm so that waste or by-products of one enterprise become inputs for another. It aims at sustainable intensification through resource recycling, risk spreading and year-round income."]),
    S("Scientific Principles", ["Nutrient Cycling and energy flow: nutrients in feed become manure, then compost or slurry, then crop nutrition.", "Biogas Digestion converts organic substrates anaerobically to methane-rich gas and nutrient-bearing slurry.", "Aquaculture in ponds uses natural productivity and receives treated nutrient inputs, and pond water can irrigate crops.", "Diversification lowers risk and improves resource-use efficiency through complementarity between enterprises."]),
    S("Mechanism of Action", ["Crop residues and fodder feed livestock.", "Manure and farm waste are collected for composting or biogas production.", "Digester slurry and compost return nutrients to the fields.", "Pond nutrients and water support fish and are reused for irrigation where suitable.", "Surplus products (milk, fish, vegetables, energy) generate income through the year."], "ol"),
    S("Infrastructure and System Components", ["Crop fields with irrigation channels: main food, fodder and cash production.", "Livestock shed: cattle or goats supplying milk, manure and draught power.", "Fish pond: protein, water store and nutrient sink.", "Compost pit: converts residues and manure into stable organic fertilizer.", "Biogas digester with dome, inlet and outlet: produces cooking gas and slurry.", "Boundary trees and hedgerows: fodder, fuel and habitat."], "ul"),
    S("Resource Efficiency", ["Nutrients: internal recycling can cut purchased fertilizer need; the degree depends on system design and management.", "Water: ponds and recycled water can add resilience in dry spells, but livestock and fish also use water.", "Energy: biogas substitutes part of cooking fuel; farm energy self-sufficiency varies by scale.", "Labour: diverse enterprises spread labour across the year but need skilled coordination."]),
    S("Ideal Crop Profiles", ["Cereals or millets with legumes, vegetables, fodder crops (napier, berseem, sorghum), pulses and oilseeds, plus pond-edge crops.", "Crop choices should match livestock feed needs, local climate and market demand, so that residues and fodder are actually used on farm."]),
    S("Required Technology", ["Biogas digester of suitable size, gas holder and piping.", "Compost pit or vermicompost beds.", "Pond with inlet and outlet control and aerators if needed.", "Basic farm records and nutrient budgeting tools."], "ul"),
    S("Environmental Benefits", ["Recycles waste, reduces fertilizer purchases and can lower methane and nutrient losses compared with unmanaged manure.", "Supports biodiversity through varied land uses and improves soil organic matter.", "Net benefits depend on careful handling of manure, slurry and pond effluents."]),
    S("Limitations and Challenges", ["Requires management skills across several enterprises.", "Initial investment in digester, pond and shed.", "Disease and pollution risks if manure and slurry are mishandled.", "Benefits depend on adequate land and animal numbers; very small farms may need to prioritise."], "ul"),
    S("Economic Considerations", ["Income is spread across enterprises, lowering risk, and reuse reduces purchased inputs. Returns vary with scale, market access and management; subsidies and credit schemes can improve feasibility for small farmers."]),
    S("Practical Applications in India", ["IFS models promoted by ICAR and state agricultural universities suit small and marginal farms with 1–2 ha, combining crops, dairy, fish, poultry, goat and biogas.", "It supports farm residue management, diversification and sustainable intensification in rainfed and irrigated regions, and fits government biogas and GOBAR-Dhan style schemes."]),
    S("Future Research Opportunities", ["Optimising enterprise combinations for agro-ecological zones; sensor-based nutrient and gas monitoring; improved low-cost digesters; safe reuse of slurry and pond effluent; farm-level nutrient and greenhouse gas accounting; decision-support tools for smallholders."]),
  ],
  metrics: { water: 3, land: 3, capital: 2, energy: 2, complexity: 3, diversity: 5, labour: 4, urban: 1, rural: 5, env: 4 },
  metricNotes: {
    water: "Ponds and recycling add resilience; livestock also use water.",
    land: "Intensification through multi-enterprise land use rather than stacking.",
    capital: "Moderate, spread across several small structures.",
    energy: "Biogas can offset part of household energy needs.",
    complexity: "Requires coordination of several enterprises.",
  },
  assumptions: "The biogas feedstock and nutrient-loop indices are qualitative teaching constructs, not yield predictions. Real digesters, ponds and herds depend on climate, feed, scale and management.",
};

export const METRIC_DEFS = [
  ["water", "Water efficiency", "higher = more efficient"],
  ["land", "Land-use intensity", "higher = more output per area"],
  ["capital", "Capital investment", "higher = more capital needed"],
  ["energy", "Energy dependence", "higher = more dependent"],
  ["complexity", "Technical complexity", "higher = more skill needed"],
  ["diversity", "Crop diversity", "higher = broader crop range"],
  ["labour", "Labour requirement", "higher = more labour"],
  ["urban", "Urban suitability", "higher = better suited"],
  ["rural", "Rural suitability", "higher = better suited"],
  ["env", "Environmental considerations", "higher = more favourable potential footprint"],
];
export const SCORE_WORDS = ["", "Very low", "Low", "Moderate", "High", "Very high"];
export const PRESET_LABELS = { conservation: "Resource Conservation", balanced: "Balanced Operation", intensive: "Intensive Production" };
export const GLOBAL_ASSUMPTIONS = [
  "All ratings are qualitative, ordinal (1–5) teaching estimates, not measurements, and are never summed into a single ranking because the underlying units are incompatible.",
  "Performance depends on crop species, climate, growing environment, system design, management quality, production scale and the comparison baseline.",
  "Efficiency claims such as water saving are context-dependent; no universal percentage is implied.",
  "Suggested parameter ranges are illustrative teaching values for typical crops, and the simulation is not a validated crop-growth model.",
  "No research citations or field-trial results are quoted; consult peer-reviewed literature and local extension services for decisions.",
];
/** Component tooltip text for scene hotspots. */

/* ---- per-model extras: system selector (hydroponics), scene extents and interactive hotspots for the five original models ---- */
CORE.hydroponics.selects = [{ key: "system", label: "System type", def: "nft", options: [["nft", "NFT"], ["dwc", "DWC"], ["drip", "Drip"]], tip: "Switch between the three classic hydroponic designs. The 3D model, flow and guidance update." }];
CORE.vertical.extent = 8; CORE.hydroponics.extent = 11; CORE.aeroponics.extent = 7; CORE.organic.extent = 10; CORE.ifs.extent = 10;
CORE.hydroponics.hall = { w: 26, d: 18, h: 4.2, ridge: 6.8 };
CORE.vertical.hotspots = [
  { id: "vLed", p: [0, 4.55, 0.55], title: "LED grow-light bar", text: "Horticultural LEDs deliver red and blue photons matched to chlorophyll absorption. Output, spectrum and photoperiod set the Daily Light Integral; waste heat becomes an HVAC load." },
  { id: "vTray", p: [-1.2, 0.85, 0.8], title: "Growing tray", text: "A shallow tray holds plugs above a thin layer of nutrient solution beneath the leafy crop. Low volume keeps the rack light and water use small." },
  { id: "vPlants", p: [1.2, 2.55, 0.4], title: "Leafy crop canopy", text: "Lettuce and basil rosettes are compact and quick-cycling, so many crops per year fit between tiers. Canopy density affects light interception and airflow." },
  { id: "vTank", p: [3.6, 1.35, 0], title: "Nutrient reservoir", text: "Stores and mixes the nutrient solution; pH and EC are corrected here and the pump recirculates it through all tiers." },
  { id: "vMonitor", p: [-3.3, 1.2, 0.5], title: "Environmental monitoring unit", text: "Logs temperature, humidity, CO\u2082, pH and EC and feeds the controller that drives lights, HVAC and dosing pumps." },
];
CORE.hydroponics.hotspots = [
  { id: "hChannel", p: [-1.5, 1.7, -1.6], title: "Growing channels / beds", text: "NFT: sloped channels carry a thin film past the roots. DWC: floating rafts on a deep tank. Drip: slabs or bags fed by emitters." },
  { id: "hRoots", p: [1.2, 1.05, 0.8], title: "Root zone", text: "Roots absorb water and ions from the solution; the upper roots (or the air gap in DWC) gain oxygen from air. Healthy roots are white." },
  { id: "hTank", p: [4.6, 1.1, 0], title: "Nutrient reservoir", text: "Holds the recirculating solution; larger volumes buffer pH and EC changes, and an air stone raises dissolved oxygen." },
  { id: "hPump", p: [4.6, 0.75, 1.3], title: "Pump housing", text: "Lifts solution to the supply manifold; pump failure is the main NFT risk, so alarms and backup power are good practice." },
  { id: "hManifold", p: [-3.4, 1.95, 2.3], title: "Supply manifold", text: "Distributes solution from the pump to every channel; valves balance flow so the last channel gets as much as the first." },
];
CORE.aeroponics.hotspots = [
  { id: "aChamber", p: [-1.45, 2.3, 0.95], title: "Dark root chamber", text: "A sealed, opaque chamber keeps roots humid and dark. Use the Chamber Cutaway button to look inside." },
  { id: "aNozzle", p: [0, 0.95, 0.45], title: "Mist nozzle", text: "Pressurised solution atomises into fine droplets. Nozzles clog easily, so filtration and routine cleaning are essential." },
  { id: "aTank", p: [3.0, 1.15, -0.2], title: "Nutrient reservoir", text: "Collects drained solution and supplies the pump through a filter; the small volume drifts quickly, so check pH and EC often." },
  { id: "aPump", p: [3.0, 0.9, 0.9], title: "High-pressure pump", text: "Pressurises the supply line so nozzles atomise the solution on a timer." },
  { id: "aLid", p: [0, 2.85, 0.95], title: "Plant collars and lid", text: "Collars support each crown and seal the chamber so light stays out and humidity stays in." },
];
CORE.organic.hotspots = [
  { id: "oBed", p: [-2.5, 1.0, -1.9], title: "Raised bed (tomato)", text: "Raised beds improve drainage and root-zone depth; mulch and compost are applied on top, with companion flowers attracting beneficials." },
  { id: "oLegume", p: [1.2, 0.95, -1.9], title: "Legume bed", text: "Legumes host Rhizobium in root nodules that fix atmospheric nitrogen, a core nutrient source in organic rotations." },
  { id: "oCompost", p: [-4.6, 1.0, 3.05], title: "Compost bin", text: "Aerobic decomposition turns residues and manure into stable organic fertilizer." },
  { id: "oChannel", p: [2.5, 0.6, 2.1], title: "Irrigation channel", text: "Delivers water to beds with limited loss when well maintained." },
  { id: "oHedge", p: [0, 1.2, -3.9], title: "Hedgerow", text: "Windbreak, habitat for beneficial insects and birds, and a source of biomass for mulch and compost." },
];
CORE.ifs.hotspots = [
  { id: "iCrop", p: [-3.2, 0.75, -1.6], title: "1 \u00b7 Crop zone", text: "Crops and fodder; receives compost and digester slurry and supplies residues to livestock." },
  { id: "iLivestock", p: [3.3, 1.5, -2.6], title: "2 \u00b7 Livestock unit", text: "Converts residues to milk and manure; manure feeds compost and biogas." },
  { id: "iPond", p: [3.4, 0.6, 2.3], title: "3 \u00b7 Fish pond", text: "Produces fish, stores water and receives and recycles nutrients." },
  { id: "iCompost", p: [-0.6, 0.8, 2.4], title: "4 \u00b7 Compost unit", text: "Processes manure and residues into compost for the fields." },
  { id: "iBiogas", p: [0.2, 1.5, -0.2], title: "5 \u00b7 Biogas digester", text: "Anaerobic digestion yields biogas for cooking and nutrient-bearing slurry. The dome grows with feedstock supply." },
];
