/* ==========================================================================
   ASTON v12 — Three.js Z-Axis Cloud-Piercing Mythological Scroll Engine
   - Multi-plane Gustave Doré Paradise Lost & Woodcut Tree of Life 3D Stage
   - Custom GLSL FBM torn-cloud chiaroscuro dissolve (zero rectangular edges)
   - Coin-Flip + Water-Drop Surface Wave & Sumi-Ink Bleed Day ⇄ Nocturne Shader
   - Strictly On-Demand Rendering (0 FPS idle when camera & ripple settle)
   ========================================================================== */

const DATA = window.ASTON_CONTENT;

const STORAGE_LANG = 'aston_lang';
const STORAGE_EDITION = 'aston_edition';

const REALM_Z = [0, -25, -50, -75, -100, -125];
const MAX_Z_TRAVEL = 125;
const HASH_TO_REALM = {
  '#top': 0,
  '#hero': 0,
  '#projects': 1,
  '#opera': 1,
  '#blog': 2,
  '#scripta': 2,
  '#notes': 3,
  '#marginalia': 3,
  '#thoughts': 4,
  '#meditationes': 4,
  '#talks': 5,
  '#sermones': 5,
};
const REALM_HASHES = ['#top', '#projects', '#blog', '#notes', '#thoughts', '#talks'];

function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (_e) {
    return null;
  }
}

function safeStorageSet(key, val) {
  try {
    window.localStorage.setItem(key, val);
    return true;
  } catch (_e) {
    return false;
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

/* --------------------------------------------------------------------------
   STATE & TELEMETRY
   -------------------------------------------------------------------------- */
const state = {
  lang: safeStorageGet(STORAGE_LANG) === 'en' ? 'en' : 'zh',
  edition: safeStorageGet(STORAGE_EDITION) === 'nocturne' ? 'nocturne' : 'day',
  blogFilter: 'all',
  notesFilter: 'all',
  thoughtsFilter: 'all',

  cameraZ: 0,
  targetZ: 0,
  mouseX: 0,
  mouseY: 0,
  targetMouseX: 0,
  targetMouseY: 0,
  activeRealm: 0,

  /* Water-drop ink ripple transition state */
  nightBase: 0,
  nightTarget: 0,
  rippleActive: false,
  rippleProgress: 1,
  rippleStartTime: 0,
  rippleDurationMs: 1480,
  rippleOriginX: 0.5,
  rippleOriginY: 0.34,

  isAnimating: false,
  webglReady: false,
  mode: 'initializing',
  planeCount: 0,
  shaderErrors: [],
};

state.nightBase = state.edition === 'nocturne' ? 1 : 0;
state.nightTarget = state.nightBase;

window.__ASTON_SCROLL_STATE__ = state;

/* --------------------------------------------------------------------------
   DOM REFERENCES & TOAST
   -------------------------------------------------------------------------- */
const dom = {
  html: document.documentElement,
  canvas: document.getElementById('scroll-webgl'),
  langSeal: document.getElementById('lang-seal'),
  heroCoin: document.getElementById('hero-avatar-toggle'),
  hudCompass: document.getElementById('hud-compass'),
  hudCoin: document.getElementById('hud-avatar-toggle'),
  hudHomeBtn: document.getElementById('hud-home-btn'),
  plaque: document.getElementById('hero-copper-plaque'),
  scrollCueLabel: document.getElementById('scroll-cue-label'),
  rewindLabel: document.getElementById('rewind-label'),
  liturgyPrologus: document.getElementById('liturgy-prologus'),
  liturgyOpera: document.getElementById('liturgy-opera'),
  liturgyBlog: document.getElementById('liturgy-blog'),
  liturgyNotes: document.getElementById('liturgy-notes'),
  liturgyThoughts: document.getElementById('liturgy-thoughts'),
  liturgyTalks: document.getElementById('liturgy-talks'),
  projectsList: document.getElementById('projects-list'),
  blogFilters: document.getElementById('blog-filters'),
  blogList: document.getElementById('blog-list'),
  notesFilters: document.getElementById('notes-filters'),
  notesList: document.getElementById('notes-list'),
  thoughtsBadge: document.getElementById('thoughts-only-badge'),
  thoughtsFilters: document.getElementById('thoughts-filters'),
  thoughtsList: document.getElementById('thoughts-list'),
  talksList: document.getElementById('talks-list'),
  depthBead: document.getElementById('depth-thread-bead'),
  depthStops: Array.from(document.querySelectorAll('.depth-stop')),
  realms: Array.from(document.querySelectorAll('.realm')),
  toast: document.getElementById('toast'),
};

let toastTimer = null;
function showToast(msg) {
  if (!dom.toast || !msg) return;
  dom.toast.textContent = msg;
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.hidden = true;
  }, 2400);
}

/* --------------------------------------------------------------------------
   SVG ICON HELPERS (CONSISTENT 1.5px STROKE, ZERO UNICODE ICONS)
   -------------------------------------------------------------------------- */
const ICON_ARROW_UP_RIGHT = `<svg class="inscription-item__arrow" viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path d="M5 13L13 5M7 5h6v6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const ICON_ARROW_RIGHT = `<svg class="inscription-item__arrow" viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path d="M3.5 9h11M10 4.5L14.5 9 10 13.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const ICON_MAIL = `<svg viewBox="0 0 18 18" width="13" height="13" aria-hidden="true"><rect x="2" y="3.8" width="14" height="10.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2.4 4.4L9 9.6l6.6-5.2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
const ICON_GITHUB = `<svg viewBox="0 0 18 18" width="13" height="13" aria-hidden="true"><circle cx="9" cy="9" r="6.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.5 12.2c0-1.4.9-2.2 2.5-2.2s2.5.8 2.5 2.2M7 6.8h.01M11 6.8h.01" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const ICON_CROSSLET = `<svg class="realm-liturgy__cross" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1v10M1 6h10M4.5 1.8h3M4.5 10.2h3M1.8 4.5v3M10.2 4.5v3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/></svg>`;

function renderLiturgyLine(el, key, L) {
  if (!el || !DATA.liturgy || !DATA.liturgy[key]) return;
  const entry = DATA.liturgy[key];
  el.innerHTML = `${ICON_CROSSLET}<span class="realm-liturgy__latin" lang="la">${escapeHtml(entry.latin)}</span><span class="realm-liturgy__sep" aria-hidden="true">·</span><span class="realm-liturgy__gloss">${escapeHtml(entry[L] || entry.zh)}</span>`;
}

/* --------------------------------------------------------------------------
   DOM CONTENT RENDERING (DRIVEN BY content.js, ZERO HARDCODED STRINGS)
   -------------------------------------------------------------------------- */
function renderAllContent() {
  const L = state.lang;
  const ui = DATA.ui[L];
  const prof = DATA.profile[L];

  dom.html.lang = L === 'en' ? 'en' : 'zh-CN';
  document.title = ui.docTitle;

  dom.langSeal.setAttribute('aria-pressed', String(L === 'en'));
  dom.langSeal.setAttribute('aria-label', ui.langSealAria);

  const coinAria = state.edition === 'nocturne' ? ui.avatarAriaNight : ui.avatarAriaDay;
  [dom.heroCoin, dom.hudCoin].forEach((btn) => {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(state.edition === 'nocturne'));
    btn.setAttribute('aria-label', coinAria);
  });

  if (dom.scrollCueLabel) {
    dom.scrollCueLabel.textContent = L === 'en' ? 'Enter the Scroll' : '穿云入卷';
  }
  if (dom.rewindLabel) {
    dom.rewindLabel.textContent = L === 'en' ? 'Return to Prologus' : '回到卷首';
  }

  /* 0. Theological & Liturgical Epigraphs (strictly below headings) */
  renderLiturgyLine(dom.liturgyPrologus, 'prologus', L);
  renderLiturgyLine(dom.liturgyOpera, 'opera', L);
  renderLiturgyLine(dom.liturgyBlog, 'blog', L);
  renderLiturgyLine(dom.liturgyNotes, 'notes', L);
  renderLiturgyLine(dom.liturgyThoughts, 'thoughts', L);
  renderLiturgyLine(dom.liturgyTalks, 'talks', L);

  /* 1. Etched 4-Rivet Copperplate Personal Plaque (hidden until profile fields are set) */
  if (dom.plaque) {
    const role = (prof.role || '').trim();
    const city = (prof.city || '').trim();
    const bio = (prof.bio || '').trim();
    const email = (DATA.profile.email || '').trim();
    const githubUrl = (DATA.profile.githubUrl || '').trim();
    const githubLabel = (DATA.profile.githubHandle || '').trim() || githubUrl.replace(/^https?:\/\//, '');
    const hasPlaqueContent = Boolean(role || city || bio || email || githubUrl);

    if (!hasPlaqueContent) {
      dom.plaque.hidden = true;
      dom.plaque.innerHTML = '';
    } else {
      dom.plaque.hidden = false;
      const headParts = [
        { text: (prof.name || 'ASTON').trim(), isName: true },
        { text: role, isName: false },
        { text: city, isName: false },
      ].filter((p) => p.text);
      const headHtml = headParts
        .map((p) =>
          p.isName
            ? `<span class="copper-plaque__name">${escapeHtml(p.text)}</span>`
            : `<span>${escapeHtml(p.text)}</span>`
        )
        .join('<span class="copper-plaque__sep" aria-hidden="true">/</span>');

      const bioHtml = bio ? `<p class="copper-plaque__bio">${escapeHtml(bio)}</p>` : '';

      const linkParts = [];
      if (email) {
        linkParts.push(
          `<a class="copper-plaque__link" href="mailto:${escapeHtml(email)}">${ICON_MAIL}<span>${escapeHtml(email)}</span></a>`
        );
      }
      if (githubUrl) {
        linkParts.push(
          `<a class="copper-plaque__link" href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">${ICON_GITHUB}<span>${escapeHtml(githubLabel)}</span></a>`
        );
      }
      const linksHtml = linkParts.length
        ? `<div class="copper-plaque__links">${linkParts.join('')}</div>`
        : '';

      dom.plaque.innerHTML = `
        <div class="copper-plaque__plate">
          <span class="copper-plaque__rivet copper-plaque__rivet--tl" aria-hidden="true"></span>
          <span class="copper-plaque__rivet copper-plaque__rivet--tr" aria-hidden="true"></span>
          <span class="copper-plaque__rivet copper-plaque__rivet--bl" aria-hidden="true"></span>
          <span class="copper-plaque__rivet copper-plaque__rivet--br" aria-hidden="true"></span>
          <div class="copper-plaque__head">${headHtml}</div>
          ${bioHtml}
          ${linksHtml}
        </div>
      `;
    }
  }

  /* 2. Realm I · Opera (GitHub Repositories) */
  if (dom.projectsList) {
    if (!DATA.projects.length) {
      dom.projectsList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.projectsEmpty)}</p>`;
    } else {
      dom.projectsList.innerHTML = DATA.projects
        .map((proj, idx) => {
          const copy = proj[L];
          const stackTags = (proj.stack || '')
            .split('/')
            .slice(0, 3)
            .map((s) => s.trim())
            .filter(Boolean)
            .join(' · ');
          return `
            <a
              class="inscription-item"
              href="${escapeHtml(proj.githubUrl)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="inscription-item__num">${pad2(idx + 1)}</span>
              <span class="inscription-item__main">
                <span class="inscription-item__title">${escapeHtml(copy.name)}</span>
                <span class="inscription-item__tags">${escapeHtml(stackTags)}</span>
              </span>
              <span class="inscription-item__rubric">${escapeHtml(copy.status)}</span>
              ${ICON_ARROW_UP_RIGHT}
            </a>
          `;
        })
        .join('');
    }
  }

  /* 3. Realm II · Blog (Standalone post.html Reader) */
  renderBlogSection(L, ui);

  /* 4. Realm III · Notes (Standalone post.html Reader + Local Note Composer) */
  renderNotesSection(L, ui);

  /* 5. Realm IV · Thoughts (Chinese-Only Prose -> Standalone post.html) */
  renderThoughtsSection(L, ui);

  /* 6. Realm V · Talks (16:9 Slide Projector on post.html) */
  if (dom.talksList) {
    if (!DATA.talks.length) {
      dom.talksList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.talksEmpty)}</p>`;
    } else {
      dom.talksList.innerHTML = DATA.talks
        .map((talk, idx) => {
          const copy = talk[L];
          const tags = (talk.tags[L] || []).slice(0, 3).join(' · ');
          return `
            <a
              class="inscription-item"
              href="./post.html?type=talk&amp;id=${encodeURIComponent(talk.id)}"
            >
              <span class="inscription-item__num">${pad2(idx + 1)}</span>
              <span class="inscription-item__main">
                <span class="inscription-item__title">${escapeHtml(copy.title)}</span>
                <span class="inscription-item__tags">${escapeHtml(tags)}</span>
              </span>
              <span class="inscription-item__rubric">${escapeHtml(copy.role)}</span>
              ${ICON_ARROW_RIGHT}
            </a>
          `;
        })
        .join('');
    }
  }

  /* Re-sync concentric 3D halo & tree behind the portrait coin when plaque height changes */
  if (typeof window.__SYNC_HERO_MEDALLION__ === 'function') {
    window.requestAnimationFrame(() => window.__SYNC_HERO_MEDALLION__());
  }
}

function renderBlogSection(L, ui) {
  const cats = [
    { id: 'all', label: ui.blogFilterAll },
    { id: 'engineering', label: ui.blogFilterEngineering },
    { id: 'craft', label: ui.blogFilterCraft },
    { id: 'aesthetics', label: ui.blogFilterAesthetics },
  ];

  if (dom.blogFilters) {
    dom.blogFilters.innerHTML = cats
      .map(
        (c) => `
          <button
            type="button"
            role="tab"
            class="ink-filter ${state.blogFilter === c.id ? 'is-active' : ''}"
            aria-selected="${state.blogFilter === c.id}"
            data-blog-filter="${c.id}"
          >${escapeHtml(c.label)}</button>
        `
      )
      .join('');
  }

  const items = DATA.blog.filter((b) => state.blogFilter === 'all' || b.tag === state.blogFilter);
  if (dom.blogList) {
    if (!items.length) {
      dom.blogList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.blogEmpty)}</p>`;
      return;
    }
    dom.blogList.innerHTML = items
      .map((post, idx) => {
        const copy = post[L];
        const tags = (post.tags?.[L] || []).slice(0, 3).join(' · ');
        return `
          <a
            class="inscription-item"
            href="./post.html?type=blog&amp;id=${encodeURIComponent(post.id)}"
          >
            <span class="inscription-item__num">${pad2(idx + 1)}</span>
            <span class="inscription-item__main">
              <span class="inscription-item__title">${escapeHtml(copy.title)}</span>
              <span class="inscription-item__tags">${escapeHtml(tags)}</span>
            </span>
            <span class="inscription-item__rubric">${escapeHtml(copy.tagLabel)}</span>
            ${ICON_ARROW_RIGHT}
          </a>
        `;
      })
      .join('');
  }
}

function renderNotesSection(L, ui) {
  const kinds = ['all', 'snippet', 'research', 'draft', 'interview'];
  if (dom.notesFilters) {
    dom.notesFilters.innerHTML = kinds
      .map((k) => {
        const label = DATA.noteKinds[k]?.[L] || k;
        const active = state.notesFilter === k;
        return `
          <button
            type="button"
            role="tab"
            class="ink-filter ${active ? 'is-active' : ''}"
            aria-selected="${active}"
            data-notes-filter="${k}"
          >${escapeHtml(label)}</button>
        `;
      })
      .join('');
  }

  const filtered = DATA.notes
    .filter((n) => state.notesFilter === 'all' || n.type === state.notesFilter)
    .slice(0, 6);

  if (dom.notesList) {
    if (!filtered.length) {
      dom.notesList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.notesEmpty)}</p>`;
      return;
    }
    dom.notesList.innerHTML = filtered
      .map((note, idx) => {
        const copy = note[L] || note.zh || note;
        const kindLabel = DATA.noteKinds[note.type]?.[L] || note.type;
        const tags = (note.tags || []).slice(0, 2).join(' · ');
        return `
          <a
            class="marginalia-slip"
            href="./post.html?type=note&amp;id=${encodeURIComponent(note.id)}"
          >
            <div class="marginalia-slip__head">
              <span class="marginalia-slip__num">${pad2(idx + 1)}</span>
              <span class="marginalia-slip__kind">${escapeHtml(kindLabel)}</span>
            </div>
            <h3 class="marginalia-slip__title">${escapeHtml(copy.title)}</h3>
            <div class="marginalia-slip__foot">
              <span class="inscription-item__tags">${escapeHtml(tags)}</span>
              ${ICON_ARROW_RIGHT}
            </div>
          </a>
        `;
      })
      .join('');
  }
}

function renderThoughtsSection(L, ui) {
  if (dom.thoughtsBadge) {
    dom.thoughtsBadge.textContent = ui.thoughtsOnlyBadge;
  }

  const cats = ['all', 'industry', 'retro', 'workplace'];
  if (dom.thoughtsFilters) {
    dom.thoughtsFilters.innerHTML = cats
      .map((c) => {
        const label = DATA.thoughtCats[c]?.[L] || c;
        const active = state.thoughtsFilter === c;
        return `
          <button
            type="button"
            role="tab"
            class="ink-filter ${active ? 'is-active' : ''}"
            aria-selected="${active}"
            data-thoughts-filter="${c}"
          >${escapeHtml(label)}</button>
        `;
      })
      .join('');
  }

  const items = DATA.thoughts.filter(
    (t) => state.thoughtsFilter === 'all' || t.category === state.thoughtsFilter
  );

  if (dom.thoughtsList) {
    if (!items.length) {
      dom.thoughtsList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.thoughtsEmpty)}</p>`;
    } else {
      dom.thoughtsList.innerHTML = items
        .map((item, idx) => {
          const catLabel = DATA.thoughtCats[item.category]?.[L] || item.category;
          const tags = (item.tags?.[L] || item.tags?.zh || []).slice(0, 2).join(' · ');
          return `
            <a
              class="inscription-item"
              href="./post.html?type=thought&amp;id=${encodeURIComponent(item.id)}"
            >
              <span class="inscription-item__num">${pad2(idx + 1)}</span>
              <span class="inscription-item__main">
                <span class="inscription-item__title" lang="zh-CN">${escapeHtml(item.title)}</span>
                <span class="inscription-item__tags">${escapeHtml(tags)}</span>
              </span>
              <span class="inscription-item__rubric">${escapeHtml(catLabel)}</span>
              ${ICON_ARROW_RIGHT}
            </a>
          `;
        })
        .join('');
    }
  }
}

/* --------------------------------------------------------------------------
   SYNCHRONIZE 3D CAMERA Z WITH FLOATING DOM INSCRIPTION REALMS
   -------------------------------------------------------------------------- */
function updateDomRealmsForZ(camZ) {
  let closestIdx = 0;
  let closestDist = Infinity;

  for (let i = 0; i < dom.realms.length; i++) {
    const el = dom.realms[i];
    const rz = REALM_Z[i];
    /* dz: negative when realm is ahead in the distance, positive when passing camera */
    const dz = rz - camZ;
    const absDz = Math.abs(dz);
    if (absDz < closestDist) {
      closestDist = absDz;
      closestIdx = i;
    }

    let opacity = 0;
    let scale = 1;
    let blurPx = 0;

    if (dz < -23 || dz > 16) {
      opacity = 0;
    } else if (dz < -6.5) {
      /* Approaching out of deep parchment mist */
      const t = (dz + 23) / 16.5;
      const eased = t * t * (3 - 2 * t);
      opacity = eased;
      scale = 0.78 + 0.2 * eased;
      blurPx = (1 - eased) * 2.5;
    } else if (dz <= 5.5) {
      /* Reading plateau: rock-solid sharpness & comfortable reading */
      const t = (dz + 6.5) / 12.0;
      opacity = 1;
      scale = 0.98 + 0.05 * t;
      blurPx = 0;
    } else {
      /* Parting past the camera flanks as we fly deeper */
      const t = (dz - 5.5) / 10.5;
      const eased = 1 - t * t;
      opacity = Math.max(0, eased);
      scale = 1.03 + t * 0.26;
      blurPx = t * 3.2;
    }

    if (opacity <= 0.006) {
      el.style.visibility = 'hidden';
      el.style.opacity = '0';
      el.classList.remove('is-interactive');
    } else {
      const parallaxX = -state.mouseX * (10 + (dz + 10) * 0.35);
      const parallaxY = state.mouseY * (7 + (dz + 10) * 0.25);
      el.style.visibility = 'visible';
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${parallaxX.toFixed(1)}px, ${parallaxY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      el.style.filter = blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
      if (opacity > 0.55 && absDz < 10.5) {
        el.classList.add('is-interactive');
      } else {
        el.classList.remove('is-interactive');
      }
    }
  }

  state.activeRealm = closestIdx;

  /* Persistent top-left coin compass emerges once past Prologus */
  if (dom.hudCompass) {
    dom.hudCompass.setAttribute('data-visible', String(camZ < -10.5));
  }

  /* Astrolabe depth thread indicator (vertical on desktop, horizontal dock on mobile) */
  const progressPct = Math.min(100, Math.max(0, (-camZ / MAX_Z_TRAVEL) * 100));
  if (dom.depthBead) {
    dom.depthBead.style.setProperty('--depth-pct', `${progressPct.toFixed(2)}%`);
  }
  dom.depthStops.forEach((btn, idx) => {
    btn.classList.toggle('is-active', idx === closestIdx);
  });
}

/* --------------------------------------------------------------------------
   THREE.JS Z-AXIS MULTI-PLANE THEATER & WATER-DROP INK RIPPLE SHADERS
   -------------------------------------------------------------------------- */
let requestWake = () => {};

const SHARED_RIPPLE_GLSL = `
  uniform vec2 uResolution;
  uniform float uNightBase;
  uniform float uNightTarget;
  uniform float uRippleProgress;
  uniform vec2 uRippleOrigin;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * valueNoise(p);
      p = rot * p * 2.04;
      amp *= 0.5;
    }
    return v;
  }

  /* Evaluates the expanding water-drop ink bleed mask in normalized screen space */
  float evalNightField(vec2 screenUv, out float waveRing) {
    if (uRippleProgress >= 0.999) {
      waveRing = 0.0;
      return uNightTarget;
    }
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 delta = screenUv - uRippleOrigin;
    delta.x *= aspect;
    float dist = length(delta);

    /* Maximum corner distance across aspect-corrected screen */
    float maxRadius = length(vec2(max(uRippleOrigin.x, 1.0 - uRippleOrigin.x) * aspect,
                                  max(uRippleOrigin.y, 1.0 - uRippleOrigin.y))) + 0.22;

    float p = clamp(uRippleProgress, 0.0, 1.0);
    float eased = pow(p, 0.86);
    float radius = eased * maxRadius;

    /* Organic paper-fiber ink-bleed edge + concentric water-drop ring */
    float inkNoise = (fbm(delta * 6.2 + p * 1.3) - 0.5) * 0.14;
    float front = dist - radius + inkNoise;
    float inside = 1.0 - smoothstep(-0.04, 0.05, front);

    float ringEnv = exp(-abs(dist - radius) * 13.0) * (1.0 - p * 0.85);
    waveRing = sin((dist - radius) * 56.0) * ringEnv;

    return mix(uNightBase, uNightTarget, inside);
  }
`;

const PLANE_VERTEX_SHADER = `
  varying vec2 vUv;
  varying float vViewZ;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

/* uMode:
   0 = Alpha-cutout PNG Woodcut (Tree of Life, Sunburst, Moonburst)
   1 = Gustave Doré / Albrecht Dürer Chiaroscuro Engraving Plate (organic FBM dissolve + directional light grazing)
   2 = Procedural Engraved Woodcut Cloud-Bank Veil (parts laterally as camera flies through)
   3 = Volumetric Etched Fiat Lux Crepuscular God-Ray Cone
   4 = Athanasius Kircher Sacred Theological Geometry & Gothic Rose-Window Aureole
*/
const PLANE_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying float vViewZ;

  uniform sampler2D uMap;
  uniform int uMode;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uCrimsonHint;
  uniform float uSunWeight;
  uniform float uLightAngle;
  uniform vec2 uPointer;
  uniform float uTime;

  ${SHARED_RIPPLE_GLSL}

  void main() {
    vec2 screenUv = gl_FragCoord.xy / uResolution;
    float waveRing = 0.0;
    float night = evalNightField(screenUv, waveRing);

    /* Smooth Z-tunnel depth envelope: fade out gently in deep distance & just before lens clip */
    float nearFade = smoothstep(0.9, 3.6, vViewZ);
    float farFade = 1.0 - smoothstep(26.0, 50.0, vViewZ);
    float depthEnv = nearFade * farFade;
    if (depthEnv <= 0.002) discard;

    /* Subtle water-drop wave UV refraction on the engraving itself */
    vec2 uv = clamp(vUv + vec2(waveRing * 0.016, waveRing * 0.012), 0.002, 0.998);

    vec3 dayPaper = vec3(0.914, 0.871, 0.776);
    vec3 dayInk = vec3(0.065, 0.048, 0.032);
    vec3 nightPaper = vec3(0.038, 0.031, 0.052);
    vec3 nightIvory = vec3(0.955, 0.914, 0.828);
    vec3 crimsonCol = vec3(0.66, 0.09, 0.16);

    if (uMode == 0) {
      vec4 tex = texture2D(uMap, uv);
      /* Sunburst vs Moonburst crossfade coupled to local water-drop night field */
      float celestialGate = uSunWeight < 0.0 ? 1.0 : mix(uSunWeight, 1.0 - uSunWeight, night);
      float alpha = tex.a * uOpacity * depthEnv * celestialGate;
      if (alpha <= 0.004) discard;

      float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
      vec3 dayCol = mix(dayInk, vec3(0.14, 0.17, 0.24), 0.28);
      vec3 nightCol = mix(nightIvory, vec3(0.93, 0.74, 0.52), 0.28) * (0.74 + 0.36 * (1.0 - lum));
      vec3 col = mix(dayCol, nightCol, night);

      /* Distance parchment/obsidian atmospheric fogging */
      float fog = smoothstep(8.0, 44.0, vViewZ) * 0.72;
      vec3 fogTone = mix(dayPaper, nightPaper, night);
      col = mix(col, fogTone, fog);

      gl_FragColor = vec4(col, alpha);
      return;
    }

    if (uMode == 2) {
      /* Procedural Engraved Woodcut Cloud-Bank Veil */
      vec2 centered = (uv - 0.5) * 2.0;
      float billow = fbm(uv * vec2(3.6, 2.5) + vec2(uSeed, uTime * 0.015));
      float detail = fbm(uv * 8.5 - vec2(uTime * 0.01, uSeed));
      float radial = 1.0 - smoothstep(0.18, 0.96, length(centered * vec2(0.88, 1.06)));
      float cloudBody = smoothstep(0.32, 0.78, billow * 0.72 + detail * 0.28) * radial;

      /* Fine horizontal copperplate engraving hatch modulation */
      float hatch = 0.86 + 0.14 * sin((uv.y + billow * 0.06) * 280.0);
      float alpha = cloudBody * uOpacity * depthEnv;
      if (alpha <= 0.004) discard;

      vec3 dayCloud = mix(vec3(0.80, 0.73, 0.61), vec3(0.96, 0.92, 0.83), billow) * hatch;
      vec3 nightCloud = mix(vec3(0.06, 0.05, 0.09), vec3(0.24, 0.20, 0.26), billow) * hatch;
      vec3 col = mix(dayCloud, nightCloud, night);
      gl_FragColor = vec4(col, alpha);
      return;
    }

    if (uMode == 3) {
      /* Volumetric Etched Fiat Lux Crepuscular God-Ray Cone */
      vec2 c = (uv - 0.5) * 2.0;
      vec2 dir = vec2(cos(uLightAngle), sin(uLightAngle));
      vec2 perp = vec2(-dir.y, dir.x);
      float across = dot(c, perp) - uPointer.x * 0.08;
      float along = dot(c, dir);
      /* Tapered sanctuary light cone widening downward */
      float coneWidth = mix(0.28, 0.96, clamp(0.5 - along * 0.5, 0.0, 1.0));
      float coneMask = 1.0 - smoothstep(coneWidth * 0.30, coneWidth, abs(across));
      float endFade = (1.0 - smoothstep(0.52, 0.98, abs(along)));
      /* Multi-shaft crepuscular rays + gentle burin engraving lines (silky, non-striped) */
      float rays = fbm(vec2(across * 4.2 + uSeed, along * 0.45 - uTime * 0.01));
      float fineRays = 0.5 + 0.5 * sin(across * 19.0 + rays * 4.8);
      float intensity = pow(smoothstep(0.24, 0.90, rays * 0.78 + fineRays * 0.22), 1.45) * coneMask * endFade;
      float alpha = intensity * uOpacity * depthEnv;
      if (alpha <= 0.003) discard;
      vec3 dayBeam = vec3(1.0, 0.968, 0.88);
      vec3 nightBeam = mix(vec3(0.86, 0.66, 0.42), vec3(0.99, 0.95, 0.86), intensity);
      gl_FragColor = vec4(mix(dayBeam, nightBeam, night), alpha);
      return;
    }

    if (uMode == 4) {
      /* Athanasius Kircher Sacred Theological Geometry & Gothic Rose-Window Aureole */
      vec2 c = (uv - 0.5) * 2.0;
      float r = length(c);
      if (r > 0.98) discard;
      float ang = atan(c.y, c.x);
      float px = 2.2 / max(uResolution.y, 600.0) * max(vViewZ * 0.22, 1.0);
      float rings = smoothstep(px, 0.0, abs(r - 0.92))
                  + smoothstep(px, 0.0, abs(r - 0.86))
                  + smoothstep(px, 0.0, abs(r - 0.62))
                  + smoothstep(px, 0.0, abs(r - 0.34));
      /* Gothic 8-lobe rose tracery + 3-fold Trinitarian inscribed arc */
      float rose = smoothstep(px * 1.3, 0.0, abs(r - (0.62 + 0.22 * abs(cos(ang * 4.0))))) * step(0.34, r) * step(r, 0.88);
      float tri1 = smoothstep(px * 1.3, 0.0, abs(r * cos(mod(ang + 1.0472, 2.0944) - 1.0472) - 0.43)) * step(r, 0.86);
      float tri2 = smoothstep(px * 1.3, 0.0, abs(r * cos(mod(ang + 0.0, 2.0944) - 1.0472) - 0.43)) * step(r, 0.86);
      /* 36 fine astrolabe degree ticks + 4 cardinal cross axes */
      float ticks = smoothstep(0.06, 0.0, abs(fract(ang * 36.0 / 6.2831853) - 0.5)) * step(0.86, r) * step(r, 0.92);
      float crossAxis = (smoothstep(px, 0.0, abs(c.x)) + smoothstep(px, 0.0, abs(c.y))) * step(0.34, r) * step(r, 0.95) * 0.55;
      float lineMask = clamp(rings + rose * 0.75 + (tri1 + tri2) * 0.65 + ticks * 0.7 + crossAxis, 0.0, 1.0);
      float alpha = lineMask * uOpacity * depthEnv;
      if (alpha <= 0.003) discard;
      vec3 dayStroke = mix(dayInk, crimsonCol, 0.42);
      vec3 nightStroke = mix(vec3(0.90, 0.74, 0.52), crimsonCol, 0.30);
      gl_FragColor = vec4(mix(dayStroke, nightStroke, night), alpha);
      return;
    }

    /* uMode == 1: Gustave Doré / Albrecht Dürer Chiaroscuro Engraving Plate */
    vec2 p = (uv - 0.5) * 2.0;
    float edgeNoise = (fbm(uv * 4.4 + uSeed) - 0.5) * 0.38;
    float radialDist = length(p * vec2(0.93, 0.90)) + edgeNoise;
    float organicMask = 1.0 - smoothstep(0.46, 0.96, radialDist);
    if (organicMask <= 0.003) discard;

    vec4 tex = texture2D(uMap, uv);
    float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));

    /* Directional Baroque chiaroscuro light grazing across engraving cross-hatching */
    vec2 lightDir = vec2(cos(uLightAngle), sin(uLightAngle));
    float lightSweep = smoothstep(-0.7, 0.85, dot(uv - 0.5, lightDir) + uPointer.x * 0.12);

    /* Day parchment: dark cross-hatching prints as burnt-umber iron-gall ink; sunlit shafts warm */
    float inkDensity = 1.0 - smoothstep(0.07, 0.88, lum);
    vec3 warmGoldVellum = vec3(0.98, 0.94, 0.84);
    vec3 dayEngraving = mix(mix(dayPaper * 0.96, warmGoldVellum, lightSweep * 0.55), dayInk, pow(inkDensity, 0.94));
    dayEngraving = mix(dayEngraving, crimsonCol, uCrimsonHint * inkDensity * 0.22);
    float dayAlpha = organicMask * mix(0.16, 0.94, inkDensity);

    /* Nocturne obsidian: celestial light shafts blaze warm gold-ivory with crimson-obsidian mid-shadows */
    float glow = pow(clamp(lum, 0.0, 1.0), 0.86);
    vec3 goldIvory = vec3(0.99, 0.94, 0.83);
    vec3 nightEngraving = mix(nightPaper, mix(nightIvory, goldIvory, lightSweep * 0.65), glow * (0.85 + 0.25 * lightSweep));
    nightEngraving += crimsonCol * (sin(lum * 3.14159) * 0.18 * (0.4 + uCrimsonHint));
    float nightAlpha = organicMask * mix(0.30, 0.96, smoothstep(0.04, 0.82, lum + 0.22));

    vec3 col = mix(dayEngraving, nightEngraving, night);
    float alpha = mix(dayAlpha, nightAlpha, night) * uOpacity * depthEnv;

    /* Depth atmospheric mist integration */
    float fog = smoothstep(10.0, 46.0, vViewZ) * 0.76;
    vec3 fogTone = mix(dayPaper, nightPaper, night);
    col = mix(col, fogTone, fog);

    /* Subtle glint along the expanding water-drop wave crest */
    col += vec3(0.38, 0.26, 0.18) * max(waveRing, 0.0) * 0.55;

    gl_FragColor = vec4(col, alpha);
  }
`;

/* Fullscreen Background Vellum Scroll Shader (Tenebrist Sanctuary Oculus + Paper Grain + Ripple) */
const BG_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

const BG_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uCameraZ;
  uniform vec2 uPointer;
  ${SHARED_RIPPLE_GLSL}

  void main() {
    vec2 screenUv = gl_FragCoord.xy / uResolution;
    float waveRing = 0.0;
    float night = evalNightField(screenUv, waveRing);

    /* Continuous parchment fiber grain moving subtly as scroll unrolls */
    vec2 paperCoord = screenUv * vec2(uResolution.x / 260.0, uResolution.y / 260.0)
                    + vec2(0.0, -uCameraZ * 0.045);
    float fiber = fbm(paperCoord * 3.2);
    float fineGrain = hash21(floor(gl_FragCoord.xy * 0.5)) * 0.024;

    /* Physical parchment scroll roller curvature shading at top & bottom 8% of viewport */
    float topRoll = smoothstep(0.0, 0.09, screenUv.y);
    float botRoll = smoothstep(0.0, 0.09, 1.0 - screenUv.y);
    float rollerShade = 0.87 + 0.13 * (topRoll * botRoll);

    /* Directional sanctuary oculus light source reacting gently to pointer */
    vec2 lightSrc = vec2(0.5 + uPointer.x * 0.07, 0.86 + uPointer.y * 0.05);
    float oculusDist = length((screenUv - lightSrc) * vec2(0.95, 1.15));
    float coneLight = 1.0 - smoothstep(0.08, 0.88, oculusDist);

    /* Deep perimeter Baroque tenebrism vignette keeping center reading pool luminous */
    float rad = length((screenUv - vec2(0.5, 0.50)) * vec2(1.12, 0.98));
    float vignette = 1.0 - smoothstep(0.32, 0.98, rad) * 0.34;

    vec3 dayBase = vec3(0.914, 0.871, 0.776);
    vec3 dayUmber = vec3(0.722, 0.643, 0.514);
    vec3 dayVellum = mix(dayUmber, dayBase * 1.03, clamp(vignette * 0.78 + coneLight * 0.34, 0.0, 1.0));
    dayVellum = dayVellum * (0.95 + 0.07 * fiber) * rollerShade - fineGrain;

    vec3 nightAbyss = vec3(0.020, 0.016, 0.031);
    vec3 nightCore = vec3(0.058, 0.047, 0.078);
    vec3 nightObsidian = mix(nightAbyss, nightCore, clamp(vignette * 0.68 + coneLight * 0.45, 0.0, 1.0));
    nightObsidian = nightObsidian * (0.86 + 0.24 * fiber) * rollerShade + fineGrain * 0.3;
    nightObsidian += vec3(0.085, 0.018, 0.030) * (1.0 - smoothstep(0.0, 0.78, rad));
    nightObsidian += vec3(0.09, 0.068, 0.038) * pow(coneLight, 2.2) * 0.6;

    vec3 col = mix(dayVellum, nightObsidian, night);

    /* Luminous water-drop surface wave ring & crimson ink meniscus */
    float crest = abs(waveRing);
    vec3 meniscus = mix(vec3(0.62, 0.09, 0.16), vec3(0.95, 0.87, 0.73), night);
    col = mix(col, meniscus, clamp(crest * 0.65, 0.0, 0.55));

    gl_FragColor = vec4(col, 1.0);
  }
`;

async function initThreeScrollEngine() {
  let THREE;
  try {
    THREE = await import('three');
  } catch (_primaryErr) {
    try {
      THREE = await import('./assets/vendor/three.module.min.js');
    } catch (fallbackErr) {
      dom.html.classList.add('is-css-3d-fallback');
      state.mode = 'css-fallback';
      state.shaderErrors.push(String(fallbackErr?.message || fallbackErr));
      return;
    }
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: dom.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (glErr) {
    dom.html.classList.add('is-css-3d-fallback');
    state.mode = 'css-fallback';
    state.shaderErrors.push(String(glErr?.message || glErr));
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.sortObjects = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / Math.max(window.innerHeight, 1),
    0.4,
    90
  );
  camera.position.set(0, 0, 0);

  const sharedUniforms = {
    uResolution: {
      value: new THREE.Vector2(window.innerWidth * dpr, window.innerHeight * dpr),
    },
    uNightBase: { value: state.nightBase },
    uNightTarget: { value: state.nightTarget },
    uRippleProgress: { value: 1.0 },
    uRippleOrigin: { value: new THREE.Vector2(0.5, 0.66) },
    uPointer: { value: new THREE.Vector2(0.0, 0.0) },
    uCameraZ: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  /* 1. Fullscreen Vellum & Scroll-Curvature Backdrop Mesh */
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: BG_VERTEX_SHADER,
    fragmentShader: BG_FRAGMENT_SHADER,
    uniforms: {
      uResolution: sharedUniforms.uResolution,
      uNightBase: sharedUniforms.uNightBase,
      uNightTarget: sharedUniforms.uNightTarget,
      uRippleProgress: sharedUniforms.uRippleProgress,
      uRippleOrigin: sharedUniforms.uRippleOrigin,
      uPointer: sharedUniforms.uPointer,
      uCameraZ: sharedUniforms.uCameraZ,
    },
    depthWrite: false,
    depthTest: false,
  });
  const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bgMesh.frustumCulled = false;
  bgMesh.renderOrder = -100;
  scene.add(bgMesh);

  /* 2. Texture Loader (triggers wake when each engraving arrives) */
  const loader = new THREE.TextureLoader();
  const texCache = new Map();
  function loadTex(url) {
    if (texCache.has(url)) return texCache.get(url);
    const t = loader.load(
      url,
      () => {
        requestWake();
      },
      undefined,
      (err) => {
        state.shaderErrors.push(`Texture failed: ${url}`);
        console.error('Texture load error:', url, err);
      }
    );
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    texCache.set(url, t);
    return t;
  }

  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dummyTex.needsUpdate = true;

  /* 3. Multi-Plane Sacred Theatrum Mundi Along Z = 0 -> -137 (33 Layered Planes) */
  const PLANE_SPECS = [
    /* --- REALM 0: FRONTISPIECE (Fiat Lux, Kircher Rose Aureole, Tree of Life, Sun/Moon Halos) --- */
    {
      url: './assets/cathedral-ghost.jpg',
      mode: 1,
      x: 0,
      y: 0.1,
      z: -13.0,
      w: 12.6,
      h: 9.0,
      opacity: 0.32,
      seed: 1.1,
      crimson: 0.06,
      angle: 1.57,
    },
    {
      url: './assets/dore-creation-of-light.jpg',
      mode: 1,
      x: 0,
      y: 0.35,
      z: -9.6,
      w: 8.8,
      h: 7.4,
      opacity: 0.48,
      seed: 1.4,
      crimson: 0.22,
      angle: 1.57,
    },
    { mode: 3, x: 0, y: 0.55, z: -7.8, w: 8.6, h: 7.4, opacity: 0.34, seed: 1.55, angle: 1.57 },
    { mode: 4, x: 0, y: 0.36, z: -6.3, w: 4.9, h: 4.9, opacity: 0.34, seed: 1.65, spin: 0.018 },
    {
      url: './assets/woodcut-tree-of-life.png',
      mode: 0,
      x: 0,
      y: 0.14,
      z: -5.6,
      w: 4.15,
      h: 4.15,
      opacity: 0.97,
      seed: 1.7,
      sunWeight: -1.0,
    },
    {
      url: './assets/woodcut-sunburst.png',
      mode: 0,
      x: 0,
      y: 0.62,
      z: -5.15,
      w: 2.32,
      h: 2.32,
      opacity: 0.94,
      seed: 2.1,
      sunWeight: 1.0,
      spin: 0.045,
    },
    {
      url: './assets/woodcut-moonburst.png',
      mode: 0,
      x: 0,
      y: 0.62,
      z: -5.12,
      w: 2.32,
      h: 2.32,
      opacity: 0.96,
      seed: 2.3,
      sunWeight: 0.0,
      spin: -0.04,
    },

    /* Parting Engraved Cloud Veil 0 -> I */
    { mode: 2, x: -2.4, y: -0.4, z: -14.0, w: 7.4, h: 5.2, opacity: 0.62, seed: 3.1, partDir: -1 },
    { mode: 2, x: 2.5, y: 0.5, z: -16.5, w: 7.4, h: 5.2, opacity: 0.58, seed: 4.4, partDir: 1 },

    /* --- REALM I (Z = -25): OPERA — Bellum in Caelo: Doré Falling Angel + Dürer St. Michael --- */
    {
      url: './assets/paradise-lost-01.jpg',
      mode: 1,
      x: -2.6,
      y: 0.12,
      z: -31.2,
      w: 5.5,
      h: 6.8,
      opacity: 0.96,
      seed: 5.2,
      crimson: 0.36,
      angle: 1.12,
      wingSide: -1,
    },
    { mode: 3, x: -1.9, y: 0.65, z: -30.2, w: 6.4, h: 6.8, opacity: 0.38, seed: 5.8, angle: 1.12, wingSide: -1 },
    {
      url: './assets/durer-michael-dragon.jpg',
      mode: 1,
      x: 3.35,
      y: 0.15,
      z: -35.8,
      w: 5.4,
      h: 6.6,
      opacity: 0.26,
      seed: 6.7,
      crimson: 0.24,
      angle: 1.35,
      wingSide: 1,
    },

    /* Parting Engraved Cloud Veil I -> II */
    { mode: 2, x: -2.6, y: 0.35, z: -40.0, w: 7.8, h: 5.4, opacity: 0.6, seed: 7.3, partDir: -1 },
    { mode: 2, x: 2.4, y: -0.35, z: -42.5, w: 7.8, h: 5.4, opacity: 0.58, seed: 8.6, partDir: 1 },

    /* --- REALM II (Z = -50): BLOG — Raphael in Eden + Doré Jacob's Ladder --- */
    {
      url: './assets/paradise-lost-02.jpg',
      mode: 1,
      x: 2.62,
      y: 0.08,
      z: -56.2,
      w: 5.5,
      h: 6.8,
      opacity: 0.96,
      seed: 9.4,
      crimson: 0.28,
      angle: 1.95,
      wingSide: 1,
    },
    { mode: 3, x: 1.85, y: 0.6, z: -55.0, w: 6.2, h: 6.6, opacity: 0.36, seed: 9.9, angle: 1.98, wingSide: 1 },
    {
      url: './assets/dore-jacobs-ladder.jpg',
      mode: 1,
      x: -3.25,
      y: 0.22,
      z: -61.2,
      w: 5.8,
      h: 7.0,
      opacity: 0.28,
      seed: 10.8,
      crimson: 0.25,
      angle: 1.18,
      wingSide: -1,
    },

    /* Parting Engraved Cloud Veil II -> III */
    { mode: 2, x: -2.5, y: -0.3, z: -65.0, w: 7.6, h: 5.2, opacity: 0.58, seed: 11.5, partDir: -1 },
    { mode: 2, x: 2.6, y: 0.4, z: -67.5, w: 7.6, h: 5.2, opacity: 0.58, seed: 12.9, partDir: 1 },

    /* --- REALM III (Z = -75): NOTES — Celestial Astrolabe + Dürer Seven Candlesticks + Aureole --- */
    {
      url: './assets/wing-celestial.jpg',
      mode: 1,
      x: -2.75,
      y: 0.12,
      z: -81.2,
      w: 5.8,
      h: 5.8,
      opacity: 0.94,
      seed: 14.2,
      crimson: 0.38,
      wingSide: -1,
      spin: 0.012,
    },
    { mode: 4, x: -2.75, y: 0.12, z: -79.8, w: 6.3, h: 6.3, opacity: 0.36, seed: 14.7, spin: -0.022, wingSide: -1 },
    {
      url: './assets/durer-seven-candlesticks.jpg',
      mode: 1,
      x: 3.4,
      y: -0.1,
      z: -85.8,
      w: 5.4,
      h: 6.7,
      opacity: 0.24,
      seed: 15.6,
      crimson: 0.22,
      wingSide: 1,
    },

    /* Parting Engraved Cloud Veil III -> IV */
    { mode: 2, x: -2.4, y: 0.4, z: -90.0, w: 7.8, h: 5.4, opacity: 0.6, seed: 16.4, partDir: -1 },
    { mode: 2, x: 2.5, y: -0.3, z: -92.5, w: 7.8, h: 5.4, opacity: 0.6, seed: 17.8, partDir: 1 },

    /* --- REALM IV (Z = -100): THOUGHTS — Alchemical Revelation Prism + Fiat Lux Shaft --- */
    {
      url: './assets/plate-revelation.jpg',
      mode: 1,
      x: 2.65,
      y: 0.1,
      z: -106.2,
      w: 5.7,
      h: 6.4,
      opacity: 0.95,
      seed: 19.1,
      crimson: 0.44,
      angle: 1.88,
      wingSide: 1,
    },
    { mode: 3, x: 2.1, y: 0.45, z: -104.8, w: 6.2, h: 6.8, opacity: 0.5, seed: 19.7, angle: 1.88, wingSide: 1 },
    {
      url: './assets/dore-creation-of-light.jpg',
      mode: 1,
      x: -3.2,
      y: 0.35,
      z: -111.0,
      w: 6.8,
      h: 5.2,
      opacity: 0.34,
      seed: 20.5,
      crimson: 0.2,
      wingSide: -1,
    },

    /* Parting Engraved Cloud Veil IV -> V */
    { mode: 2, x: -2.5, y: -0.35, z: -115.0, w: 8.0, h: 5.4, opacity: 0.6, seed: 21.7, partDir: -1 },
    { mode: 2, x: 2.5, y: 0.35, z: -117.5, w: 8.0, h: 5.4, opacity: 0.6, seed: 22.9, partDir: 1 },

    /* --- REALM V (Z = -125): TALKS — Dante Rosa Celeste (Paradiso XXXI) + Empyrean Vault --- */
    {
      url: './assets/hero-empyrean.jpg',
      mode: 1,
      x: 0.0,
      y: 0.7,
      z: -136.5,
      w: 11.4,
      h: 8.0,
      opacity: 0.58,
      seed: 24.0,
      crimson: 0.32,
      angle: 1.57,
    },
    {
      url: './assets/dore-rosa-celeste.jpg',
      mode: 1,
      x: 0.0,
      y: 0.95,
      z: -132.2,
      w: 9.2,
      h: 6.8,
      opacity: 0.94,
      seed: 24.3,
      crimson: 0.38,
      angle: 1.57,
    },
    { mode: 4, x: 0.0, y: 1.15, z: -130.8, w: 6.2, h: 6.2, opacity: 0.38, seed: 24.8, spin: 0.016 },
    { mode: 3, x: 0.0, y: 1.0, z: -129.8, w: 8.6, h: 7.2, opacity: 0.32, seed: 25.1, angle: 1.57 },
  ];

  const planes = [];
  const unitGeo = new THREE.PlaneGeometry(1, 1);

  PLANE_SPECS.forEach((spec, idx) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: PLANE_VERTEX_SHADER,
      fragmentShader: PLANE_FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: spec.url ? loadTex(spec.url) : dummyTex },
        uMode: { value: spec.mode },
        uOpacity: { value: spec.opacity },
        uSeed: { value: spec.seed || 1.0 },
        uCrimsonHint: { value: spec.crimson || 0.0 },
        uSunWeight: { value: spec.sunWeight !== undefined ? spec.sunWeight : -1.0 },
        uLightAngle: { value: spec.angle !== undefined ? spec.angle : 1.15 },
        uPointer: sharedUniforms.uPointer,
        uResolution: sharedUniforms.uResolution,
        uNightBase: sharedUniforms.uNightBase,
        uNightTarget: sharedUniforms.uNightTarget,
        uRippleProgress: sharedUniforms.uRippleProgress,
        uRippleOrigin: sharedUniforms.uRippleOrigin,
        uTime: sharedUniforms.uTime,
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });

    const mesh = new THREE.Mesh(unitGeo, mat);
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.scale.set(spec.w, spec.h, 1);
    mesh.renderOrder = idx;
    scene.add(mesh);

    planes.push({
      mesh,
      mat,
      baseX: spec.x,
      baseY: spec.y,
      baseZ: spec.z,
      baseW: spec.w,
      baseH: spec.h,
      baseOpacity: spec.opacity,
      partDir: spec.partDir || 0,
      wingSide: spec.wingSide || 0,
      spin: spec.spin || 0,
      isHeroTree: Boolean(spec.url && spec.url.includes('woodcut-tree-of-life')),
      isHeroHalo:
        Boolean(spec.url && (spec.url.includes('woodcut-sunburst') || spec.url.includes('woodcut-moonburst'))) ||
        (spec.mode === 4 && spec.z === -6.3),
    });
  });

  state.planeCount = planes.length;
  state.webglReady = true;
  state.mode = 'webgl-three';

  function syncHeroMedallionPlanes() {
    if (!dom.heroCoin || Math.abs(state.cameraZ) > 0.5) return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const rect = dom.heroCoin.getBoundingClientRect();
    if (rect.height <= 0) return;

    const ndcY = 1 - 2 * ((rect.top + rect.height * 0.5) / h);
    const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
    const heroScale = w <= 760 ? 0.86 : 1.0;

    planes.forEach((p) => {
      if (p.isHeroHalo) {
        const worldY = ndcY * Math.abs(p.baseZ) * tanHalfFov;
        p.mesh.position.y = worldY;
        p.mesh.scale.set(p.baseW * heroScale, p.baseH * heroScale, 1);
      } else if (p.isHeroTree) {
        const worldY = ndcY * Math.abs(p.baseZ) * tanHalfFov;
        p.mesh.position.y = worldY - 0.46 * heroScale;
        p.mesh.scale.set(p.baseW * heroScale, p.baseH * heroScale, 1);
      }
    });
  }

  function applyResponsiveStageScale() {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const aspect = w / h;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(w, h, false);
    const portraitBoost = aspect < 1 ? Math.min(16, (1 - aspect) * 26) : 0;
    camera.fov = 42 + portraitBoost;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    sharedUniforms.uResolution.value.set(w * nextDpr, h * nextDpr);

    const mobilePull = w <= 760 ? 0.32 : w <= 1080 ? 0.72 : 1.0;
    planes.forEach((p) => {
      if (p.wingSide !== 0) {
        p.effectiveX = p.baseX * mobilePull;
        p.mat.uniforms.uOpacity.value = w <= 760 ? p.baseOpacity * 0.52 : p.baseOpacity;
      } else {
        p.effectiveX = p.baseX;
        p.mat.uniforms.uOpacity.value = p.baseOpacity;
      }
    });
    syncHeroMedallionPlanes();
    requestWake();
  }

  window.__SYNC_HERO_MEDALLION__ = () => {
    syncHeroMedallionPlanes();
    requestWake();
  };

  window.addEventListener('resize', applyResponsiveStageScale, { passive: true });
  applyResponsiveStageScale();

  /* 4. Strictly On-Demand Animation Loop (Halts to 0 FPS when settled!) */
  let rafId = 0;

  function renderFrame(now) {
    rafId = 0;

    /* Critically damped camera Z & subtle mouse parallax */
    const zDiff = state.targetZ - state.cameraZ;
    const mxDiff = state.targetMouseX - state.mouseX;
    const myDiff = state.targetMouseY - state.mouseY;

    state.cameraZ += zDiff * 0.13;
    state.mouseX += mxDiff * 0.095;
    state.mouseY += myDiff * 0.095;

    /* Water-drop ink ripple progression */
    if (state.rippleActive) {
      const elapsed = now - state.rippleStartTime;
      const p = Math.min(1, Math.max(0, elapsed / state.rippleDurationMs));
      state.rippleProgress = p;
      sharedUniforms.uRippleProgress.value = p;
      if (p >= 1) {
        state.rippleActive = false;
        state.nightBase = state.nightTarget;
        sharedUniforms.uNightBase.value = state.nightBase;
      }
    }

    camera.position.set(state.mouseX * 0.34, state.mouseY * 0.22, state.cameraZ);
    camera.lookAt(state.mouseX * 0.12, state.mouseY * 0.08, state.cameraZ - 14.0);

    sharedUniforms.uCameraZ.value = state.cameraZ;
    sharedUniforms.uPointer.value.set(state.mouseX, state.mouseY);
    sharedUniforms.uTime.value = now * 0.001;

    /* Part clouds laterally as camera flies through & gently turn celestial wheels */
    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      if (p.partDir !== 0) {
        const dz = p.baseZ - state.cameraZ;
        /* As dz goes from -18 to +2, clouds part open symmetrically */
        const approach = Math.max(0, Math.min(1, (dz + 20) / 20));
        p.mesh.position.x = p.baseX + p.partDir * approach * 2.35;
      } else {
        p.mesh.position.x = p.effectiveX !== undefined ? p.effectiveX : p.baseX;
      }

      if (p.spin !== 0) {
        /* Coupled to scroll Z + active transition time so idle stays 0 FPS */
        p.mesh.rotation.z = -state.cameraZ * p.spin * 0.7 + (state.rippleActive ? now * 0.0004 * Math.sign(p.spin) : 0);
      }
    }

    renderer.render(scene, camera);
    updateDomRealmsForZ(state.cameraZ);

    const stillMoving =
      Math.abs(state.targetZ - state.cameraZ) > 0.0015 ||
      Math.abs(state.targetMouseX - state.mouseX) > 0.0015 ||
      Math.abs(state.targetMouseY - state.mouseY) > 0.0015 ||
      state.rippleActive;

    if (stillMoving) {
      state.isAnimating = true;
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      state.cameraZ = state.targetZ;
      state.mouseX = state.targetMouseX;
      state.mouseY = state.targetMouseY;
      updateDomRealmsForZ(state.cameraZ);
      renderer.render(scene, camera);
      state.isAnimating = false;
    }
  }

  requestWake = function wakeEngine() {
    if (!rafId) {
      state.isAnimating = true;
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  /* Expose ripple trigger hooked to exact coin screen coordinates */
  window.__TRIGGER_WATER_RIPPLE__ = (originXNorm, originYNorm, toNocturne) => {
    /* WebGL gl_FragCoord.y is bottom-up (0 at bottom, 1 at top) */
    sharedUniforms.uRippleOrigin.value.set(originXNorm, 1.0 - originYNorm);
    sharedUniforms.uNightBase.value = state.nightTarget;
    state.nightBase = state.nightTarget;
    state.nightTarget = toNocturne ? 1 : 0;
    sharedUniforms.uNightTarget.value = state.nightTarget;
    state.rippleProgress = 0;
    sharedUniforms.uRippleProgress.value = 0;
    state.rippleStartTime = performance.now();
    state.rippleActive = true;
    requestWake();
  };

  requestWake();
}

/* --------------------------------------------------------------------------
   SCROLL, HASH, PARALLAX, COIN-FLIP WATER RIPPLE & FILTER EVENTS
   -------------------------------------------------------------------------- */
let detentTimer = null;
let isAutoGliding = false;

function cancelGentleDetent() {
  if (detentTimer) {
    clearTimeout(detentTimer);
    detentTimer = null;
  }
  isAutoGliding = false;
}

function scheduleGentleDetent() {
  if (isAutoGliding) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  clearTimeout(detentTimer);
  detentTimer = setTimeout(() => {
    detentTimer = null;
    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < REALM_Z.length; i++) {
      const d = Math.abs(REALM_Z[i] - state.targetZ);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }
    /* Gently settle only when already close to a realm center (never hard-lock like PPT) */
    if (nearestDist > 0.2 && nearestDist <= 3.8) {
      isAutoGliding = true;
      scrollToRealmIndex(nearestIdx, false);
      setTimeout(() => {
        isAutoGliding = false;
      }, 650);
    }
  }, 240);
}

function syncTargetZFromScroll() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  state.targetZ = -progress * MAX_Z_TRAVEL;

  if (!state.webglReady) {
    state.cameraZ = state.targetZ;
    updateDomRealmsForZ(state.cameraZ);
  } else {
    requestWake();
  }
  scheduleGentleDetent();
}

function scrollToRealmIndex(realmIdx, instant = false) {
  const clamped = Math.max(0, Math.min(REALM_Z.length - 1, realmIdx));
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const targetRatio = -REALM_Z[clamped] / MAX_Z_TRAVEL;
  const targetScrollY = targetRatio * maxScroll;

  window.scrollTo({
    top: targetScrollY,
    behavior: instant ? 'auto' : 'smooth',
  });

  if (instant) {
    state.targetZ = REALM_Z[clamped];
    state.cameraZ = REALM_Z[clamped];
    updateDomRealmsForZ(state.cameraZ);
    requestWake();
  }
}

function handleCoinEditionToggle(sourceBtn) {
  const nextEdition = state.edition === 'day' ? 'nocturne' : 'day';
  state.edition = nextEdition;
  const saved = safeStorageSet(STORAGE_EDITION, nextEdition);

  /* Measure exact screen center of the clicked portrait coin */
  let ox = 0.5;
  let oy = 0.32;
  if (sourceBtn) {
    const rect = sourceBtn.getBoundingClientRect();
    ox = (rect.left + rect.width * 0.5) / Math.max(window.innerWidth, 1);
    oy = (rect.top + rect.height * 0.5) / Math.max(window.innerHeight, 1);
    sourceBtn.classList.remove('is-flipping');
    void sourceBtn.offsetWidth;
    sourceBtn.classList.add('is-flipping');
    setTimeout(() => sourceBtn.classList.remove('is-flipping'), 720);
  }

  /* Wait 180ms so the coin flips past 90deg edge-on, then drop into water & spread ink! */
  setTimeout(() => {
    dom.html.setAttribute('data-edition', nextEdition);
    if (typeof window.__TRIGGER_WATER_RIPPLE__ === 'function') {
      window.__TRIGGER_WATER_RIPPLE__(ox, oy, nextEdition === 'nocturne');
    }
    const ui = DATA.ui[state.lang];
    const coinAria = nextEdition === 'nocturne' ? ui.avatarAriaNight : ui.avatarAriaDay;
    [dom.heroCoin, dom.hudCoin].forEach((btn) => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(nextEdition === 'nocturne'));
      btn.setAttribute('aria-label', coinAria);
    });
    showToast(
      !saved
        ? ui.toastStorageWarn
        : nextEdition === 'nocturne'
        ? ui.toastEditionNight
        : ui.toastEditionDay
    );
  }, 180);
}

function handleLanguageToggle() {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  const saved = safeStorageSet(STORAGE_LANG, state.lang);
  if (dom.langSeal) {
    dom.langSeal.classList.remove('is-biting');
    void dom.langSeal.offsetWidth;
    dom.langSeal.classList.add('is-biting');
    setTimeout(() => dom.langSeal.classList.remove('is-biting'), 380);
  }
  renderAllContent();
  const ui = DATA.ui[state.lang];
  showToast(!saved ? ui.toastStorageWarn : state.lang === 'en' ? ui.toastLangEn : ui.toastLangZh);
}

function bindInteractions() {
  window.addEventListener('scroll', syncTargetZFromScroll, { passive: true });
  window.addEventListener('wheel', cancelGentleDetent, { passive: true });
  window.addEventListener('touchstart', cancelGentleDetent, { passive: true });
  window.addEventListener('keydown', cancelGentleDetent, { passive: true });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      state.targetMouseX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      state.targetMouseY = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      requestWake();
    },
    { passive: true }
  );

  if (dom.heroCoin) {
    dom.heroCoin.addEventListener('click', () => handleCoinEditionToggle(dom.heroCoin));
  }
  if (dom.hudCoin) {
    dom.hudCoin.addEventListener('click', () => handleCoinEditionToggle(dom.hudCoin));
  }
  if (dom.hudHomeBtn) {
    dom.hudHomeBtn.addEventListener('click', () => scrollToRealmIndex(0));
  }
  if (dom.langSeal) {
    dom.langSeal.addEventListener('click', handleLanguageToggle);
  }

  /* Delegated realm navigation & category filters */
  document.addEventListener('click', (e) => {
    const gotoEl = e.target.closest('[data-goto-realm]');
    if (gotoEl) {
      e.preventDefault();
      const idx = Number(gotoEl.getAttribute('data-goto-realm'));
      if (!Number.isNaN(idx)) {
        history.replaceState(null, '', REALM_HASHES[idx] || '#top');
        scrollToRealmIndex(idx);
      }
      return;
    }

    const blogBtn = e.target.closest('[data-blog-filter]');
    if (blogBtn) {
      state.blogFilter = blogBtn.getAttribute('data-blog-filter');
      renderBlogSection(state.lang, DATA.ui[state.lang]);
      return;
    }

    const notesBtn = e.target.closest('[data-notes-filter]');
    if (notesBtn) {
      state.notesFilter = notesBtn.getAttribute('data-notes-filter');
      renderNotesSection(state.lang, DATA.ui[state.lang]);
      return;
    }

    const thoughtsBtn = e.target.closest('[data-thoughts-filter]');
    if (thoughtsBtn) {
      state.thoughtsFilter = thoughtsBtn.getAttribute('data-thoughts-filter');
      renderThoughtsSection(state.lang, DATA.ui[state.lang]);
    }
  });

  window.addEventListener('hashchange', () => {
    const idx = HASH_TO_REALM[window.location.hash.toLowerCase()];
    if (idx !== undefined) {
      scrollToRealmIndex(idx);
    }
  });
}

/* --------------------------------------------------------------------------
   BOOT
   -------------------------------------------------------------------------- */
function boot() {
  dom.html.setAttribute('data-edition', state.edition);
  renderAllContent();
  bindInteractions();

  const initialIdx = HASH_TO_REALM[window.location.hash.toLowerCase()];
  if (initialIdx !== undefined && initialIdx > 0) {
    requestAnimationFrame(() => scrollToRealmIndex(initialIdx, true));
  } else {
    syncTargetZFromScroll();
  }
  updateDomRealmsForZ(state.cameraZ);

  initThreeScrollEngine();
}

boot();
