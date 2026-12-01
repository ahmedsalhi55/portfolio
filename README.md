# AHMED.SYS — a motherboard you can explore

**The interactive 3D portfolio of [Ahmed Salhi](https://www.linkedin.com/in/ahmed-salhi-188405298/), junior software engineer.**

The whole site is a floating motherboard. Every component on the board is a section of the portfolio, and a couple of them are playable.

![AHMED.SYS — day mode](docs/screenshot-day.jpg)

<p align="center"><img src="docs/screenshot-night.jpg" width="49%" alt="Night mode"> <img src="docs/screenshot-stack.jpg" width="49%" alt="Stack Overflow mini-game"></p>

---

## The board

| Component | Section | What you can do |
| --- | --- | --- |
| 🖥️ BIOS POST screen | Intro | Boot with or without sound, or skip straight to a plain résumé |
| 🧠 **U1 · CPU** + cooler | About | Read my bio as a component *datasheet*: pin diagram, "absolute maximum ratings", die photo (my portrait) |
| 📺 **LCD1 · TFT display** | AgriSmart | A little portrait TFT wired to the board, showing our SmartSDG podium photo. Click it to open AgriSmart |
| 🎴 **PCIe expansion cards** | Projects | Each card is a project. Click one and it slides out of its slot |
| 🧱 **STACK** pad | Skills | Play **Stack Overflow**: every block is one of my skills |
| 💾 **RAM sticks** | Journey | My timeline, rendered as `git log` |
| 🔬 **J_DBG** logic analyzer | Debug | Play **Bug Hunt**: squash bugs before they reach the CPU |
| 📡 **ETH0** + antenna | Contact | Ping me, find my links, or send a "packet" (email) |

## Featured projects

| | Project | What it is |
| --- | --- | --- |
| 🥈 | **[AgriSmart](https://github.com/ahmedsalhi55/agrismart)** | Satellite + AI farm companion for Tunisian farmers (Arabic / French). Sentinel-2 vegetation anomalies, honest photo diagnosis for 16 crops, forecast-based advice. **2nd place at the SmartSDG Hackathon.** |
| | **[CareerAI](https://github.com/ahmedsalhi55/careerai)** | Multi-agent study & career advisor: 4 specialist agents, 6 LangGraph architectures compared over 120 evaluation runs, runs locally on Ollama. |
| | **[Docker Log Analyzer](https://github.com/ahmedsalhi55/docker-log-analyzer)** | Reads your Docker containers' logs and has an LLM (Claude or Ollama) explain the errors and suggest fixes. |

None of them is deployed. They live in what I lovingly call the GitHub graveyard. Type `graveyard` in the site's terminal to pay your respects.

## Controls

| Input | Action |
| --- | --- |
| Left-drag | Rotate |
| Right-drag (or <kbd>Shift</kbd> + drag) | Move across the board: left, right, forward, back |
| <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> (<kbd>Z</kbd> <kbd>Q</kbd> <kbd>S</kbd> <kbd>D</kbd> on AZERTY) | Walk around the board (hold <kbd>Shift</kbd> to go faster) |
| <kbd>Q</kbd> / <kbd>E</kbd> | Turn left / right |
| Scroll | Zoom |
| <kbd>←</kbd> <kbd>→</kbd> | Previous / next section |
| <kbd>Esc</kbd> | Close the panel, then back to the overview |
| <kbd>`</kbd> | Open the terminal |
| <kbd>N</kbd> · <kbd>M</kbd> · <kbd>R</kbd> | Night mode · sound · plain résumé |
| Touch | One finger rotates, two fingers move and zoom, tap a component |

## Easter eggs

There are a lot of them, plus **12 achievements** to unlock (🏆 in the top bar). A few hints:

- That CPU fan looks clickable…
- Some components are removable. Should they be?
- Developers love keyboards. So does this site.
- Someone on the board is a very good listener.
- 30 lives, anyone?

👉 **Full spoilers: [EASTER_EGGS.md](EASTER_EGGS.md)**

---

## Tech

- **Vite + React 19 + TypeScript**
- **[React Three Fiber](https://r3f.docs.pmnd.rs/)** + **drei** for the 3D scene, camera controls, text and HTML labels
- **postprocessing**: N8AO ambient occlusion, bloom, ACES tone mapping, vignette
- **zustand** for app and game state
- **No 3D models, no audio files.** Every mesh is procedural, and every sound is synthesised live with the Web Audio API.

### How it's built

| Piece | How |
| --- | --- |
| PCB surface | Painted at runtime on a 2800 px canvas: solder mask gradient, copper pours, vias, silkscreen outlines, labels, stickers |
| Traces & data | Manhattan routes with 45° corners, merged into one mesh; "packets" are instanced meshes flowing along them, faster when the CPU is overclocked |
| Components | Built from rounded boxes, cylinders and tubes; passives are instanced and scattered with keep-out zones |
| Camera | `camera-controls` with one preset per section, focal offsets so the subject clears the panel (side panel on desktop, bottom sheet on mobile), free roam limited to the board |
| Day / night | One eased `nightFactor` drives shared materials, lights, the sky shader and bloom |
| Stack Overflow | Classic stacking game: overlap trimming, falling off-cuts, perfect-drop combos that grow the block back, camera follows the tower |
| Bug Hunt | Bugs spawn on the board edges, steer towards the CPU with a wobble and climb over components using a height map |
| Performance | Instancing and merged geometry, adaptive pixel ratio, lighter post-processing on phones and slow GPUs |
| Accessibility | Plain-HTML résumé mode (also used when WebGL is unavailable), keyboard navigation, `prefers-reduced-motion` respected, printable résumé |

### Project structure

```
src/
  content/profile.ts   ← all the text: bio, skills, projects, journey, links
  store.ts             app state, sections, achievements
  audio/sfx.ts         Web Audio synthesiser (clicks, fan, POST beep, …)
  three/
    Experience.tsx     scene, lights, sky, post-processing
    CameraRig.tsx      section cameras + free navigation
    Board.tsx          PCB slab + painted silkscreen texture
    Traces.tsx         copper traces + flowing packets
    parts/             CPU, RAM, PCIe cards, TFT display, network, BIOS, duck, passives…
    games/             Stack Overflow + Bug Hunt
  ui/                  boot screen, HUD, datasheet panels, terminal, résumé, toasts
```

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Make it yours

Everything personal lives in **[`src/content/profile.ts`](src/content/profile.ts)**: name, bio, skills, projects (with card colours, status and awards), journey and contact links.
The portrait is `public/me.jpg` (`photo`) and the TFT screen shows `public/smartsdg.jpg` (`screenPhoto`, 4:5 portrait). If a file is missing, a monogram is shown instead.
To add a downloadable CV, put `cv.pdf` in `public/` and set `contact.cv: '/cv.pdf'`.

## Deploy

It's a static site, so `dist/` can be hosted anywhere: Vercel or Netlify (build command `npm run build`, output folder `dist`), or GitHub Pages.

---

<p align="center">Designed & assembled by <b>Ahmed Salhi</b> · <a href="mailto:ahmedsalhi552004@gmail.com">ahmedsalhi552004@gmail.com</a> · <a href="https://github.com/ahmedsalhi55">GitHub</a> · <a href="https://www.linkedin.com/in/ahmed-salhi-188405298/">LinkedIn</a></p>
