# Synthwave — Hermes Dashboard Theme

A retro-futuristic neon theme for the [Hermes Agent](https://hermes-agent.nousresearch.com/) web dashboard. Inspired by 80s synthwave aesthetics — electric pink and cyan on deep violet.

![Status Page](screenshots/status.png)

## Features

- **Deep violet canvas** (`#0b0015`) with warm pink glow vignette
- **Electric pink** (`#ff2975`) primary accent — headings, links, active states
- **Cyan** (`#00f0ff`) secondary accent — data highlights, focus rings, code blocks
- **Exo 2** display font — geometric, futuristic, highly legible
- **JetBrains Mono** for code — clean monospace with ligatures
- **Neon glow effects** on buttons, badges, inputs, and active navigation
- **Subtle scanline overlay** for authentic retro CRT feel
- **Gradient horizon** at bottom of viewport for depth
- **Custom scrollbar** styling matching the pink accent
- **Theme-aware** — works with all built-in dashboard pages and plugins

## Screenshots

### Status
![Status](screenshots/status.png)

### Sessions
![Sessions](screenshots/sessions.png)

### Analytics
![Analytics](screenshots/analytics.png)

### Logs
![Logs](screenshots/logs.png)

### Config
![Config](screenshots/config.png)

### Skills
![Skills](screenshots/skills.png)

## Installation

```bash
# Copy the theme file to Hermes dashboard themes directory
mkdir -p ~/.hermes/dashboard-themes
cp synthwave.yaml ~/.hermes/dashboard-themes/

# Force a rescan (no restart needed)
curl http://127.0.0.1:9119/api/dashboard/plugins/rescan
```

Then open the dashboard, click the theme switcher (palette icon in the header), and select **Synthwave**.

## Theme Specification

| Property | Value |
|----------|-------|
| Background | `#0b0015` (deep violet-black) |
| Midground (primary text/accent) | `#ff2975` (electric pink) |
| Foreground (highlight layer) | `#00f0ff` at 8% alpha (subtle cyan) |
| Warm Glow | `rgba(255, 41, 117, 0.28)` |
| Noise Opacity | `0.5` |
| Font Sans | Exo 2 |
| Font Mono | JetBrains Mono |
| Base Size | 14px |
| Layout Radius | 0.5rem |
| Density | comfortable |
| Layout Variant | standard |

### Color Overrides

| Token | Color | Purpose |
|-------|-------|---------|
| `primary` | `#ff2975` | Electric pink — buttons, links |
| `accent` | `#00f0ff` | Cyan — data, focus rings |
| `success` | `#00ff88` | Neon green — success states |
| `warning` | `#ffb800` | Amber — warnings |
| `destructive` | `#ff3860` | Hot pink-red — errors, destructive actions |
| `border` | `rgba(255, 41, 117, 0.2)` | Subtle pink borders |

### Custom CSS Effects

- **Scanline overlay** — subtle repeating gradient creating CRT scanline effect
- **Horizon gradient** — bottom 35% of viewport fades pink-to-violet for depth
- **Neon input focus** — pink glow shadow on focused form elements
- **Button hover glow** — pink neon aura on primary button hover
- **Badge text-shadow** — glowing text on status badges
- **Custom scrollbar** — pink-on-violet scrollbar styling
- **Code block glow** — cyan border glow on `<pre>` and `<code>` elements
- **Selection color** — pink selection highlight

## Compatibility

- Hermes Agent v0.11.0+
- Requires dashboard theme support (introduced in v0.11)
- Works with all built-in pages: Status, Sessions, Analytics, Logs, Cron, Skills, Config, Keys
- Compatible with dashboard plugins (SDK components inherit theme colors)

## License

MIT
