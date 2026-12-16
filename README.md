# NOVA OS

NOVA is a browser-based desktop workspace and a kOS side project. It is hosted as a static GitHub Pages app and keeps its core preferences and workspace data in the current browser.

## Included

- Desktop shell with app dock, menu bar, windows, launcher and keyboard shortcuts.
- Browser workspace with Wisp/Scramjet transport support.
- Files, calendar, notes, terminal, calculator, settings and game experiences.
- Local preferences, bookmarks and workspace data.
- Privacy-first JSON workspace backup and restore, handled entirely in the browser.
- Startup, first-run setup and post-update scenes.
- Developer actions and update checks.
- Installable web-app metadata and a lightweight vector icon.
- Offline shell fallback after the app has been opened successfully at least once.

## Open NOVA

Visit the [NOVA OS app](https://kaidevious.github.io/NOVA-OS/).

For local hosting, serve the repository root over HTTP(S). The browser proxy requires HTTPS, a supported service worker and a reachable Wisp relay; opening the files directly with `file://` is not sufficient for those features.

## Performance approach

- Scene effects use CSS gradients, transforms and opacity rather than video or large image sequences.
- Startup and update overlays are removed from the DOM when dismissed.
- Decorative animations pause while the page is backgrounded.
- The shell's offline cache is intentionally limited to the app entry page, manifest and icon; it does not cache visited websites or proxy traffic.
- The app icon is SVG, so no large raster image assets are required.

## Storage and privacy

NOVA stores settings and supported workspace data in browser storage. Clearing browser site data can remove that information. Use Settings → Privacy & security → Workspace backup to copy a JSON backup or restore one later; backups are created locally and are not uploaded. The offline cache contains only NOVA's app shell assets.

When the Wisp browser is used, the configured relay and destination websites necessarily receive connection or request information. NOVA does not make proxy traffic anonymous, and private-mode labels do not hide activity from network operators or the relay provider. Only use relays you trust.

## Deployment

GitHub Actions builds the pinned Scramjet browser assets, publishes the site to GitHub Pages, and verifies that the generated runtime assets are reachable. The app shell's service worker is scoped to the NOVA project path.
