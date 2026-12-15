# paralleltimelines.ai

Live: https://maxramsahoye.github.io/paralleltimelines.ai/

**Parallel Timelines: changing how we strategically relate to AI timelines.**

A multi-timeline map of AI safety and governance interventions. Instead of planning for a single median date, the site splits the future into five illustrative timelines (Sprint, Rush, Stride, Long Haul, Plateau) and scores 24 interventions in each. It then shows which are robust, which are short or long bets, and which must start now because of their lead times.

## Features

- **Scroll-driven timeline visual.** A halftone arrival-density field with five capability curves. The world you are reading about is highlighted, along with which interventions are still in time for it.
- **Credence sliders and presets.** Every ranking on the page is recalculated from your weights.
- **The Map.** An intervention × timeline matrix with filters, sorting and expandable reasoning.
- **Robustness plane.** Value in short worlds against value in long worlds, with four kinds of intervention.
- **Lead-time chart.** When each intervention would pay off if started now, against each world's deadline.
- **Postures.** Compares All-in-Sprint, Bet-the-Median, Long-Game and Parallel portfolios under your credences.
- **Signposts.** Click one to apply its update to your credences.

## Structure

```
index.html          page and narrative
assets/data.js      timelines, interventions, scores, signposts (edit this to re-score)
assets/app.js       interactivity (no dependencies, no build step)
assets/style.css    Tufte-paper typographic system
assets/fonts/       ET Book (MIT) and IBM Plex Mono (OFL), self-hosted
```

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

It is a static site. `.github/workflows/pages.yml` deploys it to GitHub Pages on every push to `main`. In the repository settings, set Pages → Source to "GitHub Actions". Any static host (Netlify, Vercel, Cloudflare Pages) also works with no build step.

## Contributing

All scores live in `assets/data.js`. They are illustrative 0–3 judgements, not a forecast. Open a pull request to re-score an intervention, add a new one or propose a signpost.

Design inspired by the scenario sites AI 2027 and AI 2040. Independent and not affiliated with their authors.
