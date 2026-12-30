# ASTON — Personal Blog & Works Archive

A static personal homepage and reading codex with **two specialized frontends** sharing a single bilingual content ledger (`content.js`):

- **Desktop (`index.html`)** — Three.js + GLSL 33-plane Z-axis cloud-piercing woodcut scroll (`./assets/vendor/three.module.min.js`, self-hosted with zero external JS CDN dependency), portrait coin-flip water-drop ink-ripple shader, and right-margin astrolabe depth thread.
- **Mobile (`m.html`)** — Dedicated zero-WebGL portrait vertical scroll (*立轴版画长卷*) built with native CSS/SVG, lazy-loaded WebP chiaroscuro engraving plates (`assets/mobile/`), View-Transition radial ink-ripple day/nocturne toggle, and a bottom chapter dock.
- **Unified Reader (`post.html`)** — Automatically runs the Three.js sacred vellum canvas on desktop and lightweight WebP engraving plates on mobile. Read-only archive supporting long-form essays (TOC, figures + fullscreen lightbox, lazy self-hosted KaTeX math), research/interview notes, Chinese-only reflections, and touch-swipeable 16:9 slide decks.

## Routing Overrides

Phones redirect automatically from `index.html` → `m.html` (and desktops from `m.html` → `index.html`). To inspect either edition manually:

- Desktop view: `?view=desktop`
- Mobile view: `?view=mobile`

## Project Structure

- `index.html`, `scroll.css`, `scroll.js` — Desktop Three.js Z-axis scroll.
- `m.html`, `mobile.css`, `mobile.js` — Dedicated mobile vertical woodcut scroll.
- `post.html`, `reader.css`, `post.js` — Read-only dual-mode standalone reader.
- `content.js` — Centralized bilingual content ledger (`profile`, `liturgy`, `projects`, `blog`, `notes`, `thoughts`, `talks`).
- `assets/` — Full-resolution desktop plates & optimized avatar (`55 KB` JPEG).
- `assets/mobile/` — Lightweight mobile WebP engraving suite (`17 KB` avatar + `720px` plates).
- `assets/vendor/` — Self-hosted `three.module.min.js`.

## Authoring Content

Edit `content.js`:

1. **`profile`**: Leave fields empty to hide the frontispiece copperplate plaque. Fill any of `role`, `city`, `bio`, `email`, or `githubUrl` to display it automatically.
2. **`projects` / `blog` / `notes` / `thoughts` / `talks`**: Each array includes a commented schema template showing the exact required and optional fields.

## Deployment

Pure static site — no build step required. Clone directly onto any static host (Nginx, Caddy, Cloudflare Pages, or GitHub Pages):

```sh
git clone https://github.com/kkhlbb/my-blog.git
```

Local preview:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```
