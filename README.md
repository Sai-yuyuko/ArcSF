# ArcSF — Arcaea 99.5% & Lost Score (LS) Tracker

> **Live Web App**: [https://sai-yuyuko.github.io/ArcSF/](https://sai-yuyuko.github.io/ArcSF/)

A lightweight, local-first web tool for Arcaea players grinding **99.5% Shiny Pure** clears and reducing global ranking **Lost Score (LS)**.

All `st3` parsing runs **100% locally in your browser** via WebAssembly (`sql.js`). No backend server, no account credentials, and no save file uploads.

## Features

- **Local `st3` Import**: Drag-and-drop or browse your local Arcaea `st3` SQLite save file (read-only), with a built-in **"How to get st3?"** multi-platform export guide modal.
- **Exact 99.5% Integer Check**: Uses exact integer arithmetic (`smallPure * 200 <= totalNotes`, i.e., `maxSmallPure = floor(N / 200)`) so charts around `99.496%` are never falsely marked as cleared.
- **Server Note Count Overrides (50 Charts)**: Accounts for known client-vs-server note discrepancies (e.g., smoother arcs, special red notes, and charts requiring `MAX` for zero LS), based on data compiled in [Bilibili Column opus/1260437262033747971](https://www.bilibili.com/opus/1260437262033747971).
- **Two Priority Sorts**:
  - **Fewest Shiny PUREs Needed (↑)**: Pick the easiest charts to push over 99.5% next.
  - **Highest Estimated Recoverable LS (↓)**: Pick the charts with the highest estimated ranking gain.
- **Goal Category Filters**: Grouped filters for **Goal** (**Pending < 99.5%**, **Not MAX**), **Clear** (**Not PM**, **Not FR**), and **Grade** (**Not EX+**, **Not EX**), plus **All Scores**, with live counts (zero-count chips automatically dimmed) and a sortable **Score** column.
- **Search & Filters**: Filter by song title/artist/pack/`songId` and ranked difficulties (`FTR`, `BYD`, `ETR`, `INS`; `PST`/`PRS` are excluded as they do not count toward `#200`).
- **Configurable LS Formula**: Built-in community estimation model with adjustable parameters.
- **Bilingual UI & Dual Themes**: One-click **中文 / EN** language switcher and **Dark / Light** theme toggle.
- **Instant Demo Mode**: Preview the full workflow without uploading a save file.
- **Updatable Chart Database**: Uses an independent `public/data/charts.json` and supports loading custom `charts.json` overrides in the UI.

## LS Estimation Model

Under PM (`FAR = 0`, `LOST = 0`), with total notes $N$ and Shiny Pure rate $A = \text{shinyPerfectCount} / N$:

- Max allowed small PUREs for 99.5%: $\lfloor N / 200 \rfloor$
- Additional Shiny PUREs needed: $\max(0,\ \text{smallPure} - \lfloor N / 200 \rfloor)$
- Estimated Lost Score (community model):

$$\text{LS} = \frac{C}{4} \times \operatorname{clamp}\left(\frac{0.995 - A}{0.095},\ 0,\ 1\right)$$

> **Disclaimer**: Estimated LS is derived from a community model for prioritization and does not necessarily match hidden official ranking formulas.

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

Update bundled chart constants from the open-source dataset:

```bash
npm run sync-charts
```

## Deploying to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) automatically tests, builds with the correct repository base path, and deploys to GitHub Pages.

## Data Sources & Licensing

- **Source Code**: Licensed under the [MIT License](./LICENSE).
- **Chart Data (`public/data/charts.json`)**: Derived from [Arcaea Fan Wiki (Miraheze)](https://arcaea.miraheze.org/) (`Data:Songlist.json`, `Data:ChartConstant.json`, `Data:NoteCounts.json`, `Data:Packlist.json`) and licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See [DATA_LICENSE.md](./DATA_LICENSE.md) for full attribution and the list of modifications (merged fields, excluded `PST`/`PRS`, mapped `ratingClassAlias = 1` to `INS`, omitted artwork/designer fields).
- **Server Note Overrides (`src/data/serverNoteOverrides.ts`)**: Referenced from [Bilibili Column opus/1260437262033747971](https://www.bilibili.com/opus/1260437262033747971).
- Official jacket artwork and logos are intentionally omitted.
- Unofficial fan project, not affiliated with lowiro.
