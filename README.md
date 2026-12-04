# Dodona Manor Welcome Center — 3D Architectural Fly-Through

Interactive Three.js 3D architectural model and browser fly-through tour for the George C. Marshall International Center's Dodona Manor Welcome Center, built from architectural sheets (`A101`–`A301`) and concept renderings.

## Features
- **3 Navigation Modes**: Guided Tour (9 camera stops + Auto-Fly), Walk / Fly (`WASD`/Arrows, `Q`/`E`, `Shift`), and Orbit / Dollhouse.
- **Architectural Toggles**: Cutaway Roof, animated accordion Bi-Folding Glass Walls, X-Ray Basement (`A102`), Room Labels, Furniture, and live `A101` Floorplan Minimap.
- **Lighting Presets**: Afternoon Sun, Morning Light, Golden Hour, and Evening Glow.
- **Clean Screenshot Mode**: Hide all HUD controls (`H` or **Hide Controls**) with a translucent **Show UI** restore pill in the upper-right.

## Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```
The output in `dist/` uses relative paths (`base: './'`) so it can be hosted from any subpath.
