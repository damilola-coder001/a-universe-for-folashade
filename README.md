# ✦ A Universe Made for You

A single-page, cinematic birthday experience dedicated to **Folashade**.
Enter a private night-sky universe, discover glowing stars, watch a
constellation form, and celebrate a star-born birthday reveal.

## Run it

Option A — **just open it (no server needed)**

Double-click **`A-Universe-For-Folashade.html`** at the project root. It's a
fully self-contained single file (all JS + CSS inlined) that is regenerated
by `npm run build`, so it works straight from disk over `file://`.

> The `index.html` at the project root is the **Vite development entry** — it
> won't render if you open it directly in a browser, because browsers block
> ES-module loading over `file://`. Always use the built single-file page
> (above) or run a local server (Option B).

Option B — **run a local server (for development)**

```bash
npm install     # or: npm install --include=optional  (esbuild binary)
npm run dev     # develop locally at http://localhost:5173
npm run build   # rebuild the self-contained single-file page -> /dist/index.html
npm run preview # preview the production build
```

## Edit everything (no code digging needed)

All copy lives in one file — **`src/config.js`**:

- name, opening text, welcome, button label
- the special-star messages (`specialStars`)
- `foundAll` / `forgotten` lines
- `birthdayText`, `revealNote`
- the final card lines
- `starDiscoveryCount` (how many special stars appear)
- `music` toggle

The star colours, nebulae and visual palette are also in `src/config.js`.

## Tech

- **React + Vite** — fast, portable single-page app
- **Three.js** (custom GLSL shader starfield) — thousands of drifting,
  twinkling points in a single draw call; special stars, a progressive
  heart constellation, and stars that gather to spell the birthday text
- **GSAP** — camera zooms, constellation reveal, particle morphing
- **Framer Motion** — effortless UI fades and reveals
- **Tailwind CSS** — clean, responsive styling
- **WebAudio** — subtle ambient pad generated in-browser (no audio file)
- **Graceful degradation** — auto-detects WebGL; falls back to a pure-CSS
  twinkling starfield on unsupported devices, and respects
  `prefers-reduced-motion`.

## Structure

```
src/
  config.js           <-- edit all content here
  App.jsx             <-- scene state machine + overlays
  three/              <-- Three.js engine, shaders, helpers
  components/         <-- Starfield, Intro, StarModal, HUD, overlays...
  hooks/              <-- device capability + ambient audio
```