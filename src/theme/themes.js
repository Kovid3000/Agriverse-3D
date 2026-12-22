/**
 * Visual themes. `css` values become CSS custom properties on <html>; `three` configures the 3D environment
 * (sky, sun, fog, ground and room colours) so the 3D viewport matches the interface.
 */
export const THEMES = {
  botanical: {
    id: "botanical", name: "Field Notes", blurb: "Cream paper, leaf green and tomato.", swatch: ["#2F6B3C", "#E4572E", "#F6F1E4"],
    css: { "--bg": "#F6F1E4", "--bg-2": "#EDE5D0", "--surface": "#FFFCF4", "--surface-2": "rgba(31,42,30,0.06)", "--line": "rgba(31,42,30,0.2)", "--ink": "#1F2A1E", "--muted": "#56614F", "--faint": "#7C8572", "--acc": "#2F6B3C", "--acc-2": "#E4572E", "--acc-ink": "#FFFDF6", "--shadow": "#1F2A1E" },
    three: { sun: [8, 14, 6], sunColor: "#fff1d6", sunI: 2.1, turb: 4, rayleigh: 1.4, mie: 0.006, mieG: 0.8, fog: "#bfe3cf", hemiSky: "#cfe9ff", hemiGround: "#4a6b3f", amb: 0.35, grass: "#5fa04a", dirt: "#8a6a45", hills: ["#6fae62", "#5d9a55", "#4b8449"], roomWall: "#1a2f2a", roomFloor: "#0d1f1a", roomTone: "#e6f3ff", env: 0.7 },
  },
  futuristic: {
    id: "futuristic", name: "Night Shift", blurb: "Ink blue with electric sky and coral.", swatch: ["#6CC4F5", "#FF8A65", "#111A2E"],
    css: { "--bg": "#111A2E", "--bg-2": "#17223B", "--surface": "#1C2945", "--surface-2": "rgba(255,255,255,0.07)", "--line": "rgba(255,255,255,0.18)", "--ink": "#F4F1E8", "--muted": "#B5BDD1", "--faint": "#8791AC", "--acc": "#6CC4F5", "--acc-2": "#FF8A65", "--acc-ink": "#0C1324", "--shadow": "#05080F" },
    three: { sun: [-6, 11, 9], sunColor: "#dbe6ff", sunI: 1.7, turb: 8, rayleigh: 2.6, mie: 0.004, mieG: 0.7, fog: "#9fb4e6", hemiSky: "#a9c4ff", hemiGround: "#3b4a73", amb: 0.4, grass: "#4f9a7a", dirt: "#6d6a8a", hills: ["#5a8fb0", "#4a7aa3", "#3d6690"], roomWall: "#141c42", roomFloor: "#0a1030", roomTone: "#cfe0ff", env: 0.85 },
  },
  harvest: {
    id: "harvest", name: "Harvest", blurb: "Butter yellow, plum and terracotta.", swatch: ["#B4472A", "#6B3E75", "#FBE7B0"],
    css: { "--bg": "#FBE7B0", "--bg-2": "#F6DA8C", "--surface": "#FFF6D9", "--surface-2": "rgba(60,30,10,0.07)", "--line": "rgba(60,30,10,0.24)", "--ink": "#3A2013", "--muted": "#73503A", "--faint": "#93705A", "--acc": "#B4472A", "--acc-2": "#6B3E75", "--acc-ink": "#FFF8E6", "--shadow": "#3A2013" },
    three: { sun: [12, 7, 5], sunColor: "#ffd9a0", sunI: 2.3, turb: 6, rayleigh: 2.2, mie: 0.01, mieG: 0.85, fog: "#f0cfa0", hemiSky: "#ffe2b8", hemiGround: "#6b4a2a", amb: 0.4, grass: "#a3a84a", dirt: "#9a6a3c", hills: ["#b49a4f", "#9d8a45", "#85773d"], roomWall: "#3a2314", roomFloor: "#1a0f08", roomTone: "#ffe9cc", env: 0.75 },
  },
};
export const THEME_ORDER = ["botanical", "futuristic", "harvest"];
