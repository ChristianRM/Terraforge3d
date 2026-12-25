# TerraForge 3D

**Interactive WebGL Engine & Shader Deconstructor for Game Devs**

🚀 **Live Demo:** https://christianrm.github.io/Terraforge3d/

Explore 3D render styles, lighting layers, biomes, weather, and camera presets in real time—then copy a ready-to-paste **AI Game Prompt** or shareable scene URL (`#cfg=...`) for collaborators.

## ✨ Features

- **1-Click Vibes & Surprise Me:** Instant presets (*Golden Rally*, *Cyberpunk Rain*, *PS1 Rally '98*, *Anime Drift*, *Arctic Recon*).
- **Render Styles & Lens Filters:** *Photorealistic PBR*, *Toon / Cel-Shaded*, *Low-Poly*, *Retro PSX 32-bit*, *Synthwave / Neon*, *Wireframe / Blueprint*, plus *Cinematic*, *CRT / VHS*, *Noir*, *Night Vision*, and *Thermal* filters.
- **11 Deconstruct Render Layers:** Toggle *Procedural Noise*, *Normal Mapping*, *Roughness Map*, *Ambient Occlusion*, *Soft Shadows*, *Fresnel Rim Light*, *Planar Reflection*, *Water Caustics*, *Volumetric Fog*, *Emissive Bloom*, and *ACES Tone Mapping* in real time.
- **Before / After Compare Wipe:** Interactive split-screen divider comparing a raw flat baseline against your active render stack.
- **4 Biomes, 4 Vehicles & 4 Cameras:** *Mud & River Ford*, *Asphalt Highway*, *Desert Dunes*, *Snowy / Icy Pass*; drive with `W-A-S-D` / Arrow keys or touch-drag steering on mobile.
- **Copy Prompt for Agent & Share Link:** Generates an ES/EN prompt with a glossary of active terms, or encodes the scene in `#cfg=` for collaboration.

## 🛠️ Development

```bash
npm install
npm run dev       # Local dev server
npm run build     # TypeScript + Vite production build
npm run test:e2e  # Playwright mobile smoke tests
```
