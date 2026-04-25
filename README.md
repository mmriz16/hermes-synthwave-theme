# Synthwave — Hermes Dashboard Theme + Plugins

A retro-futuristic neon theme for the [Hermes Agent](https://hermes-agent.nousresearch.com/) web dashboard, with two companion plugins: a **vertical sidebar navigation** and a comprehensive **session analytics dashboard**.

![Overview](screenshots/overview-insights.png)

## What's Included

### 1. Synthwave Theme (`synthwave.yaml`)
- **Deep violet canvas** (`#0b0015`) with animated mesh gradient blobs (80–120px blur)
- **Electric pink** (`#ff2975`) primary + **Cyan** (`#00f0ff`) accent
- **Exo 2** + **JetBrains Mono** typography
- **Cockpit layout** with sidebar navigation (hides top nav tabs)
- Glassmorphism cards, neon glow on focus/hover, subtle scanlines
- Custom scrollbar, selection color, badge glow effects
- WCAG AA compliant contrast ratios

### 2. Synthwave Nav Plugin (`synthwave-nav/`)
Replaces the horizontal top nav with a clean vertical sidebar menu:
- All dashboard pages listed with Lucide icons
- Active state indicator (pink left bar + glow)
- Auto-detects plugin tabs
- Hides the built-in Strike Freedom cockpit sidebar
- Brand header with "SYNTHWAVE / HERMES AGENT"

### 3. Hermes Analytics Plugin (`hermes-analytics-plugin/`)
Full-featured analytics dashboard with 4 tabs:

**Overview** — Stats cards, GitHub-style activity heatmap, model usage donut, source breakdown, hourly distribution

**Token Usage** — Daily token timeline (input/output/reasoning), model token breakdown bars

**Costs** — Cost timeline, cost-per-model donut

**Sessions** — Table of 50 recent sessions with metadata

Backend API queries `state.db` directly — real data, zero external dependencies, pure SVG charts.

## Screenshots

### Status Page with Sidebar Nav
![Status](screenshots/status.png)

### Analytics Overview
![Analytics Overview](screenshots/overview-insights.png)

### Token Usage
![Token Usage](screenshots/token-usage.png)

### Sessions Table
![Sessions](screenshots/sessions-table.png)

## Installation

```bash
# 1. Install the theme
cp synthwave.yaml ~/.hermes/dashboard-themes/

# 2. Install the sidebar nav plugin
cp -r synthwave-nav ~/.hermes/plugins/

# 3. Install the analytics plugin
cp -r hermes-analytics-plugin ~/.hermes/plugins/hermes-analytics

# 4. Rescan plugins (API routes need dashboard restart)
curl http://127.0.0.1:9119/api/dashboard/plugins/rescan
sudo systemctl restart hermes-dashboard  # or: hermes dashboard

# 5. Activate the theme
# Open dashboard → click theme switcher → select "Synthwave"
```

## Directory Structure

```
.
├── synthwave.yaml                     # Theme definition
├── synthwave-nav/                     # Sidebar navigation plugin
│   └── dashboard/
│       ├── manifest.json
│       └── dist/
│           ├── index.js
│           └── style.css
├── hermes-analytics-plugin/           # Analytics dashboard plugin
│   └── dashboard/
│       ├── manifest.json
│       ├── plugin_api.py              # Backend API (FastAPI)
│       └── dist/
│           ├── index.js               # Frontend UI (IIFE)
│           └── style.css
└── screenshots/
```

## Technical Highlights

- **Zero dependencies** — No npm, no bundler, no chart libraries. Pure JS + SVG
- **Theme-aware** — All plugins use CSS custom properties from the active theme
- **Real data** — Analytics queries `state.db` directly via SQLite
- **Responsive** — Grid layouts adapt to screen sizes
- **Modern mesh gradient** — 4 animated blobs with 80–120px blur
- **WCAG AA** — All text meets 4.5:1 contrast minimum

## Requirements

- Hermes Agent v0.11.0+ (dashboard plugin & theme system)
- Python 3.10+ (analytics backend)

## License

MIT
