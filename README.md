# Maths Mayhem 2.0

An installable PWA mathematical learning platform for VTU CSE Semester 1, course **1BMATS101: Calculus and Linear Algebra**.

## Key Features

- **17 Step-by-Step Mathematical Solvers** across Modules 1–5 with searchable VTU topic selection and 2D/3D plots
- **Formula Reference Centre** with KaTeX notation, VTU MATDIP Handbook coverage verification, bookmarks, and **Downloadable A4 Formula Book PDF** (complete & module-wise)
- **5-Module Practice Centre** with 51 Easy, Medium, and Difficult problems, progress tracking, and structured 4-step solutions
- **Installable Progressive Web App (PWA)** with `manifest.webmanifest`, service worker offline caching, and Android Chrome installation support
- **Burgundy + Cream Design System** with coordinated Light and Dark modes

## Run locally

**Requirements:** Node.js 22 or later and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000/MathsMayhem/` in your browser.

## Production build

```bash
npm run lint
npm run build
npm run preview
```

The production files are generated in `dist/`.

## GitHub Pages deployment

This repository is configured for the GitHub Pages project URL:

`https://homesun001.github.io/MathsMayhem/`

The Vite base path (`/MathsMayhem/`) is set in `vite.config.ts`. The workflow in `.github/workflows/static.yml` installs dependencies, builds the site, and deploys the `dist/` folder whenever a commit is pushed to `main`.

In the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.

## Project structure

- `index.html` — Vite entry HTML with PWA manifest and favicons.
- `public/manifest.webmanifest` & `public/sw.js` — PWA manifest, icons, and offline service worker.
- `src/main.tsx` — React application entry point and service worker registration.
- `src/App.tsx` — Application shell and 7-section navigation (`Home`, `Syllabus`, `Equation Solver`, `Practice`, `Formula Sheet`, `History`, `Settings`).
- `src/components/` — Reusable UI components, KaTeX renderer, TopicPicker, and views.
- `src/engine/mathSolvers.ts` — 17 symbolic, calculus, vector, and linear algebra solvers.
- `src/data/` — VTU 1BMATS101 syllabus, verified formula database, and 5-module practice bank.
- `src/utils/formulaPdf.ts` — A4 KaTeX Formula Book PDF generator.
