# 🌱 AGRIVERSE 3D

**An interactive 3D laboratory for agricultural science**
Designed & Developed by **Kovid Dutt Sharma**

## Why I built it

Farming is easier to understand when you can see it working. Diagrams show what a drip line or a soil profile looks like, but not what changes when you turn up the heat or cut the water. I built AGRIVERSE 3D so that anyone can open a model, move a slider and watch what happens.

## How I built it

I built this project from scratch and led the major work on it, from the idea to the finished website.

1. **Planning:** I decided what the platform should teach and grouped the topics into four areas.
2. **Research:** I researched the farming practices and decided what each model should explain: its principles, working, parts, uses and limitations.
3. **3D models:** The scenes are built in code from shapes, textures and animation.
4. **Interaction:** Every model has sliders, presets, status feedback and labelled parts.
5. **Design:** A paper field-notebook style with three themes, made to feel hand-crafted.
6. **Testing and refining:** I ran builds and fixed problems in layout, models and navigation.

## What's inside

| Area | Models |
|---|---|
| Farming systems | Traditional, Greenhouse, Vertical, Integrated Farming, Precision, Organic, Zero Tillage |
| Farm technologies | Hydroponics (NFT, DWC, Drip), Aeroponics, Aquaponics, Drip, Sprinkler, Rainwater Harvesting, Automated Greenhouse |
| Soil and resources | Soil Profile, Erosion, Composting, Vermicomposting, Watershed, Soil Moisture |
| Horticulture and allied | Orchard, Mushroom, Beekeeping, Nursery, Fruit & Vegetable, Dairy, Poultry, Fish |

**Also:** model comparison, glossary, scientific and presentation modes, snapshots, notes export, saved progress and a reduced-motion setting.

## Built with

React · Vite · Three.js (React Three Fiber, Drei) · Tailwind CSS · Framer Motion · Recharts · Lucide

## Project structure

```
src/
  data/     model content and settings
  scenes/   3D scenes
  views/    landing, library, comparison, glossary, about
  theme/    colour themes
```

## A note on accuracy

This is an educational project. Scores, slider ranges and simulation results are illustrative teaching values, not farming advice.

## Author

**Kovid Dutt Sharma**