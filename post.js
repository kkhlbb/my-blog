/* ==========================================================================
   ASTON v14 — Sacred Chiaroscuro Codex Reader Engine (post.html)
   - Shares the v13 Three.js + GLSL vellum, tenebrist sanctuary oculus,
     outer-margin Doré/Dürer engravings, Kircher rose aureole & god-rays
   - 3D Portrait Coin-Flip + Water-Drop Sumi-Ink Ripple Day ⇄ Nocturne Shader
   - Strictly On-Demand Rendering (0 FPS idle when reading)
   - Full ZH ⇄ EN global switching (Thoughts prose stays strictly zh-CN)
   - Unified local notes storage across index.html & post.html
   ========================================================================== */

const CONTENT = window.ASTON_CONTENT;
if (!CONTENT) {
  throw new Error('ASTON_CONTENT failed to load from content.js');
}

const STORAGE = {
  LANG: 'aston_lang',
  EDITION: 'aston_edition',
};

const ARROW_LEFT_SVG =
  '<svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true"><path d="M14.5 9H3.5M8 4.5L3.5 9 8 13.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" /></svg>';
const ARROW_RIGHT_SVG =
  '<svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true"><path d="M3.5 9h11M10 4.5L14.5 9 10 13.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" /></svg>';
const FLOURISH_DIVIDER_SVG =
  '<div class="folio-ornament" aria-hidden="true"><svg viewBox="0 0 120 14" width="120" height="14"><path d="M2 7h46M72 7h46M60 1v12M54 7h12M57.5 2.5h5M57.5 11.5h5" fill="none" stroke="currentColor" stroke-width="1.2" /></svg></div>';

/* --------------------------------------------------------------------------
   SAFE STORAGE & TOAST
   -------------------------------------------------------------------------- */
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el || !msg) return;
  el.textContent = msg;
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function readStorage(key, fallback) {
  try {
    const val = window.localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch (err) {
    console.warn('[ASTON] localStorage read failed:', key, err);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn('[ASTON] localStorage write failed:', key, err);
    showToast(t('toastStorageWarn'));
    return false;
  }
}

/* --------------------------------------------------------------------------
   ROUTE & STATE
   -------------------------------------------------------------------------- */
const params = new URLSearchParams(window.location.search);

function resolveInitialLang() {
  const p = params.get('lang');
  if (p === 'zh' || p === 'en') return p;
  return readStorage(STORAGE.LANG, null) === 'en' ? 'en' : 'zh';
}

function resolveInitialEdition() {
  const theme = params.get('theme');
  if (theme === 'nocturne') return 'nocturne';
  if (theme === 'day') return 'day';
  return readStorage(STORAGE.EDITION, null) === 'nocturne' ? 'nocturne' : 'day';
}

const state = {
  lang: resolveInitialLang(),
  edition: resolveInitialEdition(),
  type: params.get('type') || 'blog',
  id: params.get('id') || '',
  answerOpen: false,
  tocOpen: false,
  slideIdx: 0,
  speakerNoteOpen: true,
  lightboxImages: [],
  lightboxIdx: -1,

  /* WebGL telemetry & transition state */
  mouseX: 0,
  mouseY: 0,
  targetMouseX: 0,
  targetMouseY: 0,
  scrollNorm: 0,
  nightBase: 0,
  nightTarget: 0,
  rippleActive: false,
  rippleProgress: 1,
  rippleStartTime: 0,
  rippleDurationMs: 1480,
  isAnimating: false,
  webglReady: false,
  mode: 'initializing',
  shaderErrors: [],
};

state.nightBase = state.edition === 'nocturne' ? 1 : 0;
state.nightTarget = state.nightBase;
window.__ASTON_READER_STATE__ = state;

function t(key) {
  const dict = CONTENT.ui[state.lang] || CONTENT.ui.zh;
  return dict[key] !== undefined ? dict[key] : key;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAllNotes() {
  return CONTENT.notes;
}

function isMobileReader() {
  const override = (() => {
    try { return window.sessionStorage.getItem('aston_view_override') || ''; } catch (_) { return ''; }
  })();
  if (override === 'mobile') return true;
  if (override === 'desktop') return false;
  const uaMobile = /Android|iPhone|iPod|Mobile|MicroMessenger|IEMobile|Opera Mini/i.test(navigator.userAgent);
  return window.innerWidth <= 760 || (uaMobile && window.innerWidth <= 960);
}

const MOBILE_MODE = isMobileReader();
const HOME_PAGE = MOBILE_MODE ? './m.html' : './index.html';

function getSectionConfig() {
  switch (state.type) {
    case 'blog':
      return { anchor: '#blog', backKey: 'backToBlog', liturgyKey: 'blog' };
    case 'note':
      return { anchor: '#notes', backKey: 'backToNotes', liturgyKey: 'notes' };
    case 'thought':
      return { anchor: '#thoughts', backKey: 'backToThoughts', liturgyKey: 'thoughts' };
    case 'talk':
      return { anchor: '#talks', backKey: 'backToTalks', liturgyKey: 'talks' };
    default:
      return { anchor: '#top', backKey: 'backHome', liturgyKey: 'prologus' };
  }
}

/* --------------------------------------------------------------------------
   SHARED CHROME & READING PROGRESS
   -------------------------------------------------------------------------- */
function applyChrome() {
  const isEn = state.lang === 'en';
  const isNocturne = state.edition === 'nocturne';
  const cfg = getSectionConfig();

  document.documentElement.lang = isEn ? 'en' : 'zh-CN';
  document.documentElement.setAttribute('data-edition', isNocturne ? 'nocturne' : 'day');
  document.body.setAttribute('data-view', state.type);

  const sealBtn = document.getElementById('lang-seal');
  if (sealBtn) {
    sealBtn.setAttribute('aria-pressed', isEn ? 'true' : 'false');
    sealBtn.setAttribute('aria-label', t('langSealAria'));
  }

  const backLink = document.getElementById('reader-back-link');
  if (backLink) {
    backLink.href = `${HOME_PAGE}${cfg.anchor}`;
    backLink.innerHTML = `${ARROW_LEFT_SVG}<span>${escapeHtml(t(cfg.backKey))}</span>`;
  }

  /* Update brand & footer links on mobile so they return cleanly to m.html */
  if (MOBILE_MODE) {
    document.querySelectorAll('a[href="./index.html"], a[href^="./index.html#"]').forEach((el) => {
      el.setAttribute('href', el.getAttribute('href').replace('./index.html', './m.html'));
    });
  }

  const coinBtn = document.getElementById('reader-avatar-toggle');
  if (coinBtn) {
    const label = isNocturne ? t('avatarAriaNight') : t('avatarAriaDay');
    coinBtn.setAttribute('aria-pressed', isNocturne ? 'true' : 'false');
    coinBtn.setAttribute('aria-label', label);
    coinBtn.title = label;
  }
}

function updateReadingProgress() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  state.scrollNorm = progress;
  const bar = document.getElementById('reading-progress-bar');
  if (bar) {
    bar.style.transform = `scaleX(${progress.toFixed(4)})`;
  }
  requestWake();
}

/* --------------------------------------------------------------------------
   PREV / NEXT LEAF PAGER & LOST FOLIO 404
   -------------------------------------------------------------------------- */
function renderPrevNext(items, currentId, type, getTitle, titleLang = '') {
  const idx = items.findIndex((x) => x.id === currentId);
  if (idx === -1 || items.length <= 1) return '';
  const prev = idx > 0 ? items[idx - 1] : null;
  const next = idx < items.length - 1 ? items[idx + 1] : null;
  const langAttr = titleLang ? ` lang="${escapeHtml(titleLang)}"` : '';

  return `
    <nav class="folio-pager" aria-label="Adjacent entries">
      ${
        prev
          ? `<a class="folio-pager__leaf" href="./post.html?type=${escapeHtml(type)}&amp;id=${encodeURIComponent(prev.id)}">
              <span class="folio-pager__dir">${ARROW_LEFT_SVG}<span>${escapeHtml(t('prevEntry'))}</span></span>
              <strong class="folio-pager__title"${langAttr}>${escapeHtml(getTitle(prev))}</strong>
            </a>`
          : '<div></div>'
      }
      ${
        next
          ? `<a class="folio-pager__leaf folio-pager__leaf--next" href="./post.html?type=${escapeHtml(type)}&amp;id=${encodeURIComponent(next.id)}">
              <span class="folio-pager__dir"><span>${escapeHtml(t('nextEntry'))}</span>${ARROW_RIGHT_SVG}</span>
              <strong class="folio-pager__title"${langAttr}>${escapeHtml(getTitle(next))}</strong>
            </a>`
          : '<div></div>'
      }
    </nav>
  `;
}

function renderNotFound() {
  document.title = `${t('notFoundTitle')} — ASTON`;
  return `
    <article class="folio-lost">
      <header class="folio-head">
        <h1 class="folio-title">${escapeHtml(t('notFoundTitle'))}</h1>
        <p class="folio-meta">
          <span class="folio-rubric">404</span>
        </p>
      </header>
      <p class="folio-note-body">${escapeHtml(t('notFoundDesc'))}</p>
      <a href="./index.html" class="codex-btn codex-btn--primary">${ARROW_LEFT_SVG}<span>${escapeHtml(t('backHome'))}</span></a>
    </article>
  `;
}

/* --------------------------------------------------------------------------
   RICH TEXT MATH TOKENIZER & LAZY LOCAL KATEX LOADER
   -------------------------------------------------------------------------- */
function formatInlineMathText(text) {
  const raw = String(text ?? '');
  if (!raw.includes('$')) return escapeHtml(raw);
  const parts = [];
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let lastIdx = 0;
  let match;
  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      parts.push(escapeHtml(raw.slice(lastIdx, match.index)));
    }
    if (match[1] !== undefined) {
      parts.push(`<div class="folio-math-block" data-tex="${escapeHtml(match[1].trim())}">${escapeHtml(match[1].trim())}</div>`);
    } else if (match[2] !== undefined) {
      parts.push(`<span class="folio-math-inline" data-tex="${escapeHtml(match[2].trim())}">${escapeHtml(match[2].trim())}</span>`);
    }
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < raw.length) {
    parts.push(escapeHtml(raw.slice(lastIdx)));
  }
  return parts.join('');
}

let katexLoaderPromise = null;
function loadLocalKatex() {
  if (window.katex) return Promise.resolve(window.katex);
  if (katexLoaderPromise) return katexLoaderPromise;
  katexLoaderPromise = new Promise((resolve, reject) => {
    if (!document.getElementById('katex-local-css')) {
      const link = document.createElement('link');
      link.id = 'katex-local-css';
      link.rel = 'stylesheet';
      link.href = './assets/vendor/katex/katex.min.css';
      document.head.appendChild(link);
    }
    const script = document.createElement('script');
    script.src = './assets/vendor/katex/katex.min.js';
    script.defer = true;
    script.onload = () => (window.katex ? resolve(window.katex) : reject(new Error('KaTeX global missing')));
    script.onerror = () => reject(new Error('Failed to load local KaTeX'));
    document.head.appendChild(script);
  });
  return katexLoaderPromise;
}

function hydrateMathIfNeeded() {
  const nodes = document.querySelectorAll('.folio-math-block[data-tex], .folio-math-inline[data-tex]');
  if (!nodes.length) return;
  loadLocalKatex()
    .then((katex) => {
      nodes.forEach((el) => {
        const tex = el.getAttribute('data-tex') || '';
        const displayMode = el.classList.contains('folio-math-block');
        try {
          katex.render(tex, el, { displayMode, throwOnError: false });
        } catch (err) {
          console.warn('[ASTON] KaTeX render warning:', err);
        }
      });
    })
    .catch((err) => {
      console.warn('[ASTON] KaTeX lazy load failed:', err);
    });
}

let tocObserver = null;
function setupTocObserver() {
  if (tocObserver) {
    tocObserver.disconnect();
    tocObserver = null;
  }
  const headings = Array.from(document.querySelectorAll('.folio-prose h2[id]'));
  const links = Array.from(document.querySelectorAll('[data-toc-target]'));
  if (headings.length < 2 || !links.length || !('IntersectionObserver' in window)) return;

  const setActive = (id) => {
    links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('data-toc-target') === id));
  };
  setActive(headings[0].id);

  tocObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) {
        setActive(visible[0].target.id);
      }
    },
    { rootMargin: '-12% 0px -68% 0px', threshold: 0 }
  );
  headings.forEach((h) => tocObserver.observe(h));
}

function openLightbox(idx) {
  const box = document.getElementById('codex-lightbox');
  const img = document.getElementById('lightbox-img');
  const cap = document.getElementById('lightbox-caption');
  const count = document.getElementById('lightbox-count');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const list = state.lightboxImages;
  if (!box || !img || !list.length) return;

  const total = list.length;
  const safeIdx = ((idx % total) + total) % total;
  state.lightboxIdx = safeIdx;
  const item = list[safeIdx];

  img.src = item.src;
  img.alt = item.alt || item.caption || '';
  if (cap) cap.textContent = item.caption || item.alt || '';
  if (count) {
    count.textContent = total > 1 ? `${String(safeIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}` : '';
  }
  if (prevBtn) prevBtn.hidden = total <= 1;
  if (nextBtn) nextBtn.hidden = total <= 1;
  box.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const box = document.getElementById('codex-lightbox');
  if (!box || box.hidden) return;
  box.hidden = true;
  state.lightboxIdx = -1;
  document.body.style.overflow = '';
}

/* --------------------------------------------------------------------------
   VIEW 1 · BLOG (?type=blog&id=...)
   -------------------------------------------------------------------------- */
function renderBlogArticle() {
  const post = CONTENT.blog.find((p) => p.id === state.id) || (!state.id ? CONTENT.blog[0] : null);
  if (!post) return renderNotFound();

  const d = post[state.lang] || post.zh;
  document.title = `${d.title} — ASTON`;

  const headings = [];
  state.lightboxImages = [];

  const blocksHtml = (d.blocks || [])
    .map((b) => {
      if (b.type === 'h3' || b.type === 'h2') {
        const hid = `sec-${headings.length + 1}`;
        headings.push({ id: hid, text: b.text });
        return `<h2 id="${hid}">${escapeHtml(b.text)}</h2>`;
      }
      if (b.type === 'quote') return `<blockquote>${formatInlineMathText(b.text)}</blockquote>`;
      if (b.type === 'math') {
        const tex = (b.tex || b.text || '').trim();
        return `<div class="folio-math-block" data-tex="${escapeHtml(tex)}">${escapeHtml(tex)}</div>`;
      }
      if (b.type === 'image' && b.src) {
        const imgIdx = state.lightboxImages.length;
        state.lightboxImages.push({ src: b.src, alt: b.alt || '', caption: b.caption || '' });
        return `
          <figure class="folio-figure">
            <button type="button" class="folio-figure__btn" data-lightbox-open="${imgIdx}" aria-label="${escapeHtml(b.caption || b.alt || 'Zoom image')}">
              <img class="folio-figure__img" src="${escapeHtml(b.src)}" alt="${escapeHtml(b.alt || b.caption || '')}" loading="lazy" decoding="async" />
            </button>
            ${b.caption ? `<figcaption class="folio-figure__caption">${escapeHtml(b.caption)}</figcaption>` : ''}
          </figure>
        `;
      }
      return `<p>${formatInlineMathText(b.text)}</p>`;
    })
    .join('');

  const hasToc = headings.length >= 2;
  const tocItemsHtml = headings
    .map((h) => `<li><a class="folio-toc-link" href="#${h.id}" data-toc-target="${h.id}">${escapeHtml(h.text)}</a></li>`)
    .join('');

  const tocDesktopHtml = hasToc
    ? `<aside class="folio-toc-rail" aria-label="${escapeHtml(t('tocHeading'))}">
         <span class="folio-toc-rail__title">${escapeHtml(t('tocHeading'))}</span>
         <ol class="folio-toc-list">${tocItemsHtml}</ol>
       </aside>`
    : '';

  const tocMobileHtml = hasToc
    ? `<div class="folio-toc-mobile">
         <button type="button" class="folio-toc-mobile__toggle" data-action="toggle-toc" aria-expanded="${state.tocOpen ? 'true' : 'false'}">
           <span>${escapeHtml(state.tocOpen ? t('tocCollapse') : t('tocExpand'))} (${headings.length})</span>
           <span aria-hidden="true">${state.tocOpen ? '−' : '+'}</span>
         </button>
         <div class="drawer" data-open="${state.tocOpen ? 'true' : 'false'}">
           <div><ol class="folio-toc-mobile__list">${tocItemsHtml}</ol></div>
         </div>
       </div>`
    : '';

  return `
    ${tocDesktopHtml}
    <article class="folio-article">
      <header class="folio-head">
        <h1 class="folio-title">${escapeHtml(d.title)}</h1>
        <div class="folio-meta">
          <span class="folio-rubric">${escapeHtml(d.tagLabel)}</span>
          <span class="folio-meta__sep" aria-hidden="true">·</span>
          <span>${escapeHtml(post.date)}</span>
        </div>
      </header>
      ${tocMobileHtml}

      <div class="folio-prose">
        ${blocksHtml}
      </div>

      ${FLOURISH_DIVIDER_SVG}
      ${renderPrevNext(CONTENT.blog, post.id, 'blog', (p) => (p[state.lang] || p.zh).title)}
    </article>
  `;
}

/* --------------------------------------------------------------------------
   VIEW 2 · NOTE (READ-ONLY · ?type=note&id=...)
   -------------------------------------------------------------------------- */
function renderNotePage() {
  const allNotes = getAllNotes();
  const note = allNotes.find((n) => n.id === state.id) || (!state.id ? allNotes[0] : null);
  if (!note) return renderNotFound();

  const data = note[state.lang] || note.zh;
  const kindLabel = (CONTENT.noteKinds[note.type] || CONTENT.noteKinds.snippet)[state.lang];
  const hasAnswer = Boolean(data.answer && data.answer.trim());
  document.title = `${data.title} — ASTON`;

  return `
    <article class="folio-article">
      <header class="folio-head">
        <h1 class="folio-title">${escapeHtml(data.title)}</h1>
        <div class="folio-meta">
          <span class="folio-rubric">${escapeHtml(kindLabel)}</span>
          <span class="folio-meta__sep" aria-hidden="true">·</span>
          <span>${escapeHtml(note.date)}</span>
        </div>
      </header>

      <div class="folio-single">
        <p class="folio-note-body">${formatInlineMathText(data.body)}</p>

        ${
          hasAnswer
            ? `
          <div class="folio-answer-wrap">
            <button
              type="button"
              class="codex-btn codex-btn--primary"
              data-action="toggle-answer"
              aria-expanded="${state.answerOpen ? 'true' : 'false'}"
            >${escapeHtml(state.answerOpen ? t('notesCollapseAnswer') : t('notesExpandAnswer'))}</button>
            <div class="drawer" data-open="${state.answerOpen ? 'true' : 'false'}">
              <div>
                <div class="folio-answer-box">
                  <h2 class="folio-answer-heading">${escapeHtml(t('notesAnswerHeading'))}</h2>
                  <p>${formatInlineMathText(data.answer)}</p>
                </div>
              </div>
            </div>
          </div>
        `
            : ''
        }
      </div>

      ${FLOURISH_DIVIDER_SVG}
      ${renderPrevNext(allNotes, note.id, 'note', (n) => (n[state.lang] || n.zh).title)}
    </article>
  `;
}

/* --------------------------------------------------------------------------
   VIEW 3 · THOUGHT (?type=thought&id=..., STRICTLY CHINESE-ONLY PROSE)
   -------------------------------------------------------------------------- */
function renderThoughtPage() {
  const item = CONTENT.thoughts.find((x) => x.id === state.id) || (!state.id ? CONTENT.thoughts[0] : null);
  if (!item) return renderNotFound();

  const catLabel = (CONTENT.thoughtCats[item.category] || CONTENT.thoughtCats.all)[state.lang];
  const badgeHtml =
    state.lang === 'en'
      ? 'Essays written in Chinese only · <span lang="zh-CN">中文原稿</span>'
      : escapeHtml(t('thoughtsOnlyBadge'));
  document.title = `${item.title} — ASTON`;

  return `
    <article class="folio-article">
      <header class="folio-head">
        <h1 class="folio-title" lang="zh-CN">${escapeHtml(item.title)}</h1>
        <div class="folio-meta">
          <span class="folio-rubric">${escapeHtml(catLabel)}</span>
          <span class="folio-cn-mark">${badgeHtml}</span>
          <span class="folio-meta__sep" aria-hidden="true">·</span>
          <span>${escapeHtml(item.date)}</span>
        </div>
      </header>

      <div class="folio-single folio-prose" lang="zh-CN">
        <blockquote class="folio-quote">${escapeHtml(item.quote)}</blockquote>
        ${item.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>

      ${FLOURISH_DIVIDER_SVG}
      ${renderPrevNext(CONTENT.thoughts, item.id, 'thought', (x) => x.title, 'zh-CN')}
    </article>
  `;
}

/* --------------------------------------------------------------------------
   VIEW 4 · TALK & 16:9 MAGIC-LANTERN SLIDE PROJECTOR (?type=talk&id=...)
   -------------------------------------------------------------------------- */
function renderTalkPage() {
  const talk = CONTENT.talks.find((x) => x.id === state.id) || (!state.id ? CONTENT.talks[0] : null);
  if (!talk) return renderNotFound();

  const d = talk[state.lang] || talk.zh;
  document.title = `${d.title} — ASTON`;
  const total = d.slides.length;
  if (state.slideIdx >= total) state.slideIdx = 0;
  if (state.slideIdx < 0) state.slideIdx = total - 1;
  const slide = d.slides[state.slideIdx];
  const art = talk.slideArts[state.slideIdx] || talk.cover;
  const numLabel = `${String(state.slideIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  const steps = d.slides
    .map(
      (_, i) => `
      <button
        type="button"
        class="lantern-step ${i === state.slideIdx ? 'is-current' : ''}"
        data-action="goto-slide"
        data-idx="${i}"
      >${String(i + 1).padStart(2, '0')}</button>
    `
    )
    .join('');

  return `
    <article class="folio-article">
      <header class="folio-head">
        <h1 class="folio-title">${escapeHtml(d.title)}</h1>
        <div class="folio-meta">
          <span class="folio-rubric">${escapeHtml(d.role)}</span>
          <span class="folio-meta__sep" aria-hidden="true">·</span>
          <span>${escapeHtml(talk.date)}</span>
          <span class="folio-meta__sep" aria-hidden="true">·</span>
          <span>${escapeHtml(d.city)}</span>
          <span class="folio-meta__sep" aria-hidden="true">·</span>
          <span>${escapeHtml(d.event)}</span>
        </div>
      </header>

      <div class="lantern-stage" id="slide-stage" tabindex="0" aria-label="16:9 Slide Deck">
        <div class="lantern-frame">
          <div class="lantern-frame__text">
            <div class="lantern-frame__meta">
              <span>${escapeHtml(d.event)}</span>
              <span id="slide-counter">${numLabel}</span>
            </div>
            <h2 class="lantern-frame__title">${escapeHtml(slide.title)}</h2>
            <ul class="lantern-frame__bullets">
              ${slide.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
            </ul>
            <div class="lantern-frame__foot">${escapeHtml(talk.date)} · ${escapeHtml(d.city)} · ${escapeHtml(d.role)}</div>
          </div>
          <div class="lantern-frame__art">
            <img src="${escapeHtml(art)}" alt="${escapeHtml(slide.title)}" width="640" height="480" />
          </div>
        </div>

        <div class="lantern-controls">
          <div class="lantern-controls__steps">
            <button type="button" class="codex-btn codex-btn--sm" data-action="step-slide" data-delta="-1">${ARROW_LEFT_SVG}<span>${escapeHtml(t('talksPrevSlide'))}</span></button>
            ${steps}
            <button type="button" class="codex-btn codex-btn--sm" data-action="step-slide" data-delta="1"><span>${escapeHtml(t('talksNextSlide'))}</span>${ARROW_RIGHT_SVG}</button>
          </div>
          <button
            type="button"
            class="codex-btn codex-btn--sm"
            data-action="toggle-speaker-note"
            aria-expanded="${state.speakerNoteOpen ? 'true' : 'false'}"
          >${escapeHtml(t('talksSpeakerNote'))}</button>
        </div>

        <div class="drawer" data-open="${state.speakerNoteOpen ? 'true' : 'false'}">
          <div>
            <p class="lantern-note"><strong>${escapeHtml(t('talksSpeakerNote'))}:</strong> ${escapeHtml(slide.note)}</p>
          </div>
        </div>
      </div>

      <section class="folio-chronicle">
        <h2>${escapeHtml(t('talksRecapHeading'))}</h2>
        <dl class="chronicle-dl">
          <div><dt>${escapeHtml(t('talksAudience'))}</dt><dd>${escapeHtml(d.recap.audience)}</dd></div>
          <div><dt>${escapeHtml(t('talksQa'))}</dt><dd>${escapeHtml(d.recap.qa)}</dd></div>
          <div><dt>${escapeHtml(t('talksResult'))}</dt><dd>${escapeHtml(d.recap.result)}</dd></div>
        </dl>
      </section>

      ${FLOURISH_DIVIDER_SVG}
      ${renderPrevNext(CONTENT.talks, talk.id, 'talk', (tk) => (tk[state.lang] || tk.zh).title)}
    </article>
  `;
}

/* --------------------------------------------------------------------------
   RENDER DISPATCH & FORM BINDING
   -------------------------------------------------------------------------- */
function render() {
  applyChrome();
  const root = document.getElementById('reader-root');
  if (!root) return;

  switch (state.type) {
    case 'blog':
      root.innerHTML = renderBlogArticle();
      break;
    case 'note':
      root.innerHTML = renderNotePage();
      break;
    case 'thought':
      root.innerHTML = renderThoughtPage();
      break;
    case 'talk':
      root.innerHTML = renderTalkPage();
      break;
    default:
      root.innerHTML = renderNotFound();
      break;
  }
  updateReadingProgress();
  setupTocObserver();
  hydrateMathIfNeeded();
}

/* --------------------------------------------------------------------------
   SHARED SACRED WEBGL ENGINE (OUTER-MARGIN ENGRAVINGS + WATER-DROP RIPPLE)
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

  float evalNightField(vec2 screenUv, out float waveRing) {
    if (uRippleProgress >= 0.999) {
      waveRing = 0.0;
      return uNightTarget;
    }
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 delta = screenUv - uRippleOrigin;
    delta.x *= aspect;
    float dist = length(delta);

    float maxRadius = length(vec2(max(uRippleOrigin.x, 1.0 - uRippleOrigin.x) * aspect,
                                  max(uRippleOrigin.y, 1.0 - uRippleOrigin.y))) + 0.22;

    float p = clamp(uRippleProgress, 0.0, 1.0);
    float eased = pow(p, 0.86);
    float radius = eased * maxRadius;

    float inkNoise = (fbm(delta * 6.2 + p * 1.3) - 0.5) * 0.14;
    float front = dist - radius + inkNoise;
    float inside = 1.0 - smoothstep(-0.04, 0.05, front);

    float ringEnv = exp(-abs(dist - radius) * 13.0) * (1.0 - p * 0.85);
    waveRing = sin((dist - radius) * 56.0) * ringEnv;

    return mix(uNightBase, uNightTarget, inside);
  }
`;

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
  uniform float uScrollNorm;
  uniform vec2 uPointer;
  ${SHARED_RIPPLE_GLSL}

  void main() {
    vec2 screenUv = gl_FragCoord.xy / uResolution;
    float waveRing = 0.0;
    float night = evalNightField(screenUv, waveRing);

    vec2 paperCoord = screenUv * vec2(uResolution.x / 260.0, uResolution.y / 260.0)
                    + vec2(0.0, -uScrollNorm * 1.4);
    float fiber = fbm(paperCoord * 3.2);
    float fineGrain = hash21(floor(gl_FragCoord.xy * 0.5)) * 0.024;

    float topRoll = smoothstep(0.0, 0.08, screenUv.y);
    float botRoll = smoothstep(0.0, 0.08, 1.0 - screenUv.y);
    float rollerShade = 0.90 + 0.10 * (topRoll * botRoll);

    vec2 lightSrc = vec2(0.5 + uPointer.x * 0.06, 0.88 + uPointer.y * 0.04);
    float oculusDist = length((screenUv - lightSrc) * vec2(0.95, 1.15));
    float coneLight = 1.0 - smoothstep(0.10, 0.90, oculusDist);

    float rad = length((screenUv - vec2(0.5, 0.50)) * vec2(1.08, 0.96));
    float vignette = 1.0 - smoothstep(0.36, 1.0, rad) * 0.28;

    vec3 dayBase = vec3(0.914, 0.871, 0.776);
    vec3 dayUmber = vec3(0.753, 0.682, 0.561);
    vec3 dayVellum = mix(dayUmber, dayBase * 1.02, clamp(vignette * 0.8 + coneLight * 0.3, 0.0, 1.0));
    dayVellum = dayVellum * (0.96 + 0.06 * fiber) * rollerShade - fineGrain;

    vec3 nightAbyss = vec3(0.024, 0.020, 0.036);
    vec3 nightCore = vec3(0.058, 0.048, 0.078);
    vec3 nightObsidian = mix(nightAbyss, nightCore, clamp(vignette * 0.72 + coneLight * 0.42, 0.0, 1.0));
    nightObsidian = nightObsidian * (0.88 + 0.22 * fiber) * rollerShade + fineGrain * 0.28;
    nightObsidian += vec3(0.075, 0.016, 0.028) * (1.0 - smoothstep(0.0, 0.82, rad));

    vec3 col = mix(dayVellum, nightObsidian, night);
    float crest = abs(waveRing);
    vec3 meniscus = mix(vec3(0.62, 0.09, 0.16), vec3(0.95, 0.87, 0.73), night);
    col = mix(col, meniscus, clamp(crest * 0.62, 0.0, 0.52));

    gl_FragColor = vec4(col, 1.0);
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

const PLANE_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying float vViewZ;

  uniform sampler2D uMap;
  uniform int uMode;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uCrimsonHint;
  uniform float uLightAngle;
  uniform vec2 uPointer;

  ${SHARED_RIPPLE_GLSL}

  void main() {
    vec2 screenUv = gl_FragCoord.xy / uResolution;
    float waveRing = 0.0;
    float night = evalNightField(screenUv, waveRing);
    vec2 uv = clamp(vUv + vec2(waveRing * 0.014, waveRing * 0.010), 0.002, 0.998);

    vec3 dayPaper = vec3(0.914, 0.871, 0.776);
    vec3 dayInk = vec3(0.065, 0.048, 0.032);
    vec3 nightPaper = vec3(0.038, 0.031, 0.052);
    vec3 nightIvory = vec3(0.955, 0.914, 0.828);
    vec3 crimsonCol = vec3(0.66, 0.09, 0.16);

    if (uMode == 3) {
      vec2 c = (uv - 0.5) * 2.0;
      vec2 dir = vec2(cos(uLightAngle), sin(uLightAngle));
      vec2 perp = vec2(-dir.y, dir.x);
      float across = dot(c, perp) - uPointer.x * 0.08;
      float along = dot(c, dir);
      float coneWidth = mix(0.28, 0.96, clamp(0.5 - along * 0.5, 0.0, 1.0));
      float coneMask = 1.0 - smoothstep(coneWidth * 0.30, coneWidth, abs(across));
      float endFade = 1.0 - smoothstep(0.52, 0.98, abs(along));
      float rays = fbm(vec2(across * 4.2 + uSeed, along * 0.45));
      float fineRays = 0.5 + 0.5 * sin(across * 18.0 + rays * 4.5);
      float intensity = pow(smoothstep(0.24, 0.90, rays * 0.78 + fineRays * 0.22), 1.45) * coneMask * endFade;
      float alpha = intensity * uOpacity;
      if (alpha <= 0.003) discard;
      vec3 dayBeam = vec3(1.0, 0.968, 0.88);
      vec3 nightBeam = mix(vec3(0.86, 0.66, 0.42), vec3(0.99, 0.95, 0.86), intensity);
      gl_FragColor = vec4(mix(dayBeam, nightBeam, night), alpha);
      return;
    }

    if (uMode == 4) {
      vec2 c = (uv - 0.5) * 2.0;
      float r = length(c);
      if (r > 0.98) discard;
      float ang = atan(c.y, c.x);
      float px = 2.4 / max(uResolution.y, 600.0) * max(vViewZ * 0.22, 1.0);
      float rings = smoothstep(px, 0.0, abs(r - 0.92))
                  + smoothstep(px, 0.0, abs(r - 0.86))
                  + smoothstep(px, 0.0, abs(r - 0.62))
                  + smoothstep(px, 0.0, abs(r - 0.34));
      float rose = smoothstep(px * 1.3, 0.0, abs(r - (0.62 + 0.22 * abs(cos(ang * 4.0))))) * step(0.34, r) * step(r, 0.88);
      float tri1 = smoothstep(px * 1.3, 0.0, abs(r * cos(mod(ang + 1.0472, 2.0944) - 1.0472) - 0.43)) * step(r, 0.86);
      float tri2 = smoothstep(px * 1.3, 0.0, abs(r * cos(mod(ang, 2.0944) - 1.0472) - 0.43)) * step(r, 0.86);
      float ticks = smoothstep(0.06, 0.0, abs(fract(ang * 36.0 / 6.2831853) - 0.5)) * step(0.86, r) * step(r, 0.92);
      float crossAxis = (smoothstep(px, 0.0, abs(c.x)) + smoothstep(px, 0.0, abs(c.y))) * step(0.34, r) * step(r, 0.95) * 0.55;
      float lineMask = clamp(rings + rose * 0.75 + (tri1 + tri2) * 0.65 + ticks * 0.7 + crossAxis, 0.0, 1.0);
      float alpha = lineMask * uOpacity;
      if (alpha <= 0.003) discard;
      vec3 dayStroke = mix(dayInk, crimsonCol, 0.42);
      vec3 nightStroke = mix(vec3(0.90, 0.74, 0.52), crimsonCol, 0.30);
      gl_FragColor = vec4(mix(dayStroke, nightStroke, night), alpha);
      return;
    }

    vec2 p = (uv - 0.5) * 2.0;
    float edgeNoise = (fbm(uv * 4.4 + uSeed) - 0.5) * 0.38;
    float radialDist = length(p * vec2(0.93, 0.90)) + edgeNoise;
    float organicMask = 1.0 - smoothstep(0.42, 0.96, radialDist);
    if (organicMask <= 0.003) discard;

    vec4 tex = texture2D(uMap, uv);
    float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    vec2 lightDir = vec2(cos(uLightAngle), sin(uLightAngle));
    float lightSweep = smoothstep(-0.7, 0.85, dot(uv - 0.5, lightDir) + uPointer.x * 0.12);

    float inkDensity = 1.0 - smoothstep(0.07, 0.88, lum);
    vec3 warmGoldVellum = vec3(0.98, 0.94, 0.84);
    vec3 dayEngraving = mix(mix(dayPaper * 0.96, warmGoldVellum, lightSweep * 0.5), dayInk, pow(inkDensity, 0.94));
    dayEngraving = mix(dayEngraving, crimsonCol, uCrimsonHint * inkDensity * 0.22);
    float dayAlpha = organicMask * mix(0.14, 0.92, inkDensity);

    float glow = pow(clamp(lum, 0.0, 1.0), 0.86);
    vec3 goldIvory = vec3(0.99, 0.94, 0.83);
    vec3 nightEngraving = mix(nightPaper, mix(nightIvory, goldIvory, lightSweep * 0.65), glow);
    nightEngraving += crimsonCol * (sin(lum * 3.14159) * 0.16 * (0.4 + uCrimsonHint));
    float nightAlpha = organicMask * mix(0.28, 0.94, smoothstep(0.04, 0.82, lum + 0.22));

    vec3 col = mix(dayEngraving, nightEngraving, night);
    float alpha = mix(dayAlpha, nightAlpha, night) * uOpacity;
    col += vec3(0.35, 0.24, 0.16) * max(waveRing, 0.0) * 0.5;
    gl_FragColor = vec4(col, alpha);
  }
`;

function getFlankingSpecsForType(type) {
  switch (type) {
    case 'note':
      return [
        { url: './assets/wing-celestial.jpg', mode: 1, x: -4.75, y: 0.4, z: -10.4, w: 5.2, h: 5.2, opacity: 0.11, seed: 3.2, crimson: 0.25, angle: 1.2 },
        { url: './assets/durer-seven-candlesticks.jpg', mode: 1, x: 4.8, y: -0.2, z: -11.2, w: 5.0, h: 6.4, opacity: 0.10, seed: 5.1, crimson: 0.18, angle: 1.9 },
        { mode: 4, x: -4.5, y: 0.5, z: -9.8, w: 5.4, h: 5.4, opacity: 0.08, seed: 6.3, spin: 0.08 },
        { mode: 3, x: 3.2, y: 1.2, z: -9.2, w: 6.8, h: 6.0, opacity: 0.09, seed: 7.4, angle: 1.88 },
      ];
    case 'thought':
      return [
        { url: './assets/plate-revelation.jpg', mode: 1, x: 4.75, y: 0.2, z: -10.4, w: 5.4, h: 6.2, opacity: 0.12, seed: 8.1, crimson: 0.28, angle: 1.85 },
        { url: './assets/dore-creation-of-light.jpg', mode: 1, x: -4.75, y: 0.35, z: -11.4, w: 5.8, h: 5.2, opacity: 0.11, seed: 9.2, crimson: 0.16, angle: 1.45 },
        { mode: 4, x: 4.5, y: 0.9, z: -10.2, w: 5.4, h: 5.4, opacity: 0.07, seed: 10.4, spin: -0.06 },
        { mode: 3, x: -3.2, y: 1.2, z: -9.2, w: 6.8, h: 6.2, opacity: 0.10, seed: 11.2, angle: 1.25 },
      ];
    case 'talk':
      return [
        { url: './assets/dore-rosa-celeste.jpg', mode: 1, x: 0.0, y: 1.4, z: -11.2, w: 8.4, h: 6.2, opacity: 0.10, seed: 12.1, crimson: 0.24, angle: 1.57 },
        { url: './assets/hero-empyrean.jpg', mode: 1, x: 4.75, y: -0.4, z: -11.8, w: 6.0, h: 4.8, opacity: 0.09, seed: 13.4, crimson: 0.2, angle: 1.57 },
        { mode: 4, x: 0.0, y: 1.2, z: -10.2, w: 6.0, h: 6.0, opacity: 0.08, seed: 14.5, spin: 0.07 },
        { mode: 3, x: 0.0, y: 1.2, z: -9.2, w: 7.8, h: 6.4, opacity: 0.10, seed: 15.2, angle: 1.57 },
      ];
    default:
      return [
        { url: './assets/paradise-lost-02.jpg', mode: 1, x: 4.8, y: 0.25, z: -10.4, w: 5.2, h: 6.5, opacity: 0.11, seed: 1.4, crimson: 0.2, angle: 1.92 },
        { url: './assets/dore-jacobs-ladder.jpg', mode: 1, x: -4.8, y: 0.15, z: -11.4, w: 5.4, h: 6.5, opacity: 0.10, seed: 2.3, crimson: 0.18, angle: 1.2 },
        { mode: 4, x: -4.5, y: 1.0, z: -9.8, w: 5.2, h: 5.2, opacity: 0.07, seed: 3.7, spin: 0.06 },
        { mode: 3, x: 3.2, y: 1.2, z: -9.2, w: 7.0, h: 6.0, opacity: 0.09, seed: 4.5, angle: 1.92 },
      ];
  }
}

async function initReaderWebGL() {
  const canvas = document.getElementById('reader-webgl');
  if (!canvas) return;

  let THREE;
  try {
    THREE = await import('three');
  } catch (_e) {
    try {
      THREE = await import('./assets/vendor/three.module.min.js');
    } catch (err) {
      document.documentElement.classList.add('is-css-3d-fallback');
      state.mode = 'css-fallback';
      state.shaderErrors.push(String(err?.message || err));
      return;
    }
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    document.documentElement.classList.add('is-css-3d-fallback');
    state.mode = 'css-fallback';
    state.shaderErrors.push(String(err?.message || err));
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(window.innerHeight, 1), 0.4, 40);
  camera.position.set(0, 0, 0);

  const shared = {
    uResolution: { value: new THREE.Vector2(window.innerWidth * dpr, window.innerHeight * dpr) },
    uNightBase: { value: state.nightBase },
    uNightTarget: { value: state.nightTarget },
    uRippleProgress: { value: 1.0 },
    uRippleOrigin: { value: new THREE.Vector2(0.8, 0.94) },
    uPointer: { value: new THREE.Vector2(0.0, 0.0) },
    uScrollNorm: { value: state.scrollNorm },
  };

  const bgMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader: BG_VERTEX_SHADER,
      fragmentShader: BG_FRAGMENT_SHADER,
      uniforms: shared,
      depthWrite: false,
      depthTest: false,
    })
  );
  bgMesh.frustumCulled = false;
  bgMesh.renderOrder = -100;
  scene.add(bgMesh);

  const loader = new THREE.TextureLoader();
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dummyTex.needsUpdate = true;

  const specs = getFlankingSpecsForType(state.type);
  const planes = [];
  const geo = new THREE.PlaneGeometry(1, 1);

  specs.forEach((spec, idx) => {
    const tex = spec.url
      ? loader.load(
          spec.url,
          () => requestWake(),
          undefined,
          () => {
            state.shaderErrors.push(`Texture failed: ${spec.url}`);
          }
        )
      : dummyTex;
    if (spec.url) {
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
    }

    const mat = new THREE.ShaderMaterial({
      vertexShader: PLANE_VERTEX_SHADER,
      fragmentShader: PLANE_FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: tex },
        uMode: { value: spec.mode },
        uOpacity: { value: spec.opacity },
        uSeed: { value: spec.seed },
        uCrimsonHint: { value: spec.crimson || 0.0 },
        uLightAngle: { value: spec.angle || 1.57 },
        uPointer: shared.uPointer,
        uResolution: shared.uResolution,
        uNightBase: shared.uNightBase,
        uNightTarget: shared.uNightTarget,
        uRippleProgress: shared.uRippleProgress,
        uRippleOrigin: shared.uRippleOrigin,
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.scale.set(spec.w, spec.h, 1);
    mesh.renderOrder = idx;
    scene.add(mesh);
    planes.push({ mesh, mat, baseOpacity: spec.opacity, spin: spec.spin || 0 });
  });

  state.webglReady = true;
  state.mode = 'webgl-three';

  function handleResize() {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const aspect = w / h;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(w, h, false);
    camera.fov = 42 + (aspect < 1 ? Math.min(14, (1 - aspect) * 22) : 0);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    shared.uResolution.value.set(w * nextDpr, h * nextDpr);

    const mobileScale = w <= 760 ? 0.38 : 1.0;
    planes.forEach((p) => {
      p.mat.uniforms.uOpacity.value = p.baseOpacity * mobileScale;
    });
    requestWake();
  }

  window.addEventListener('resize', handleResize, { passive: true });
  handleResize();

  let rafId = 0;
  function renderFrame(now) {
    rafId = 0;

    state.mouseX += (state.targetMouseX - state.mouseX) * 0.09;
    state.mouseY += (state.targetMouseY - state.mouseY) * 0.09;
    shared.uPointer.value.set(state.mouseX, state.mouseY);
    shared.uScrollNorm.value = state.scrollNorm;

    if (state.rippleActive) {
      const p = Math.min(1, Math.max(0, (now - state.rippleStartTime) / state.rippleDurationMs));
      state.rippleProgress = p;
      shared.uRippleProgress.value = p;
      if (p >= 1) {
        state.rippleActive = false;
        state.nightBase = state.nightTarget;
        shared.uNightBase.value = state.nightBase;
      }
    }

    camera.position.set(state.mouseX * 0.14, state.mouseY * 0.09, 0);
    camera.lookAt(0, 0, -10);

    planes.forEach((p) => {
      if (p.spin !== 0) {
        p.mesh.rotation.z = state.scrollNorm * Math.PI * 0.4 * Math.sign(p.spin) + (state.rippleActive ? now * 0.0003 * Math.sign(p.spin) : 0);
      }
    });

    renderer.render(scene, camera);

    const stillMoving =
      Math.abs(state.targetMouseX - state.mouseX) > 0.002 ||
      Math.abs(state.targetMouseY - state.mouseY) > 0.002 ||
      state.rippleActive;

    if (stillMoving) {
      state.isAnimating = true;
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      state.mouseX = state.targetMouseX;
      state.mouseY = state.targetMouseY;
      renderer.render(scene, camera);
      state.isAnimating = false;
    }
  }

  requestWake = function wake() {
    if (!rafId) {
      state.isAnimating = true;
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  window.__TRIGGER_READER_RIPPLE__ = (ox, oy, toNocturne) => {
    shared.uRippleOrigin.value.set(ox, 1.0 - oy);
    shared.uNightBase.value = state.nightTarget;
    state.nightBase = state.nightTarget;
    state.nightTarget = toNocturne ? 1 : 0;
    shared.uNightTarget.value = state.nightTarget;
    state.rippleProgress = 0;
    shared.uRippleProgress.value = 0;
    state.rippleStartTime = performance.now();
    state.rippleActive = true;
    requestWake();
  };

  requestWake();
}

/* --------------------------------------------------------------------------
   COIN-FLIP EDITION TOGGLE & GLOBAL EVENTS
   -------------------------------------------------------------------------- */
function initReaderMobileBackdrop() {
  document.documentElement.classList.add('is-mobile-reader');
  state.mode = 'mobile-webp';
  const host = document.getElementById('reader-mobile-plates');
  if (!host) return;
  const plateMap = {
    blog: './assets/mobile/paradise-lost-02.webp',
    note: './assets/mobile/wing-celestial.webp',
    thought: './assets/mobile/plate-revelation.webp',
    talk: './assets/mobile/dore-rosa-celeste.webp',
  };
  const src = plateMap[state.type] || './assets/mobile/dore-creation-of-light.webp';
  host.innerHTML = `<img class="reader-mobile-plate" src="${src}" alt="" loading="eager" decoding="async" />`;
}

function handleCoinToggle(btn) {
  const next = state.edition === 'day' ? 'nocturne' : 'day';
  state.edition = next;
  const saved = writeStorage(STORAGE.EDITION, next);

  let ox = 0.78;
  let oy = 0.05;
  if (btn) {
    const r = btn.getBoundingClientRect();
    ox = (r.left + r.width * 0.5) / Math.max(window.innerWidth, 1);
    oy = (r.top + r.height * 0.5) / Math.max(window.innerHeight, 1);
    document.documentElement.style.setProperty('--ripple-x', `${Math.round(r.left + r.width * 0.5)}px`);
    document.documentElement.style.setProperty('--ripple-y', `${Math.round(r.top + r.height * 0.5)}px`);
    btn.classList.remove('is-flipping');
    void btn.offsetWidth;
    btn.classList.add('is-flipping');
    window.setTimeout(() => btn.classList.remove('is-flipping'), 720);
  }

  if (MOBILE_MODE) {
    const apply = () => applyChrome();
    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(apply);
    } else {
      apply();
    }
    if (saved) {
      showToast(next === 'nocturne' ? t('toastEditionNight') : t('toastEditionDay'));
    }
    return;
  }

  window.setTimeout(() => {
    applyChrome();
    if (typeof window.__TRIGGER_READER_RIPPLE__ === 'function') {
      window.__TRIGGER_READER_RIPPLE__(ox, oy, next === 'nocturne');
    }
    if (saved) {
      showToast(next === 'nocturne' ? t('toastEditionNight') : t('toastEditionDay'));
    }
  }, 180);
}

function bindEvents() {
  window.addEventListener('scroll', updateReadingProgress, { passive: true });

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

  const sealBtn = document.getElementById('lang-seal');
  if (sealBtn) {
    sealBtn.addEventListener('click', () => {
      state.lang = state.lang === 'zh' ? 'en' : 'zh';
      writeStorage(STORAGE.LANG, state.lang);
      sealBtn.classList.remove('is-biting');
      void sealBtn.offsetWidth;
      sealBtn.classList.add('is-biting');
      window.setTimeout(() => sealBtn.classList.remove('is-biting'), 380);
      render();
      showToast(state.lang === 'zh' ? t('toastLangZh') : t('toastLangEn'));
    });
  }

  const coinBtn = document.getElementById('reader-avatar-toggle');
  if (coinBtn) {
    coinBtn.addEventListener('click', () => handleCoinToggle(coinBtn));
  }

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const lbOpen = target.closest('[data-lightbox-open]');
    if (lbOpen) {
      openLightbox(Number(lbOpen.getAttribute('data-lightbox-open')) || 0);
      return;
    }
    if (target.closest('[data-lightbox-close]')) {
      closeLightbox();
      return;
    }
    if (target.closest('#lightbox-prev')) {
      openLightbox(state.lightboxIdx - 1);
      return;
    }
    if (target.closest('#lightbox-next')) {
      openLightbox(state.lightboxIdx + 1);
      return;
    }

    const btn = target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');

    switch (action) {
      case 'toggle-toc':
        state.tocOpen = !state.tocOpen;
        render();
        break;
      case 'toggle-answer':
        state.answerOpen = !state.answerOpen;
        render();
        break;
      case 'step-slide': {
        state.slideIdx += Number(btn.getAttribute('data-delta')) || 0;
        render();
        const stage = document.getElementById('slide-stage');
        if (stage) stage.focus({ preventScroll: true });
        break;
      }
      case 'goto-slide': {
        state.slideIdx = Number(btn.getAttribute('data-idx')) || 0;
        render();
        const stage = document.getElementById('slide-stage');
        if (stage) stage.focus({ preventScroll: true });
        break;
      }
      case 'toggle-speaker-note':
        state.speakerNoteOpen = !state.speakerNoteOpen;
        render();
        break;
      default:
        break;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (state.lightboxIdx >= 0) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        openLightbox(state.lightboxIdx + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        openLightbox(state.lightboxIdx - 1);
      }
      return;
    }
    const stage = document.getElementById('slide-stage');
    if (!stage || !stage.contains(document.activeElement)) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      state.slideIdx += 1;
      render();
      const nextStage = document.getElementById('slide-stage');
      if (nextStage) nextStage.focus({ preventScroll: true });
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      state.slideIdx -= 1;
      render();
      const nextStage = document.getElementById('slide-stage');
      if (nextStage) nextStage.focus({ preventScroll: true });
    }
  });

  /* Touch swipe support for 16:9 Talk slide decks & Fullscreen Lightbox */
  let touchStartX = 0;
  let touchStartY = 0;
  let touchMode = '';

  document.addEventListener(
    'touchstart',
    (e) => {
      const target = e.target;
      if (!(target instanceof Element) || e.touches.length !== 1) return;
      if (state.lightboxIdx >= 0 && target.closest('#codex-lightbox')) {
        touchMode = 'lightbox';
      } else if (target.closest('#slide-stage')) {
        touchMode = 'slide';
      } else {
        touchMode = '';
        return;
      }
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  document.addEventListener(
    'touchend',
    (e) => {
      if (!touchMode || !e.changedTouches.length) return;
      const mode = touchMode;
      touchMode = '';
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (mode === 'lightbox') {
        if (dy > 64 && Math.abs(dy) > Math.abs(dx) * 1.2) {
          closeLightbox();
        } else if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.35 && state.lightboxImages.length > 1) {
          openLightbox(state.lightboxIdx + (dx < 0 ? 1 : -1));
        }
      } else if (mode === 'slide' && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        state.slideIdx += dx < 0 ? 1 : -1;
        render();
      }
    },
    { passive: true }
  );
}

render();
bindEvents();
if (MOBILE_MODE) {
  initReaderMobileBackdrop();
} else {
  initReaderWebGL();
}
