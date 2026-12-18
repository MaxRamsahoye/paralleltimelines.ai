# paralleltimelines.ai

Live: https://maxramsahoye.github.io/paralleltimelines.ai/

**Parallel Timelines: changing how we strategically relate to AI timelines.** Current release: **v2**. v1 is kept at `/v1/`.

A multi-timeline map of AI safety and governance interventions. Instead of planning for a single median date, the site splits the future into five illustrative timelines (Sprint, Rush, Stride, Long Haul, Plateau) and scores 24 interventions in each. It then shows which are robust, which are short or long bets, and which must start now because of their lead times.

## Pages

- **v2 (homepage, `/`)**: *How long until RSI?* An interactive timeline of AI safety and governance interventions. Drag the RSI marker (the point of recursive self-improvement, after which humans may lose control) and three things update: threat-model priorities (severity × chance it bites before RSI × how unprepared we would be), how those priorities shift as the window grows, and the ranked intervention timeline. In that timeline, bars show lead time, and anything that would land after RSI is hatched. ★ marks interventions that stay in the top six for every window from 2 to 15 years. The window is saved in the URL (`#w=6`).
- **v1 (`/v1/`)**: the article (`/v1/`) and the five-world diagram (`/v1/diagram/`).

## Structure

```
index.html              v2 page (homepage)
assets/v2-data.js       v2 threat models, interventions and parameters (edit this to re-score)
assets/v2.css           v2 styles
assets/v2.js            v2 interactivity (no dependencies, no build step)
v1/index.html           v1 article
v1/diagram/index.html   v1 diagram
assets/article.*        v1 article styles and script
assets/diagram.*        v1 diagram styles and script
assets/data.js          v1 data
assets/fonts/           ET Book (MIT) and IBM Plex Mono (OFL), self-hosted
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
