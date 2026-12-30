/* ==========================================================================
   ASTON — Dedicated Mobile Portrait Scroll Controller (mobile.js)
   Zero WebGL/Three.js. Shared content.js ledger + View-Transition ink ripple.
   ========================================================================== */

(function () {
  const DATA = window.ASTON_CONTENT;
  if (!DATA) return;

  const STORAGE_LANG = 'aston_lang';
  const STORAGE_EDITION = 'aston_edition';

  const ICON_ARROW_UP_RIGHT = `<svg class="inscription-item__arrow" viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path d="M5 13L13 5M7 5h6v6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
  const ICON_ARROW_RIGHT = `<svg class="inscription-item__arrow" viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path d="M3.5 9h11M10 4.5L14.5 9 10 13.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
  const ICON_MAIL = `<svg viewBox="0 0 18 18" width="13" height="13" aria-hidden="true"><rect x="2" y="3.8" width="14" height="10.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2.4 4.4L9 9.6l6.6-5.2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
  const ICON_GITHUB = `<svg viewBox="0 0 18 18" width="13" height="13" aria-hidden="true"><circle cx="9" cy="9" r="6.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.5 12.2c0-1.4.9-2.2 2.5-2.2s2.5.8 2.5 2.2M7 6.8h.01M11 6.8h.01" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const ICON_CROSSLET = `<svg class="realm-liturgy__cross" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1v10M1 6h10M4.5 1.8h3M4.5 10.2h3M1.8 4.5v3M10.2 4.5v3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/></svg>`;

  function readStorage(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  const state = {
    lang: readStorage(STORAGE_LANG, 'zh') === 'en' ? 'en' : 'zh',
    edition: readStorage(STORAGE_EDITION, 'day') === 'nocturne' ? 'nocturne' : 'day',
    blogFilter: 'all',
    notesFilter: 'all',
    thoughtsFilter: 'all',
  };

  const dom = {
    html: document.documentElement,
    hudCompass: document.getElementById('m-hud-compass'),
    hudCoin: document.getElementById('m-hud-coin'),
    hudHomeBtn: document.getElementById('m-hud-home-btn'),
    heroCoin: document.getElementById('m-hero-coin'),
    langSeal: document.getElementById('lang-seal'),
    plaque: document.getElementById('hero-copper-plaque'),
    scrollCueLabel: document.getElementById('m-scroll-cue-label'),
    rewindLabel: document.getElementById('m-rewind-label'),
    projectsList: document.getElementById('projects-list'),
    blogFilters: document.getElementById('blog-filters'),
    blogList: document.getElementById('blog-list'),
    notesFilters: document.getElementById('notes-filters'),
    notesList: document.getElementById('notes-list'),
    thoughtsFilters: document.getElementById('thoughts-filters'),
    thoughtsBadge: document.getElementById('thoughts-badge'),
    thoughtsList: document.getElementById('thoughts-list'),
    talksList: document.getElementById('talks-list'),
    dockBead: document.getElementById('m-dock-bead'),
    dockStops: Array.from(document.querySelectorAll('[data-chapter-stop]')),
    chapters: Array.from(document.querySelectorAll('[data-chapter]')),
    parallaxPlates: Array.from(document.querySelectorAll('.m-chapter__plate')),
    toast: document.getElementById('toast'),
  };

  let toastTimer = null;
  function showToast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2400);
  }

  function renderLiturgyLine(id, key, L) {
    const el = document.getElementById(id);
    if (!el || !DATA.liturgy || !DATA.liturgy[key]) return;
    const entry = DATA.liturgy[key];
    el.innerHTML = `${ICON_CROSSLET}<span class="realm-liturgy__latin" lang="la">${escapeHtml(entry.latin)}</span><span class="realm-liturgy__sep" aria-hidden="true">·</span><span class="realm-liturgy__gloss">${escapeHtml(entry[L] || entry.zh)}</span>`;
  }

  function renderPlaque(prof) {
    if (!dom.plaque) return;
    const role = (prof.role || '').trim();
    const city = (prof.city || '').trim();
    const bio = (prof.bio || '').trim();
    const email = (DATA.profile.email || '').trim();
    const githubUrl = (DATA.profile.githubUrl || '').trim();
    const githubLabel = (DATA.profile.githubHandle || '').trim() || githubUrl.replace(/^https?:\/\//, '');
    const hasContent = Boolean(role || city || bio || email || githubUrl);

    if (!hasContent) {
      dom.plaque.hidden = true;
      dom.plaque.innerHTML = '';
      return;
    }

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

  function renderBlog(L, ui) {
    const cats = [
      { id: 'all', label: ui.blogFilterAll },
      { id: 'engineering', label: ui.blogFilterEngineering },
      { id: 'craft', label: ui.blogFilterCraft },
      { id: 'aesthetics', label: ui.blogFilterAesthetics },
    ];
    if (dom.blogFilters) {
      dom.blogFilters.innerHTML = cats
        .map(
          (c) => `<button type="button" role="tab" class="ink-filter ${state.blogFilter === c.id ? 'is-active' : ''}" aria-selected="${state.blogFilter === c.id}" data-blog-filter="${c.id}">${escapeHtml(c.label)}</button>`
        )
        .join('');
    }
    const items = DATA.blog.filter((b) => state.blogFilter === 'all' || b.tag === state.blogFilter);
    if (!dom.blogList) return;
    if (!items.length) {
      dom.blogList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.blogEmpty)}</p>`;
      return;
    }
    dom.blogList.innerHTML = items
      .map((post, idx) => {
        const copy = post[L];
        const tags = (post.tags?.[L] || []).slice(0, 3).join(' · ');
        return `
          <a class="inscription-item" href="./post.html?type=blog&amp;id=${encodeURIComponent(post.id)}">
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

  function renderNotes(L, ui) {
    const kinds = ['all', 'snippet', 'research', 'draft', 'interview'];
    if (dom.notesFilters) {
      dom.notesFilters.innerHTML = kinds
        .map((k) => {
          const label = DATA.noteKinds[k]?.[L] || k;
          const active = state.notesFilter === k;
          return `<button type="button" role="tab" class="ink-filter ${active ? 'is-active' : ''}" aria-selected="${active}" data-notes-filter="${k}">${escapeHtml(label)}</button>`;
        })
        .join('');
    }
    const items = DATA.notes.filter((n) => state.notesFilter === 'all' || n.type === state.notesFilter);
    if (!dom.notesList) return;
    if (!items.length) {
      dom.notesList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.notesEmpty)}</p>`;
      return;
    }
    dom.notesList.innerHTML = items
      .map((note, idx) => {
        const copy = note[L] || note.zh || note.en || { title: note.title || '' };
        const kindLabel = DATA.noteKinds[note.type]?.[L] || note.type;
        const tags = (note.tags || []).slice(0, 3).join(' · ');
        return `
          <a class="inscription-item" href="./post.html?type=note&amp;id=${encodeURIComponent(note.id)}">
            <span class="inscription-item__num">${pad2(idx + 1)}</span>
            <span class="inscription-item__main">
              <span class="inscription-item__title">${escapeHtml(copy.title)}</span>
              <span class="inscription-item__tags">${escapeHtml(tags)}</span>
            </span>
            <span class="inscription-item__rubric">${escapeHtml(kindLabel)}</span>
            ${ICON_ARROW_RIGHT}
          </a>
        `;
      })
      .join('');
  }

  function renderThoughts(L, ui) {
    if (dom.thoughtsBadge) {
      dom.thoughtsBadge.textContent = ui.thoughtsOnlyBadge;
    }
    const cats = ['all', 'industry', 'retro', 'workplace'];
    if (dom.thoughtsFilters) {
      dom.thoughtsFilters.innerHTML = cats
        .map((c) => {
          const label = DATA.thoughtCats[c]?.[L] || c;
          const active = state.thoughtsFilter === c;
          return `<button type="button" role="tab" class="ink-filter ${active ? 'is-active' : ''}" aria-selected="${active}" data-thoughts-filter="${c}">${escapeHtml(label)}</button>`;
        })
        .join('');
    }
    const items = DATA.thoughts.filter((t) => state.thoughtsFilter === 'all' || t.category === state.thoughtsFilter);
    if (!dom.thoughtsList) return;
    if (!items.length) {
      dom.thoughtsList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.thoughtsEmpty)}</p>`;
      return;
    }
    dom.thoughtsList.innerHTML = items
      .map((item, idx) => {
        const catLabel = DATA.thoughtCats[item.category]?.[L] || item.category;
        const tags = (item.tags?.[L] || item.tags?.zh || []).slice(0, 2).join(' · ');
        return `
          <a class="inscription-item" href="./post.html?type=thought&amp;id=${encodeURIComponent(item.id)}">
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

  function renderAll() {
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

    if (dom.scrollCueLabel) dom.scrollCueLabel.textContent = L === 'en' ? 'Unroll Scroll' : '展卷下行';
    if (dom.rewindLabel) dom.rewindLabel.textContent = L === 'en' ? 'Return to Top' : '回到卷首';

    renderLiturgyLine('liturgy-prologus', 'prologus', L);
    renderLiturgyLine('liturgy-opera', 'opera', L);
    renderLiturgyLine('liturgy-blog', 'blog', L);
    renderLiturgyLine('liturgy-notes', 'notes', L);
    renderLiturgyLine('liturgy-thoughts', 'thoughts', L);
    renderLiturgyLine('liturgy-talks', 'talks', L);

    renderPlaque(prof);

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
              <a class="inscription-item" href="${escapeHtml(proj.githubUrl)}" target="_blank" rel="noopener noreferrer">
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

    renderBlog(L, ui);
    renderNotes(L, ui);
    renderThoughts(L, ui);

    if (dom.talksList) {
      if (!DATA.talks.length) {
        dom.talksList.innerHTML = `<p class="empty-whisper">${escapeHtml(ui.talksEmpty)}</p>`;
      } else {
        dom.talksList.innerHTML = DATA.talks
          .map((talk, idx) => {
            const copy = talk[L];
            const tags = (talk.tags?.[L] || []).slice(0, 3).join(' · ');
            return `
              <a class="inscription-item" href="./post.html?type=talk&amp;id=${encodeURIComponent(talk.id)}">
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
  }

  /* Native scroll tracking with rAF throttle (0 FPS idle!) */
  let scrollRaf = 0;
  function updateScrollChoreography() {
    scrollRaf = 0;
    const vh = window.innerHeight || 1;
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const pct = Math.min(100, Math.max(0, (scrollY / maxScroll) * 100));

    if (dom.dockBead) {
      dom.dockBead.style.setProperty('--depth-pct', `${pct.toFixed(2)}%`);
    }
    if (dom.hudCompass) {
      dom.hudCompass.setAttribute('data-visible', String(scrollY > vh * 0.42));
    }

    /* Active chapter determination by probe line at 38% viewport height */
    const probeY = vh * 0.38;
    let activeIdx = 0;
    for (let i = 0; i < dom.chapters.length; i++) {
      const r = dom.chapters[i].getBoundingClientRect();
      if (r.top <= probeY) activeIdx = i;
    }
    dom.dockStops.forEach((el, idx) => el.classList.toggle('is-active', idx === activeIdx));

    /* Gentle GPU-only parallax on visible engraving banners */
    for (let i = 0; i < dom.parallaxPlates.length; i++) {
      const plate = dom.parallaxPlates[i];
      const r = plate.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) continue;
      const offset = ((r.top + r.height * 0.5) / vh - 0.5) * -18;
      plate.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    }
  }

  function scheduleScrollUpdate() {
    if (!scrollRaf) {
      scrollRaf = window.requestAnimationFrame(updateScrollChoreography);
    }
  }

  function handleCoinToggle(btn) {
    const next = state.edition === 'day' ? 'nocturne' : 'day';
    state.edition = next;
    const saved = writeStorage(STORAGE_EDITION, next);

    if (btn) {
      const r = btn.getBoundingClientRect();
      dom.html.style.setProperty('--ripple-x', `${Math.round(r.left + r.width * 0.5)}px`);
      dom.html.style.setProperty('--ripple-y', `${Math.round(r.top + r.height * 0.5)}px`);
      btn.classList.remove('is-flipping');
      void btn.offsetWidth;
      btn.classList.add('is-flipping');
      setTimeout(() => btn.classList.remove('is-flipping'), 620);
    }

    const applyEdition = () => {
      dom.html.setAttribute('data-edition', next);
      const ui = DATA.ui[state.lang];
      const coinAria = next === 'nocturne' ? ui.avatarAriaNight : ui.avatarAriaDay;
      [dom.heroCoin, dom.hudCoin].forEach((b) => {
        if (!b) return;
        b.setAttribute('aria-pressed', String(next === 'nocturne'));
        b.setAttribute('aria-label', coinAria);
      });
    };

    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(applyEdition);
    } else {
      applyEdition();
    }

    const ui = DATA.ui[state.lang];
    showToast(!saved ? ui.toastStorageWarn : next === 'nocturne' ? ui.toastEditionNight : ui.toastEditionDay);
  }

  function bindEvents() {
    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', scheduleScrollUpdate, { passive: true });

    if (dom.heroCoin) dom.heroCoin.addEventListener('click', () => handleCoinToggle(dom.heroCoin));
    if (dom.hudCoin) dom.hudCoin.addEventListener('click', () => handleCoinToggle(dom.hudCoin));
    if (dom.hudHomeBtn) {
      dom.hudHomeBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }
    if (dom.langSeal) {
      dom.langSeal.addEventListener('click', () => {
        state.lang = state.lang === 'zh' ? 'en' : 'zh';
        const saved = writeStorage(STORAGE_LANG, state.lang);
        dom.langSeal.classList.remove('is-biting');
        void dom.langSeal.offsetWidth;
        dom.langSeal.classList.add('is-biting');
        setTimeout(() => dom.langSeal.classList.remove('is-biting'), 380);
        renderAll();
        const ui = DATA.ui[state.lang];
        showToast(!saved ? ui.toastStorageWarn : state.lang === 'en' ? ui.toastLangEn : ui.toastLangZh);
      });
    }

    document.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      const blogBtn = target.closest('[data-blog-filter]');
      if (blogBtn) {
        state.blogFilter = blogBtn.getAttribute('data-blog-filter');
        renderBlog(state.lang, DATA.ui[state.lang]);
        return;
      }

      const notesBtn = target.closest('[data-notes-filter]');
      if (notesBtn) {
        state.notesFilter = notesBtn.getAttribute('data-notes-filter');
        renderNotes(state.lang, DATA.ui[state.lang]);
        return;
      }

      const thoughtsBtn = target.closest('[data-thoughts-filter]');
      if (thoughtsBtn) {
        state.thoughtsFilter = thoughtsBtn.getAttribute('data-thoughts-filter');
        renderThoughts(state.lang, DATA.ui[state.lang]);
        return;
      }

      const jumpEl = target.closest('[data-jump]');
      if (jumpEl) {
        const destId = jumpEl.getAttribute('data-jump');
        const dest = document.getElementById(destId);
        if (dest) {
          e.preventDefault();
          history.replaceState(null, '', destId === 'top' ? '#top' : `#${destId}`);
          dest.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  }

  function initChapterReveals() {
    const chapterEls = Array.from(document.querySelectorAll('.m-chapter'));
    if (!chapterEls.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      chapterEls.forEach((el) => el.setAttribute('data-reveal', 'visible'));
      return;
    }
    const vh = window.innerHeight || 844;
    chapterEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      el.setAttribute('data-reveal', r.top < vh * 0.92 ? 'visible' : 'pending');
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'visible');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.04 }
    );
    chapterEls.forEach((el) => {
      if (el.getAttribute('data-reveal') === 'pending') io.observe(el);
    });
  }

  dom.html.setAttribute('data-edition', state.edition);
  renderAll();
  bindEvents();
  initChapterReveals();
  scheduleScrollUpdate();
})();
