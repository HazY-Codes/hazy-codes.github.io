# hazy-codes.github.io

Static GitHub Pages showcase for the public **HazY-Codes** ecosystem (`https://hazy-codes.github.io/`), anchored at `#overview`, `#modules`, `#goals`, and `#telemetry`. Built with zero bundlers, zero external CDN requests, and the **Stock Universal Dynamic Utility UI Standard v3.0.0** with a pure CSS responsive **Desktop Workstation** layout (`>= 900px` up to `1440px`).

## Profiles

- **Releases & Ecosystem Org:** [HazY-Codes](https://github.com/HazY-Codes)
- **Personal R&D Lab:** [Hazystrider](https://github.com/Hazystrider)

## Public Showcased Modules (`#modules`)

Only the five confirmed public `HazY-Codes` repositories are listed on this site:

| Display Name | Repository | Category | Fallback Version | Stack | License | Updated Snapshot |
| --- | --- | --- | --- | --- | --- | --- |
| **UmamiRoot** | [`HazY-Codes/UmamiRoot`](https://github.com/HazY-Codes/UmamiRoot) | Root & Mount | `v6.3.7` | Kotlin | GPL-3.0 | `2026-12-21` |
| **UniMount** | [`HazY-Codes/Unimount`](https://github.com/HazY-Codes/Unimount) | Root & Mount | `v2.7.0` | Shell + KSU WebUI | GPL-3.0 | `2026-12-20` |
| **Vector-SRX** | [`HazY-Codes/Vector-SRX`](https://github.com/HazY-Codes/Vector-SRX) | Hooking & Privilege | `v2.2.1` / `canary-3159` | Kotlin & C++ | GPL-3.0 | `2026-12-23` |
| **HazyFX** | [`HazY-Codes/HazyFX`](https://github.com/HazY-Codes/HazyFX) | Audio DSP | `v1.3.0-r19` | Kotlin & C++23 | GPL-3.0-only | `2026-12-05` |
| **RebootNya** | [`HazY-Codes/RebootNya`](https://github.com/HazY-Codes/RebootNya) | Root & Mount / Hooking & Privilege | `Android 9-17` | Kotlin | Apache-2.0 | `2026-12-15` |

## Engineering Pillars (`#goals`)

1. **Knox-Safe Root & Kernel Mount Infrastructure** - Temporary/late-load root workflows, multi-backend mount engines, namespace synchronization, and guarded soft-reboot recovery across Samsung Galaxy GKI 2.0 devices.
2. **Modern Hooking (`libxposed` API 102) & Multi-UID Privilege** - Soft-restart reinjection, `dex2oat` recovery, ARM64 veneer unwrapping, and shared-UID compatibility toward Android 17 and One UI 9 readiness.
3. **Studio-Grade Native `C++23` Audio DSP** - Progressive 3-tier mastering across AOSP `DynamicsProcessing`, Shizuku `AudioPlaybackCapture`, and native `C++23` AudioFlinger SoundFX HAL processing.
4. **On-Device AI, LLM Integration & Agentic Engineering Workflows** - Deterministic tooling, reproducible multi-step engineering workflows, and practical on-device AI/LLM integrations.

## UI Architecture & Native Responsive Desktop Mode

- **Stock Universal Dynamic Utility UI v3.0.0:** WCAG 2.2 AA Cool Slate + Periwinkle Light and Dark fallback palettes with Dynamic Monet variable bridging (`data-dynamic-color="true" | "false"`).
- **3-Mode Theme Persistence:** `system` (default) | `light` | `dark` saved under `localStorage` key `hazy_theme_mode` (plus `hazy_dynamic_color`), bootstrapped synchronously in `<head>` with dynamic `<meta name="theme-color">` sync and live `prefers-color-scheme` updates.
- **Native Responsive Desktop Workstation (`@media (min-width: 900px)`):**
  - Uses a clean static `<meta name="viewport" content="width=device-width, initial-scale=1.0">` with zero custom layout toggle buttons, zero JS viewport manipulation, and unrestricted pinch-to-zoom.
  - Activates automatically on widescreen desktop displays (`1024px-1440px+`) and mobile browsers when their built-in **"Desktop site"** toggle is enabled (`~980px`).
  - Topbar and left rail stick only under `@media (hover: hover) and (pointer: fine)` with zero nested rail scroll traps, keeping touch panning and pinch-zoom completely unobstructed.
- **Left Rail (`clamp(216px, 20vw, 260px)`):**
  - Progressive scrollspy navigation (`scroll-target-group: auto` + `:is(:target-current, .target-current)` with `IntersectionObserver` fallback and `aria-current` sync) for `#overview`, `#modules`, `#goals`, and `#telemetry`.
  - Quick-jump links for all 5 public modules (`#card-umamiroot`..`#card-rebootnya`) with live version badge hydration and automatic filter/search reset if a jumped card is currently hidden.
  - Theme/sync status summary and keyboard shortcut legend (`/` Search, `Esc` Clear).
- **Split `#overview` Bento & Container-Queried Module Grid:** Pairs the Hero Status Banner with a 2x2 KPI matrix at `>= 900px`, and scales `#modules` across 1 column, 2 columns (`@container module-grid (min-width: 540px)`), and 3 columns (`@container module-grid (min-width: 860px)`).
- **Power-User Search & Hardened `git clone` Copy:**
  - `#module-search` keyword filter (`/` focuses globally, `Escape` clears) indexes semantic card metadata (name, slug, category, version, description, tags) and composes live with the category filter pills, plus an empty-state `Reset filters` button.
  - Every card includes a `.clone-bar` displaying `git clone https://github.com/HazY-Codes/<Repo>.git` and a `>= 44px` `Copy` button supporting HTTPS (`navigator.clipboard.writeText`), HTTP/mobile (in-viewport `1px x 1px` `textarea` + `setSelectionRange` + `execCommand("copy")` fallback with `16px` font size to avoid focus auto-zoom), visible selection fallback, checkmark + `Copied!` confirmation, and `#clipboard-status` `aria-live="polite"` feedback.
- **Cache-Busted Assets & Intrinsic SVG Hygiene:** `./favicon.svg?v=20261227-r5`, `./styles.css?v=20261227-r5`, and `./app.js?v=20261227-r5` avoid stale browser caches, while inline SVGs carry explicit `width`/`height` attributes, `hidden` on inactive state icons, and `setAttribute`/`removeAttribute("hidden")` updates via `setElementHidden` for cross-browser `SVGElement` safety.
- **Progressive GitHub REST Telemetry:** Fetches metadata and up to 15 releases client-side exclusively for the 5 allowlisted public repositories, caching responses in `sessionStorage` (`hazy_gh_telemetry_v1`, 15-minute TTL) and preserving baked-in static fallbacks offline or under rate limits.

## File Layout

```text
.nojekyll      Disables Jekyll on GitHub Pages for direct static serving
favicon.svg    Adaptive light/dark SVG emblem (Cool Slate + Periwinkle)
index.html     Semantic HTML5 hub with theme bootstrap, static viewport & cache-busted assets
styles.css     Stock Universal v3.0.0 + @media (min-width: 900px) Desktop Workstation CSS
app.js         Vanilla ES6+ theme, scrollspy, search, hardened copy, and telemetry logic
README.md      Project overview, public catalog, responsive architecture, and preview setup
```

## Local Preview

Serve locally on a safe loopback port (never bind reserved ports `45157` or `45158`):

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/` or `http://127.0.0.1:8080/#modules`.

## Privacy & Licensing

- **Public-Only Scope:** Only the five public `HazY-Codes` repositories listed above are referenced anywhere in this site.
- **Zero Trackers / Zero External CDNs:** All markup, styles, icons, and scripts are self-contained.
- **Repository Licenses:** Individual showcased repositories carry their own open-source licenses (`GPL-3.0`, `GPL-3.0-only`, and `Apache-2.0`).