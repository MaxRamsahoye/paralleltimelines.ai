# paralleltimelines.ai

Live: https://maxramsahoye.github.io/paralleltimelines.ai/

**Parallel Timelines: changing how we strategically relate to AI timelines.** Current release: **v1** (git tag `v1`).

A multi-timeline map of AI safety and governance interventions. Instead of planning for a single median date, the site splits the future into five illustrative timelines (Sprint, Rush, Stride, Long Haul, Plateau) and scores 24 interventions in each. It then shows which are robust, which are short or long bets, and which must start now because of their lead times.

## Pages

- **Diagram (`/diagram/`)**: a single full-screen page built around a horizontal timeline. Five parallel lanes (Sprint → Plateau) share one year axis. Each lane ends at its own deadline, the year AI R&D is automated, and lane height is your credence. Drag the **start line** (or press ▶) and every intervention pays off at start + lead time. Where its maturity column falls after a world's deadline, its dots go hollow. The dock below shows the cost of waiting, the interventions grouped by robustness class, and a detail card. Credences and start year are saved in the URL, so views can be shared.
- **Article (homepage, `/`)**: the long-form scrolling site with the full argument (Median Trap, Five Worlds, the Map, robustness plane, lead times, postures, signposts, principles).

## Structure

```
index.html            article page (homepage)
assets/diagram.css    diagram styles
assets/diagram.js     diagram interactivity (no dependencies, no build step)
diagram/index.html    diagram page
assets/article.css    article styles
assets/article.js     article interactivity
assets/data.js        shared: timelines, interventions, scores, signposts (edit this to re-score)
assets/fonts/          ET Book (MIT) and IBM Plex Mono (OFL), self-hosted
```

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

It is a static site with no build step. GitHub Pages publishes it straight from the `main` branch (Settings → Pages → Deploy from a branch), so every push to `main` goes live.

## Contributing

All scores live in `assets/data.js`. They are illustrative 0–3 judgements, not a forecast. Open a pull request to re-score an intervention, add a new one or propose a signpost.

Design inspired by the scenario sites AI 2027 and AI 2040. Independent and not affiliated with their authors.
