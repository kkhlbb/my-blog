# ASTON — Personal Blog & Works Archive

A static personal homepage and reading codex featuring a **Three.js + GLSL Z-axis cloud-piercing woodcut scroll** (`index.html`), **day/nocturne water-drop ink-ripple coin toggle**, **global ZH ⇄ EN vermilion chop switch**, and a **unified standalone reader** (`post.html`).

## Project Structure

- `index.html` — Z-axis mythological scroll homepage (`Prologus`, `I Opera`, `II Blog`, `III Notes`, `IV Thoughts`, `V Talks`).
- `post.html` — Standalone reader for long-form essays, research/interview notes (with local note composer), Chinese-only reflections, and 16:9 slide decks.
- `scroll.css` / `scroll.js` — Homepage styling, Three.js shader pipeline, depth navigation, and dynamic rendering.
- `reader.css` / `post.js` — Reader styling, shared Three.js vellum canvas, note composer (`localStorage`), and slide projector.
- `content.js` — Centralized bilingual content ledger (`profile`, `liturgy`, `projects`, `blog`, `notes`, `thoughts`, `talks`).
- `assets/` — Engraving textures, Tree of Life woodcut, solar/lunar halos, and portrait medallion artwork.

## Authoring Content

Edit `content.js`:

1. **`profile`**: Leave fields empty to hide the frontispiece copperplate plaque. Fill any of `role`, `city`, `bio`, `email`, or `githubUrl` to display it automatically.
2. **`projects` / `blog` / `notes` / `thoughts` / `talks`**: Each array includes a commented schema template showing the exact required and optional fields.

## Deployment

Pure static site — no build step required. Clone directly onto any static host (Nginx, Caddy, Cloudflare Pages, or GitHub Pages):

```sh
git clone https://github.com/kkhlbb/my-blog.git
```

For quick local preview:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```
