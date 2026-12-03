# Planet Watch

**A live 3D globe showing the world's earthquakes and the International Space Station in real time.**

![Planet Watch: a 3D globe with earthquake markers, the ISS card, world clocks and an earthquake timeline](docs/demo.png)

## What it is

Planet Watch is a live dashboard built around a 3D Earth:

- **Earthquakes** from the US Geological Survey appear as glowing spikes, sized and coloured by magnitude, with ripples on recent ones. Choose the last hour, day, week, or significant quakes this month. Filter by magnitude or place, and replay them on a timeline.
- **The ISS** is tracked live every few seconds, with its orbit ring, trail, speed, altitude and whether it's in sunlight. Press **Follow** to fly the camera along with it.
- **Day and night:** the terminator line is drawn from the real position of the sun, and city lights glow on the night side.
- **World clocks** show cities you choose, with a sun or moon icon for day or night.

## Why it exists

Live public data is fascinating but usually locked in tables and long lists. Seeing **72 earthquakes on a globe**, clustered along the Pacific "Ring of Fire", or watching the space station cross an ocean in minutes, makes the data real. It's also a showcase of what modern web graphics can do with free public APIs and no backend.

## Who it's for

- **Curious people:** "Was that a quake? Where's the space station right now?"
- **Students and teachers** of geography and earth science, to show plate boundaries and orbits.
- **Developers** looking for a real-world example of React Three Fiber, custom shaders and live data.

## Features

### Earthquakes
- USGS feeds for the past hour (all), day (M2.5+), week (M4.5+) or significant quakes this month.
- Minimum-magnitude slider, place search and sort (newest or strongest).
- Click a quake to fly to it and see its details: magnitude, place, time, depth, energy released (as tons of TNT) and how many people reported feeling it.
- **Insights tab:** quakes by magnitude, by depth (shallow, intermediate, deep) and the most active regions.
- **Timeline:** a histogram of the period. Scrub through it, or press **Replay** to watch quakes appear in order.

### Space station
- Live position about every 4 seconds, with a trail, the full orbit ring and a tether line to the ground.
- Speed, altitude, orbit period, and whether it's in sunlight or Earth's shadow.
- **Follow** mode, and distance from your location if you allow it.

### Globe
- 90,000 land dots, ocean glint, an atmosphere glow and city lights on the night side.
- Layer toggles for quakes, ISS, borders and city labels; full-screen mode.

<img src="docs/mobile.png" alt="Planet Watch on a phone" width="300" />

## Tech stack

| Technology | What it's used for |
|---|---|
| [React 19](https://react.dev) + TypeScript | UI and data hooks |
| [Vite 6](https://vite.dev) | Dev server and production build |
| [Three.js](https://threejs.org) via [React Three Fiber](https://r3f.docs.pmnd.rs) | The globe, markers, orbit and camera |
| Custom GLSL shaders | Ocean with sun glint, day/night line, atmosphere, earthquake ripples |
| [@react-three/drei](https://github.com/pmndrs/drei) | Orbit controls, stars, HTML labels |
| [@react-three/postprocessing](https://github.com/pmndrs/react-postprocessing) | Bloom |
| [d3-geo](https://github.com/d3/d3-geo) + [topojson-client](https://github.com/topojson/topojson-client) + [world-atlas](https://github.com/topojson/world-atlas) | Drawing land and borders to decide where the land dots go |
| [Motion](https://motion.dev) | Panels, intro and popups |
| **USGS Earthquake API** | Live earthquake GeoJSON feeds (free, no key) |
| **wheretheiss.at API** | Live ISS position (free, no key) |

Fonts: Archivo and IBM Plex Mono (Google Fonts).

## How it works (short version)

- **Land dots:** 90,000 points are spread evenly over the sphere. Each is kept only if it falls on land in a hidden map drawn from world-atlas with d3-geo.
- **Sun position:** the point where the sun is directly overhead is computed from the current time, then fed to the shaders for lighting and city lights.
- **Earthquake markers:** one instanced mesh draws every spike, and a second draws the ripple rings, so thousands of quakes stay fast.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static files in dist/
```

It needs an internet connection for the live data.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Play or pause the replay |
| `F` | Follow the space station |
| `R` | Reset the view |
| `/` | Filter earthquakes by place |
| `←` `→` | Step through the timeline (when focused) |
| `Esc` | Close details and menus |

## Project structure

```
src/
  App.tsx            layout, intro, shortcuts, layers
  data.ts            USGS and ISS data hooks
  geo.ts             coordinates, sun position, distances
  cities.ts          world clock cities
  scene/             Earth, Quakes, IssLayer, SurfaceLabel, Scene (camera)
  ui/                FeedPanel, Insights, Timeline, IssCard, Clocks, QuakeDetail
```

## Data credits

- Earthquake data: [U.S. Geological Survey](https://earthquake.usgs.gov/earthquakes/feed/)
- ISS position: [wheretheiss.at](https://wheretheiss.at)
- Map shapes: [Natural Earth](https://www.naturalearthdata.com) via world-atlas
