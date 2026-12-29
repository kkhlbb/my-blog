/* ==========================================================================
   ASTON — Bilingual Content Ledger (ZH ⇄ EN)
   Production template: fill in your own profile, GitHub works, and writings.
   Thoughts essays remain strictly Chinese-only (lang="zh-CN").
   ========================================================================== */

window.ASTON_CONTENT = {
  /* ------------------------------------------------------------------------
     THEOLOGICAL & LITURGICAL INSCRIPTIONS (displayed below realm headings)
     ------------------------------------------------------------------------ */
  liturgy: {
    prologus: {
      latin: 'FIAT LUX · ET FACTA EST LUX · GENESIS I : III',
      zh: '神说要有光，就有了光',
      en: 'Let there be light: and there was light',
    },
    opera: {
      latin: 'BELLUM IN CAELO · DE PROFUNDIS AD ASTRA',
      zh: '天界之战与造物工坊 · 密尔顿《失乐园》卷一 / 丢勒《启示录》',
      en: 'Celestial Forge · Milton Paradise Lost I & Dürer Apocalypse XII',
    },
    blog: {
      latin: 'SERMO ARCHANGELI IN EDEN · SCALA IACOB',
      zh: '伊甸天使论道与雅各天梯 · 创世记廿八章',
      en: 'Raphael’s Discourse & Jacob’s Ladder · Genesis XXVIII',
    },
    notes: {
      latin: 'SEPTEM CANDELABRA AUREA · ARS MAGNA LUCIS ET UMBRAE',
      zh: '七金灯台与光影大艺 · 启示录一章',
      en: 'Seven Golden Candlesticks & Sacred Optics · Revelation I',
    },
    thoughts: {
      latin: 'VIDEMUS NUNC PER SPECULUM IN AENIGMATE · I COR. XIII',
      zh: '如今对着镜子观看，模糊不清 · 暗室省思',
      en: 'For now we see through a glass, darkly · Soliloquies',
    },
    talks: {
      latin: 'ROSA CAELESTIS · LUMEN DE LUMINE · PARADISO XXXI',
      zh: '至高天白玫瑰圣咏团 · 但丁《神曲·天堂篇》卅一歌',
      en: 'The Celestial Rose & Eternal Light · Dante Paradiso XXXI',
    },
  },

  /* ------------------------------------------------------------------------
     PERSONAL COPPERPLATE PLAQUE
     Leave empty to hide the plaque on the frontispiece. Filling any field
     (role, city, bio, email, or githubUrl) reveals the riveted plaque.
     ------------------------------------------------------------------------ */
  profile: {
    email: '',        // e.g. 'me@yourdomain.com'
    githubUrl: '',    // e.g. 'https://github.com/your-handle'
    githubHandle: '', // e.g. 'github.com/your-handle' (defaults to githubUrl without scheme)
    zh: {
      name: 'ASTON',
      role: '',       // e.g. '系统工程师 / 独立开发者'
      city: '',       // e.g. '上海'
      bio: '',        // 一句话个人简介
    },
    en: {
      name: 'ASTON',
      role: '',       // e.g. 'Systems Engineer / Independent Builder'
      city: '',       // e.g. 'Shanghai'
      bio: '',        // One-sentence personal bio
    },
  },

  ui: {
    zh: {
      docTitle: 'ASTON — 个人作品与文章档案',
      docDesc:
        'Aston 的个人主页：木刻生命之树、多雷与丢勒版画立体穿云长卷，连接 GitHub 作品与独立长文、札记、随笔和演讲阅读页。',
      langSealAria: '切换为全英文页面',
      avatarAriaDay: '点击头像切换整站为暗夜月轮印版',
      avatarAriaNight: '点击头像切换整站为羊皮纸日轮印版',
      projectsSub: '我的作品 · GitHub',
      projectsEmpty: '暂无公开作品。',
      githubBadge: 'GITHUB',
      blogSub: '正式文章',
      blogFilterAll: '全部',
      blogFilterEngineering: '系统与 AI',
      blogFilterCraft: '界面工艺',
      blogFilterAesthetics: '美学思想',
      blogEmpty: '当前分类下暂无文章。',
      blogMarginHeading: '页边注疏',
      notesSub: '短笔记 · 研究卡片 · 面试题',
      notesAddBtn: '记一条新笔记',
      notesCancelBtn: '取消',
      notesSaveBtn: '保存至本地',
      notesDeleteBtn: '删除此本地笔记',
      notesLocalBadge: '本地',
      notesFormHeading: '新建本地笔记',
      notesFormType: '类型',
      notesFormTitle: '标题或问题 *',
      notesFormTitlePh: '例如：高并发流式接口如何做背压？',
      notesFormTags: '标签（逗号分隔）',
      notesFormTagsPh: 'System Design, Rust',
      notesFormBody: '正文或语境 *',
      notesFormBodyPh: '记录核心观察、研究结论或追问边界…',
      notesFormAnswer: '参考解答（选填，用于面试题展开）',
      notesFormAnswerPh: '填写后可在笔记页展开查看。',
      notesFormError: '请至少填写标题与正文后再保存。',
      notesExpandAnswer: '展开参考解答',
      notesCollapseAnswer: '收起参考解答',
      notesAnswerHeading: '参考解答与追问拆解',
      notesEmpty: '当前分类下暂无笔记。',
      thoughtsSub: '非技术随笔与复盘',
      thoughtsOnlyBadge: '仅中文 · 原稿',
      thoughtsFilterAll: '全部',
      thoughtsEmpty: '当前分类下暂无随笔。',
      talksSub: '公开分享与幻灯片',
      talksEmpty: '暂无公开分享。',
      talksRecapHeading: '活动记录与 Q&A',
      talksPrevSlide: '上一页',
      talksNextSlide: '下一页',
      talksSpeakerNote: '讲者手记',
      talksAudience: '现场听众',
      talksQa: '高频 Q&A',
      talksResult: '会后沉淀',
      backToOpera: '返回长卷 · Opera',
      backToBlog: '返回长卷 · Blog',
      backToNotes: '返回长卷 · Notes',
      backToThoughts: '返回长卷 · Thoughts',
      backToTalks: '返回长卷 · Talks',
      backHome: '返回长卷扉页',
      prevEntry: '上一篇',
      nextEntry: '下一篇',
      editionDayBtn: '日版纸面',
      editionNightBtn: '暗夜印版',
      notFoundTitle: '未找到对应篇目',
      notFoundDesc: '该链接对应的文章或笔记不存在，或已被移除。',
      footerTag: '个人作品与思想档案',
      footerColophon: '全站中英印版',
      toastLangZh: '已切换为全中文页面',
      toastLangEn: 'Switched site to English',
      toastEditionDay: '已切换至羊皮纸日版',
      toastEditionNight: '已切换至暗夜月轮印版',
      toastNoteSaved: '新笔记已保存至本地存储',
      toastNoteDeleted: '已删除该条本地笔记',
      toastStorageWarn: '浏览器本地存储受限，更改仅在当前会话生效',
    },
    en: {
      docTitle: 'ASTON — Works & Writings Archive',
      docDesc:
        'Aston’s personal archive: a Three.js chiaroscuro woodcut scroll connecting GitHub works with long-form essays, research notes, reflections, and slide decks.',
      langSealAria: 'Switch entire site to Chinese',
      avatarAriaDay: 'Click portrait to switch entire site to nocturnal moon edition',
      avatarAriaNight: 'Click portrait to switch entire site to parchment sun edition',
      projectsSub: 'Selected Works · GitHub',
      projectsEmpty: 'No public works listed yet.',
      githubBadge: 'GITHUB',
      blogSub: 'Long-Form Essays',
      blogFilterAll: 'All',
      blogFilterEngineering: 'Systems & AI',
      blogFilterCraft: 'UI Craft',
      blogFilterAesthetics: 'Aesthetics',
      blogEmpty: 'No essays in this category yet.',
      blogMarginHeading: 'Marginalia',
      notesSub: 'Snippets · Research · Interviews',
      notesAddBtn: 'New Note',
      notesCancelBtn: 'Cancel',
      notesSaveBtn: 'Save Locally',
      notesDeleteBtn: 'Delete Local Note',
      notesLocalBadge: 'Local',
      notesFormHeading: 'Compose Local Note',
      notesFormType: 'Category',
      notesFormTitle: 'Title or Question *',
      notesFormTitlePh: 'e.g. How to apply backpressure on streaming LLM APIs?',
      notesFormTags: 'Tags (comma-separated)',
      notesFormTagsPh: 'System Design, Rust',
      notesFormBody: 'Body or Context *',
      notesFormBodyPh: 'Record key findings, research notes, or follow-up scope...',
      notesFormAnswer: 'Reference Answer (optional, expandable for interviews)',
      notesFormAnswerPh: 'Adds an expandable reference breakdown on the note page.',
      notesFormError: 'Please enter both a title and body before saving.',
      notesExpandAnswer: 'Show Reference Answer',
      notesCollapseAnswer: 'Hide Reference Answer',
      notesAnswerHeading: 'Reference Breakdown',
      notesEmpty: 'No notes in this category yet.',
      thoughtsSub: 'Reflections & Retrospectives',
      thoughtsOnlyBadge: 'Essays written in Chinese only',
      thoughtsFilterAll: 'All',
      thoughtsEmpty: 'No reflections in this category yet.',
      talksSub: 'Public Talks & Slide Decks',
      talksEmpty: 'No public talks listed yet.',
      talksRecapHeading: 'Session Recap & Q&A',
      talksPrevSlide: 'Prev',
      talksNextSlide: 'Next',
      talksSpeakerNote: 'Speaker Note',
      talksAudience: 'Audience',
      talksQa: 'Top Q&A',
      talksResult: 'Outcome',
      backToOpera: 'Back to Scroll · Opera',
      backToBlog: 'Back to Scroll · Blog',
      backToNotes: 'Back to Scroll · Notes',
      backToThoughts: 'Back to Scroll · Thoughts',
      backToTalks: 'Back to Scroll · Talks',
      backHome: 'Back to Scroll Prologus',
      prevEntry: 'Previous',
      nextEntry: 'Next',
      editionDayBtn: 'Parchment Day',
      editionNightBtn: 'Nocturne Plate',
      notFoundTitle: 'Entry Not Found',
      notFoundDesc: 'The requested article or note does not exist or was removed.',
      footerTag: 'Works & Writings Archive',
      footerColophon: 'ZH ⇄ EN Edition',
      toastLangZh: 'Switched site to Chinese',
      toastLangEn: 'Switched site to English',
      toastEditionDay: 'Switched to Parchment Day Edition',
      toastEditionNight: 'Switched to Nocturne Moon Edition',
      toastNoteSaved: 'Note saved to local browser storage',
      toastNoteDeleted: 'Removed local note',
      toastStorageWarn: 'Local storage unavailable; changes apply to this session only',
    },
  },

  noteKinds: {
    all: { zh: '全部', en: 'All' },
    snippet: { zh: '短笔记', en: 'Snippet' },
    research: { zh: '研究卡片', en: 'Research' },
    draft: { zh: '未成稿', en: 'WIP Draft' },
    interview: { zh: '面试题沉淀', en: 'Interview' },
  },

  thoughtCats: {
    all: { zh: '全部', en: 'All' },
    workplace: { zh: '职场观察', en: 'Workplace' },
    industry: { zh: '行业趋势', en: 'Industry' },
    retro: { zh: '项目复盘', en: 'Retrospective' },
  },

  projects: [
    /* Schema example:
    {
      id: 'proj-my-tool',
      year: '2026',
      stack: 'Rust / TypeScript / SQLite',
      githubUrl: 'https://github.com/your-handle/my-tool',
      zh: { name: '项目名称', status: '开源活跃' },
      en: { name: 'Project Name', status: 'Active OSS' },
    },
    */
  ],

  blog: [
    /* Schema example:
    {
      id: 'blog-first-essay',
      tag: 'engineering', // 'engineering' | 'craft' | 'aesthetics'
      date: '2026-12-30',
      tags: { zh: ['标签一', '标签二'], en: ['Tag One', 'Tag Two'] },
      zh: {
        tagLabel: '系统与 AI',
        readTime: '6 分钟',
        title: '文章标题',
        blocks: [
          { type: 'p', text: '正文段落。' },
          { type: 'h3', text: '小节标题' },
          { type: 'quote', text: '“引用段落。”' },
        ],
      },
      en: {
        tagLabel: 'Systems & AI',
        readTime: '6 min read',
        title: 'Essay Title',
        blocks: [
          { type: 'p', text: 'Body paragraph.' },
          { type: 'h3', text: 'Section Heading' },
          { type: 'quote', text: '“Quoted passage.”' },
        ],
      },
    },
    */
  ],

  notes: [
    /* Schema example:
    {
      id: 'note-first',
      type: 'snippet', // 'snippet' | 'research' | 'draft' | 'interview'
      date: '2026-12-30',
      tags: ['System Design'],
      zh: {
        title: '笔记标题或问题',
        body: '核心记录或研究结论。',
        answer: '可选参考解答（用于面试题展开）。',
      },
      en: {
        title: 'Note Title or Question',
        body: 'Key findings or context.',
        answer: 'Optional expandable answer for interview prep.',
      },
    },
    */
  ],

  thoughts: [
    /* Schema example (Chinese-only essays):
    {
      id: 'thought-first',
      category: 'industry', // 'industry' | 'retro' | 'workplace'
      date: '2026-12-30',
      readTime: '4 分钟',
      tags: { zh: ['随笔'], en: ['Essay'] },
      title: '随笔标题',
      quote: '可选引文。',
      paragraphs: ['第一段正文。', '第二段正文。'],
    },
    */
  ],

  talks: [
    /* Schema example:
    {
      id: 'talk-first',
      date: '2026.12',
      slideArts: ['./assets/hero-empyrean.jpg'],
      tags: { zh: ['上海', '2026'], en: ['Shanghai', '2026'] },
      zh: {
        city: '上海',
        event: '活动名称',
        role: '主题演讲',
        title: '分享标题',
        recap: { audience: '听众规模', qa: '高频问题', result: '会后沉淀' },
        slides: [
          { title: '幻灯片标题', bullets: ['要点一', '要点二'], note: '讲者手记' },
        ],
      },
      en: {
        city: 'Shanghai',
        event: 'Event Name',
        role: 'Keynote',
        title: 'Talk Title',
        recap: { audience: 'Audience size', qa: 'Top Q&A', result: 'Outcome' },
        slides: [
          { title: 'Slide Title', bullets: ['Point 1', 'Point 2'], note: 'Speaker note' },
        ],
      },
    },
    */
  ],
};
