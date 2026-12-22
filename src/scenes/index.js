import { lazy } from "react";
import { AeroponicsScene, HydroponicsScene, IntegratedFarmScene, OrganicFarmScene, VerticalFarmScene } from "./core.jsx";

/**
 * Scene registry. The five original scenes ship in the main chunk; every other scene is lazy-loaded from its group file.
 * models.jsx exports `SCENES = { [modelId]: Component }`.
 */
const CORE_SCENES = { vertical: VerticalFarmScene, hydroponics: HydroponicsScene, aeroponics: AeroponicsScene, organic: OrganicFarmScene, ifs: IntegratedFarmScene };
const cache = {};
export function sceneFor(id) {
  if (CORE_SCENES[id]) return CORE_SCENES[id];
  if (!cache[id]) cache[id] = lazy(() => import("./models.jsx").then((m) => ({ default: m.SCENES[id] || (() => null) })));
  return cache[id];
}
