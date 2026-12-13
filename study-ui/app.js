(function (global) {
  "use strict";

  const STORAGE_KEY = "talktolearn.study.v2";
  const LEGACY_STORAGE_KEY = "talktolearn.hikarilan.v1";
  const THEME_KEY = "talktolearn.study.theme.v2";
  const LEGACY_THEME_KEY = "talktolearn.hikarilan.theme.v1";
  const VALID_MASTERY = new Set(["unseen", "review", "learning", "mastered"]);

  const DIFFICULTY_META = {
    high: { label: "高频核心", className: "badge-diff-high" },
    medium: { label: "进阶", className: "badge-diff-medium" },
    basic: { label: "基础", className: "badge-diff-basic" }
  };

  const OUTCOME_META = {
    pass: { label: "通过", className: "badge-outcome-pass" },
    reject: { label: "未通过", className: "badge-outcome-reject" },
    other: { label: "其他", className: "badge-outcome-other" }
  };

  const SOURCE_PILLS = [
    { id: "all", label: "全部" },
    { id: "xhs", label: "小红书 2026" },
    { id: "hikarilan", label: "HikariLan" }
  ];

  const SOURCE_META = {
    xhs: {
      label: "小红书 2026",
      badgeClass: "source-badge-xhs",
      chipClass: "source-chip-xhs",
      externalLabel: "查看小红书原帖"
    },
    hikarilan: {
      label: "HikariLan",
      badgeClass: "source-badge-hl",
      chipClass: "source-chip-hl",
      externalLabel: "查看博客原文"
    }
  };

  const TRACK_PILLS = [
    { id: "all", label: "全部" },
    { id: "agent", label: "Agent / AI" },
    { id: "backend", label: "后端/游戏" },
    { id: "qa", label: "测开/QA" },
    { id: "frontend", label: "前端/全栈" }
  ];

  const MASTERY_PILLS = [
    { id: "all", label: "全部" },
    { id: "unseen", label: "未学习" },
    { id: "review", label: "待复习" },
    { id: "learning", label: "学习中" },
    { id: "mastered", label: "已掌握" }
  ];

  const RATING_OPTIONS = [
    { id: "review", key: "1", label: "待复习" },
    { id: "learning", key: "2", label: "学习中" },
    { id: "mastered", key: "3", label: "已掌握" }
  ];

  const schema = global.STUDY_SCHEMA || { TOPICS: [], MASTERY_STATES: {}, TRACKS: {} };
  const topics = Array.isArray(schema.TOPICS) ? schema.TOPICS : [];
  const interviews = Array.isArray(global.STUDY_INTERVIEWS) ? global.STUDY_INTERVIEWS : [];
  const questions = Array.isArray(global.STUDY_QUESTIONS) ? global.STUDY_QUESTIONS : [];

  const topicById = new Map(topics.map((t) => [t.id, t]));
  const interviewById = new Map(interviews.map((iv) => [iv.id, iv]));
  const questionById = new Map(questions.map((q) => [q.id, q]));

  const questionsByPostId = new Map();
  for (const iv of interviews) {
    questionsByPostId.set(iv.id, []);
  }
  for (const q of questions) {
    const postIds = Array.isArray(q.postIds) ? q.postIds : [];
    for (const pid of postIds) {
      if (!questionsByPostId.has(pid)) questionsByPostId.set(pid, []);
      questionsByPostId.get(pid).push(q);
    }
  }

  const companyCountMap = new Map();
  for (const iv of interviews) {
    companyCountMap.set(iv.company, (companyCountMap.get(iv.company) || 0) + 1);
  }
  const companiesWithCounts = Array.from(companyCountMap.entries())
    .map(([company, count]) => ({ company, count }))
    .sort((a, b) => b.count - a.count || a.company.localeCompare(b.company, "zh-CN"));

  const questionSearchIndex = new Map();
  for (const q of questions) {
    const ans = q.answer || {};
    const kp = q.knowledgePoints || {};
    const linkedInterviews = (q.postIds || []).map((id) => interviewById.get(id)).filter(Boolean);
    const parts = [
      q.question,
      q.subtopic,
      topicById.get(q.topicId)?.name,
      ans.directAnswer,
      ...(ans.steps || []),
      ans.example,
      kp.summary,
      ...(kp.keyPoints || []),
      ...(kp.followUps || []),
      ...(kp.pitfalls || []),
      kp.codeOrDiagram,
      ...linkedInterviews.map((iv) => iv.displayId),
      ...linkedInterviews.map((iv) => iv.company),
      ...linkedInterviews.map((iv) => iv.companyDetail),
      ...linkedInterviews.map((iv) => iv.role),
      ...linkedInterviews.map((iv) => iv.category),
      ...linkedInterviews.map((iv) => iv.author),
      ...linkedInterviews.map((iv) => iv.takeaways)
    ];
    questionSearchIndex.set(q.id, parts.filter(Boolean).join("\n").toLowerCase());
  }

  const interviewSearchIndex = new Map();
  for (const iv of interviews) {
    const linkedQs = questionsByPostId.get(iv.id) || [];
    const parts = [
      iv.id,
      iv.displayId,
      iv.title,
      iv.company,
      iv.companyDetail,
      iv.role,
      iv.category,
      iv.author,
      iv.date,
      iv.result,
      iv.takeaways,
      ...(iv.rawQuestions || []),
      ...linkedQs.map((q) => q.question),
      ...linkedQs.map((q) => q.subtopic)
    ];
    interviewSearchIndex.set(iv.id, parts.filter(Boolean).join("\n").toLowerCase());
  }

  const MODE_TABS = [
    { id: "library", label: "题库与精讲" },
    { id: "flashcard", label: "闪卡口述" },
    { id: "interviews", label: `${interviews.length} 篇真实面经` }
  ];

  function parseStoredProgress(raw) {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const source = parsed && typeof parsed === "object" && parsed.progress ? parsed.progress : parsed;
    return sanitizeProgress(source);
  }

  function loadProgress() {
    try {
      const currentRaw = global.localStorage.getItem(STORAGE_KEY);
      if (currentRaw) {
        const parsed = parseStoredProgress(currentRaw);
        if (parsed) return parsed;
      }
      const legacyRaw = global.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const migrated = parseStoredProgress(legacyRaw);
        if (migrated) {
          global.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          return migrated;
        }
      }
      return {};
    } catch {
      return {};
    }
  }

  function sanitizeProgress(raw) {
    const clean = {};
    if (!raw || typeof raw !== "object") return clean;
    for (const [id, status] of Object.entries(raw)) {
      if (VALID_MASTERY.has(status) && status !== "unseen") {
        clean[id] = status;
      }
    }
    return clean;
  }

  function saveProgress() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      showToast("无法写入本地存储，进度仅保留在当前会话");
    }
  }

  function loadTheme() {
    try {
      const saved = global.localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") return saved;
      const legacy = global.localStorage.getItem(LEGACY_THEME_KEY);
      if (legacy === "light" || legacy === "dark") {
        global.localStorage.setItem(THEME_KEY, legacy);
        return legacy;
      }
    } catch {}
    if (global.matchMedia && global.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function saveTheme(theme) {
    try {
      global.localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }

  const state = {
    mode: "library",
    sourceFilter: "all",
    onlyRejectInterviews: false,
    topicId: "all",
    track: "all",
    masteryFilter: "all",
    difficultyFilter: "all",
    companyFilter: "all",
    search: "",
    revealedIds: new Set(),
    flashcard: {
      index: 0,
      revealed: false,
      shuffledOrder: null
    },
    drawer: { type: "none" },
    mobileSidebarOpen: false,
    theme: loadTheme(),
    progress: loadProgress()
  };

  function escapeHtml(value) {
    if (value == null) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInline(value) {
    const escaped = escapeHtml(value);
    return escaped.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  }

  function formatStepText(step) {
    const raw = String(step || "");
    const match = raw.match(/^([^：:\n]{1,56})([：:])(.*)$/s);
    if (match && !match[3].startsWith("//")) {
      const tickCount = (match[1].match(/`/g) || []).length;
      if (tickCount % 2 === 0) {
        return `<strong class="answer-step-lead">${formatInline(match[1])}${escapeHtml(match[2])}</strong>${formatInline(match[3])}`;
      }
    }
    return formatInline(raw);
  }

  function formatAnswerForCopy(q) {
    const ans = q?.answer;
    if (!ans) return "";
    const blocks = [];
    if (ans.directAnswer && String(ans.directAnswer).trim()) {
      blocks.push(String(ans.directAnswer).trim());
    }
    if (Array.isArray(ans.steps) && ans.steps.length) {
      blocks.push(ans.steps.map((step, i) => `${i + 1}. ${String(step).trim()}`).join("\n"));
    }
    if (ans.example && String(ans.example).trim()) {
      blocks.push(`工程案例：${String(ans.example).trim()}`);
    }
    return blocks.join("\n\n");
  }

  function safeExternalUrl(url) {
    if (typeof url !== "string") return "";
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : "";
  }

  function getMastery(questionId) {
    return state.progress[questionId] || "unseen";
  }

  function getMasteryLabel(status) {
    return schema.MASTERY_STATES?.[status]?.label || "未学习";
  }

  function shuffleIds(ids) {
    const arr = ids.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function getFilteredQuestions() {
    const query = state.search.trim().toLowerCase();
    return questions.filter((q) => {
      if (state.sourceFilter !== "all") {
        const matchesSource = (q.postIds || []).some(
          (pid) => interviewById.get(pid)?.source === state.sourceFilter
        );
        if (!matchesSource) return false;
      }
      if (state.topicId !== "all" && q.topicId !== state.topicId) return false;
      if (state.track !== "all" && !(q.tracks || []).includes(state.track)) return false;
      if (state.masteryFilter !== "all" && getMastery(q.id) !== state.masteryFilter) return false;
      if (state.difficultyFilter !== "all" && q.difficulty !== state.difficultyFilter) return false;
      if (state.companyFilter !== "all") {
        const matchesCompany = (q.postIds || []).some(
          (pid) => interviewById.get(pid)?.company === state.companyFilter
        );
        if (!matchesCompany) return false;
      }
      if (query && !(questionSearchIndex.get(q.id) || "").includes(query)) return false;
      return true;
    });
  }

  function getFilteredInterviews() {
    const query = state.search.trim().toLowerCase();
    return interviews.filter((iv) => {
      if (state.sourceFilter !== "all" && iv.source !== state.sourceFilter) return false;
      if (state.onlyRejectInterviews && iv.outcomeGroup !== "reject") return false;
      if (state.track !== "all" && iv.track !== state.track) return false;
      if (state.companyFilter !== "all" && iv.company !== state.companyFilter) return false;
      if (query && !(interviewSearchIndex.get(iv.id) || "").includes(query)) return false;
      return true;
    });
  }

  function getFlashcardDeck(filtered) {
    if (!state.flashcard.shuffledOrder) return filtered;
    const filteredMap = new Map(filtered.map((q) => [q.id, q]));
    const ordered = [];
    const seen = new Set();
    for (const id of state.flashcard.shuffledOrder) {
      if (filteredMap.has(id)) {
        ordered.push(filteredMap.get(id));
        seen.add(id);
      }
    }
    for (const q of filtered) {
      if (!seen.has(q.id)) ordered.push(q);
    }
    return ordered;
  }

  function hasActiveFilters() {
    if (state.mode === "interviews") {
      return (
        state.sourceFilter !== "all" ||
        state.onlyRejectInterviews ||
        state.track !== "all" ||
        state.companyFilter !== "all" ||
        state.search.trim() !== ""
      );
    }
    return (
      state.sourceFilter !== "all" ||
      state.topicId !== "all" ||
      state.track !== "all" ||
      state.masteryFilter !== "all" ||
      state.difficultyFilter !== "all" ||
      state.companyFilter !== "all" ||
      state.search.trim() !== ""
    );
  }

  function getProgressStats(list) {
    let mastered = 0;
    let learning = 0;
    let review = 0;
    for (const q of list) {
      const m = getMastery(q.id);
      if (m === "mastered") mastered += 1;
      else if (m === "learning") learning += 1;
      else if (m === "review") review += 1;
    }
    return { total: list.length, mastered, learning, review };
  }

  const dom = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    sidebarStats: document.getElementById("sidebar-stats"),
    sidebarTopics: document.getElementById("sidebar-topics"),
    modeTabs: document.getElementById("mode-tabs"),
    searchInput: document.getElementById("search-input"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    sourcePills: document.getElementById("source-pills"),
    trackPills: document.getElementById("track-pills"),
    masteryFilterGroup: document.getElementById("mastery-filter-group"),
    masteryPills: document.getElementById("mastery-pills"),
    difficultySelectWrap: document.getElementById("difficulty-select-wrap"),
    difficultySelect: document.getElementById("difficulty-select"),
    companySelect: document.getElementById("company-select"),
    clearFiltersBtn: document.getElementById("btn-clear-filters"),
    resultCount: document.getElementById("result-count"),
    toggleAllRevealBtn: document.getElementById("btn-toggle-all-reveal"),
    mainContent: document.getElementById("main-content"),
    drawerBackdrop: document.getElementById("drawer-backdrop"),
    detailDrawer: document.getElementById("detail-drawer"),
    drawerContent: document.getElementById("drawer-content"),
    toastContainer: document.getElementById("toast-container"),
    importInput: document.getElementById("import-progress-input")
  };

  function showToast(message) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    dom.toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add("visible"));
    setTimeout(() => {
      el.classList.remove("visible");
      setTimeout(() => el.remove(), 200);
    }, 2200);
  }

  function copyText(text, triggerBtn, toastMessage = "已复制到剪贴板") {
    const markCopied = () => {
      if (triggerBtn) {
        const original = triggerBtn.textContent;
        triggerBtn.textContent = "已复制";
        triggerBtn.classList.add("copied");
        setTimeout(() => {
          triggerBtn.textContent = original;
          triggerBtn.classList.remove("copied");
        }, 1500);
      }
      showToast(toastMessage);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied).catch(() => fallbackCopy(text, markCopied));
    } else {
      fallbackCopy(text, markCopied);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      onDone();
    } catch {
      showToast("复制失败，请手动选中复制");
    } finally {
      ta.remove();
    }
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const isDark = state.theme === "dark";
    dom.themeToggleBtn.innerHTML = isDark
      ? `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg><span>浅色</span>`
      : `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><span>深色</span>`;
  }

  function renderCompanySelectOptions() {
    const opts = [`<option value="all">全部公司 (${interviews.length})</option>`];
    for (const item of companiesWithCounts) {
      opts.push(
        `<option value="${escapeHtml(item.company)}">${escapeHtml(item.company)} (${item.count})</option>`
      );
    }
    dom.companySelect.innerHTML = opts.join("");
  }

  function renderSidebar() {
    const stats = getProgressStats(questions);
    const pct = stats.total ? Math.round((stats.mastered / stats.total) * 100) : 0;
    const radius = 18;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - pct / 100);

    const masteredW = stats.total ? (stats.mastered / stats.total) * 100 : 0;
    const learningW = stats.total ? (stats.learning / stats.total) * 100 : 0;
    const reviewW = stats.total ? (stats.review / stats.total) * 100 : 0;

    dom.sidebarStats.innerHTML = `
      <div class="summary-ring-row">
        <div class="mastery-ring" aria-label="已掌握比例 ${pct}%">
          <svg viewBox="0 0 44 44" width="44" height="44">
            <circle class="mastery-ring-track" cx="22" cy="22" r="${radius}" fill="none" stroke-width="4"></circle>
            <circle class="mastery-ring-fill" cx="22" cy="22" r="${radius}" fill="none" stroke-width="4" stroke-linecap="round"
              stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"></circle>
          </svg>
          <span class="mastery-ring-pct">${pct}%</span>
        </div>
        <div class="summary-metrics">
          <div class="summary-main">已掌握 ${stats.mastered} / ${stats.total}</div>
          <div class="summary-sub">
            <span class="dot-review">待复习 ${stats.review}</span>
            <span>学习中 ${stats.learning}</span>
          </div>
        </div>
      </div>
      <div class="summary-bar" aria-hidden="true">
        <div class="summary-bar-seg summary-bar-mastered" style="width:${masteredW.toFixed(2)}%"></div>
        <div class="summary-bar-seg summary-bar-learning" style="width:${learningW.toFixed(2)}%"></div>
        <div class="summary-bar-seg summary-bar-review" style="width:${reviewW.toFixed(2)}%"></div>
      </div>
    `;

    const topicItemsHtml = [];
    const allPct = stats.total ? (stats.mastered / stats.total) * 100 : 0;
    topicItemsHtml.push(`
      <button class="topic-item ${state.topicId === "all" && state.mode !== "interviews" ? "active" : ""}" type="button" data-action="select-topic" data-topic-id="all">
        <div class="topic-item-top">
          <span class="topic-dot" style="background: var(--accent)"></span>
          <span class="topic-name">全部专题</span>
          <span class="topic-count">${stats.mastered}/${stats.total}</span>
        </div>
        <div class="topic-mini-bar">
          <div class="topic-mini-fill" style="width:${allPct.toFixed(1)}%; background: var(--accent)"></div>
        </div>
      </button>
    `);

    for (const t of topics) {
      const tQuestions = questions.filter((q) => q.topicId === t.id);
      const tMastered = tQuestions.filter((q) => getMastery(q.id) === "mastered").length;
      const tPct = tQuestions.length ? (tMastered / tQuestions.length) * 100 : 0;
      const active = state.topicId === t.id && state.mode !== "interviews";
      topicItemsHtml.push(`
        <button class="topic-item ${active ? "active" : ""}" type="button" data-action="select-topic" data-topic-id="${escapeHtml(t.id)}" title="${escapeHtml(t.description)}">
          <div class="topic-item-top">
            <span class="topic-dot" style="background: ${escapeHtml(t.color)}"></span>
            <span class="topic-name">${escapeHtml(t.name)}</span>
            <span class="topic-count">${tMastered}/${tQuestions.length}</span>
          </div>
          <div class="topic-mini-bar">
            <div class="topic-mini-fill" style="width:${tPct.toFixed(1)}%; background: ${escapeHtml(t.color)}"></div>
          </div>
        </button>
      `);
    }

    dom.sidebarTopics.innerHTML = topicItemsHtml.join("");
    dom.sidebar.classList.toggle("open", state.mobileSidebarOpen);
    dom.sidebarBackdrop.hidden = !state.mobileSidebarOpen;
  }

  function renderTopControls(filteredQuestions, filteredInterviews) {
    dom.modeTabs.innerHTML = MODE_TABS.map(
      (tab) => `
        <button class="mode-tab ${state.mode === tab.id ? "active" : ""}" type="button" role="tab"
          aria-selected="${state.mode === tab.id}" data-action="set-mode" data-mode="${escapeHtml(tab.id)}">
          ${escapeHtml(tab.label)}
        </button>`
    ).join("");

    dom.sourcePills.innerHTML = SOURCE_PILLS.map(
      (pill) => `
        <button class="pill-btn ${state.sourceFilter === pill.id ? "active" : ""}" type="button"
          data-action="set-source" data-source="${escapeHtml(pill.id)}">
          ${escapeHtml(pill.label)}
        </button>`
    ).join("");

    dom.trackPills.innerHTML = TRACK_PILLS.map(
      (pill) => `
        <button class="pill-btn ${state.track === pill.id ? "active" : ""}" type="button"
          data-action="set-track" data-track="${escapeHtml(pill.id)}">
          ${escapeHtml(pill.label)}
        </button>`
    ).join("");

    const isInterviews = state.mode === "interviews";
    dom.masteryFilterGroup.hidden = isInterviews;
    dom.difficultySelectWrap.hidden = isInterviews;

    if (!isInterviews) {
      dom.masteryPills.innerHTML = MASTERY_PILLS.map(
        (pill) => `
          <button class="pill-btn ${state.masteryFilter === pill.id ? "active" : ""}" type="button"
            data-action="set-mastery-filter" data-mastery="${escapeHtml(pill.id)}">
            ${escapeHtml(pill.label)}
          </button>`
      ).join("");
    }

    dom.difficultySelect.value = state.difficultyFilter;
    dom.companySelect.value = state.companyFilter;
    dom.clearFiltersBtn.hidden = !hasActiveFilters();

    if (isInterviews) {
      dom.resultCount.textContent = `共 ${filteredInterviews.length} / ${interviews.length} 篇面经`;
      dom.toggleAllRevealBtn.hidden = true;
    } else {
      dom.resultCount.textContent = `共 ${filteredQuestions.length} / ${questions.length} 道面试题`;
      const showToggle = state.mode === "library" && filteredQuestions.length > 0;
      dom.toggleAllRevealBtn.hidden = !showToggle;
      if (showToggle) {
        const allRevealed = filteredQuestions.every((q) => state.revealedIds.has(q.id));
        dom.toggleAllRevealBtn.textContent = allRevealed ? "全部收起回答" : "全部展开回答";
      }
    }
  }

  function renderSourceChips(postIds) {
    const valid = (postIds || []).map((pid) => interviewById.get(pid)).filter(Boolean);
    if (!valid.length) return "";
    const chips = valid
      .map((iv) => {
        const isXhs = iv.source === "xhs";
        const isReject = iv.outcomeGroup === "reject";
        const num = String(iv.id).replace(/^(xhs|hl)-/, "");
        const label = isXhs ? `小红书 · ${iv.company} #${num}` : `${iv.company} HL#${num}`;
        const classes = [
          "source-chip",
          isXhs ? "source-chip-xhs" : "source-chip-hl",
          isReject ? "source-chip-reject" : ""
        ]
          .filter(Boolean)
          .join(" ");
        return `
          <button class="${classes}" type="button" data-action="open-interview" data-id="${escapeHtml(iv.id)}"
            title="${escapeHtml(iv.title)} (${escapeHtml(iv.date)})">
            <span>${escapeHtml(label)}</span>
            ${isReject ? `<span class="source-chip-tag">凉经</span>` : ""}
          </button>`;
      })
      .join("");
    return `<div class="source-chips"><span class="source-chips-label">真题来源</span>${chips}</div>`;
  }

  function renderStudyDetailPanel(q) {
    const ans = q.answer || {};
    const hasDirect = Boolean(ans.directAnswer && String(ans.directAnswer).trim());
    const hasSteps = Array.isArray(ans.steps) && ans.steps.length > 0;
    const hasExample = Boolean(ans.example && String(ans.example).trim());
    const hasAnswer = hasDirect || hasSteps || hasExample;

    const kp = q.knowledgePoints || {};
    const kpSections = [];

    if (kp.summary) {
      kpSections.push(`
        <section class="kp-summary">
          <h4 class="kp-block-title">一句话速记</h4>
          <p>${formatInline(kp.summary)}</p>
        </section>
      `);
    }

    if (Array.isArray(kp.keyPoints) && kp.keyPoints.length) {
      kpSections.push(`
        <section>
          <h4 class="kp-block-title">核心知识与原理</h4>
          <ul class="kp-list">
            ${kp.keyPoints.map((pt) => `<li>${formatInline(pt)}</li>`).join("")}
          </ul>
        </section>
      `);
    }

    if (Array.isArray(kp.followUps) && kp.followUps.length) {
      kpSections.push(`
        <section class="kp-followups">
          <h4 class="kp-block-title">高频追问与应对</h4>
          <ul class="kp-list">
            ${kp.followUps.map((pt) => `<li>${formatInline(pt)}</li>`).join("")}
          </ul>
        </section>
      `);
    }

    if (Array.isArray(kp.pitfalls) && kp.pitfalls.length) {
      kpSections.push(`
        <section class="kp-pitfalls">
          <h4 class="kp-block-title">真实凉经 / 避坑指南</h4>
          <ul class="kp-list">
            ${kp.pitfalls.map((pt) => `<li>${formatInline(pt)}</li>`).join("")}
          </ul>
        </section>
      `);
    }

    if (kp.codeOrDiagram && String(kp.codeOrDiagram).trim()) {
      kpSections.push(`
        <section class="kp-code-wrap">
          <div class="kp-code-header">
            <span>代码 / 架构图 / 公式</span>
            <button class="copy-code-btn" type="button" data-action="copy-code" data-id="${escapeHtml(q.id)}">复制</button>
          </div>
          <pre class="kp-code-pre"><code>${escapeHtml(kp.codeOrDiagram)}</code></pre>
        </section>
      `);
    }

    const answerHtml = hasAnswer
      ? `
        <section class="answer-panel" aria-label="具体回答">
          <div class="answer-panel-header">
            <span class="answer-badge">具体回答 · 面试直接讲</span>
            <button class="copy-answer-btn" type="button" data-action="copy-answer" data-id="${escapeHtml(q.id)}">复制回答</button>
          </div>
          <div class="answer-body">
            ${hasDirect ? `<p class="answer-direct">${formatInline(ans.directAnswer)}</p>` : ""}
            ${
              hasSteps
                ? `<ol class="answer-steps">${ans.steps.map((step) => `<li>${formatStepText(step)}</li>`).join("")}</ol>`
                : ""
            }
            ${
              hasExample
                ? `
                  <div class="answer-example">
                    <div class="answer-example-label">工程案例 / 实战量化</div>
                    <p>${formatInline(ans.example)}</p>
                  </div>
                `
                : ""
            }
          </div>
        </section>
      `
      : "";

    const kpHtml = kpSections.length
      ? `
        <div class="study-section-divider"><span>相关知识 · 原理与追问</span></div>
        <div class="kp-panel">${kpSections.join("")}</div>
      `
      : "";

    return `<div class="study-detail-panel">${answerHtml}${kpHtml}</div>`;
  }

  function renderMasterySegmented(questionId) {
    const current = getMastery(questionId);
    return `
      <div class="mastery-segmented" role="group" aria-label="标记掌握状态">
        ${RATING_OPTIONS.map((opt) => {
          const isActive = current === opt.id;
          return `
            <button class="mastery-seg-btn ${isActive ? `active-${opt.id}` : ""}" type="button"
              aria-pressed="${isActive}" data-action="rate-question" data-id="${escapeHtml(questionId)}" data-level="${opt.id}">
              ${escapeHtml(opt.label)}
            </button>`;
        }).join("")}
      </div>
    `;
  }

  function renderQuestionBadges(q) {
    const topic = topicById.get(q.topicId);
    const diff = DIFFICULTY_META[q.difficulty] || DIFFICULTY_META.medium;
    const mastery = getMastery(q.id);
    const freq = (q.postIds || []).length;

    return `
      <div class="q-badges">
        ${
          topic
            ? `<span class="badge badge-topic"><span class="topic-dot" style="background:${escapeHtml(topic.color)}"></span>${escapeHtml(topic.shortName)}</span>`
            : ""
        }
        ${q.subtopic ? `<span class="badge badge-subtopic">${escapeHtml(q.subtopic)}</span>` : ""}
        <span class="badge ${diff.className}">${escapeHtml(diff.label)}</span>
        ${freq > 0 ? `<span class="badge badge-freq">出题 ${freq} 次</span>` : ""}
      </div>
      <span class="badge badge-mastery-${escapeHtml(mastery)}">${escapeHtml(getMasteryLabel(mastery))}</span>
    `;
  }

  function renderLibraryView(filteredQuestions) {
    const activeTopic = state.topicId !== "all" ? topicById.get(state.topicId) : null;
    const bannerTitle = activeTopic ? activeTopic.name : "全部专题题库与精讲";
    const bannerDesc = activeTopic
      ? activeTopic.description
      : `覆盖 ${interviews.length} 场真实面经（小红书 2026 AI & 大厂 + HikariLan 校招/实习），每题配备「具体回答」与「相关知识」，支持主动回忆与真题溯源。`;

    if (!filteredQuestions.length) {
      dom.mainContent.innerHTML = `
        <div class="section-banner">
          <div>
            <h2>${escapeHtml(bannerTitle)}</h2>
            <p>${escapeHtml(bannerDesc)}</p>
          </div>
        </div>
        <div class="empty-state">
          <h3>没有匹配的面试题</h3>
          <p>尝试放宽搜索词、切换来源或专题，或重置筛选条件。</p>
          <button class="btn btn-subtle" type="button" data-action="clear-filters">重置全部筛选</button>
        </div>
      `;
      return;
    }

    const cardsHtml = filteredQuestions
      .map((q) => {
        const revealed = state.revealedIds.has(q.id);
        return `
          <article class="q-card" data-question-id="${escapeHtml(q.id)}">
            <div class="q-card-header">${renderQuestionBadges(q)}</div>
            <h3 class="q-title">${formatInline(q.question)}</h3>
            ${renderSourceChips(q.postIds)}
            <div class="q-card-actions">
              <div class="q-action-left">
                <button class="btn ${revealed ? "btn-subtle" : "btn-primary"} btn-sm" type="button"
                  data-action="toggle-reveal" data-id="${escapeHtml(q.id)}" aria-expanded="${revealed}">
                  ${revealed ? "收起回答与知识" : "查看回答与知识"}
                </button>
              </div>
              ${renderMasterySegmented(q.id)}
            </div>
            ${revealed ? renderStudyDetailPanel(q) : ""}
          </article>
        `;
      })
      .join("");

    dom.mainContent.innerHTML = `
      <div class="section-banner">
        <div>
          <h2>${escapeHtml(bannerTitle)}</h2>
          <p>${escapeHtml(bannerDesc)}</p>
        </div>
      </div>
      <div class="card-list">${cardsHtml}</div>
    `;
  }

  function renderFlashcardView(filteredQuestions) {
    const deck = getFlashcardDeck(filteredQuestions);
    if (!deck.length) {
      dom.mainContent.innerHTML = `
        <div class="empty-state">
          <h3>当前筛选下没有可背诵的闪卡</h3>
          <p>可以切换其他专题、重置筛选，或放宽掌握度条件。</p>
          <button class="btn btn-subtle" type="button" data-action="clear-filters">重置全部筛选</button>
        </div>
      `;
      return;
    }

    if (state.flashcard.index >= deck.length) {
      state.flashcard.index = deck.length - 1;
    }
    if (state.flashcard.index < 0) {
      state.flashcard.index = 0;
    }

    const q = deck[state.flashcard.index];
    const currentMastery = getMastery(q.id);
    const pct = Math.round(((state.flashcard.index + 1) / deck.length) * 100);
    const isShuffled = Boolean(state.flashcard.shuffledOrder);

    dom.mainContent.innerHTML = `
      <div class="flashcard-stage">
        <div class="flashcard-toolbar">
          <div class="flashcard-counter-wrap">
            <span class="flashcard-counter">${state.flashcard.index + 1} / ${deck.length}</span>
            <div class="flashcard-progress" aria-hidden="true">
              <div class="flashcard-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="flashcard-controls">
            <button class="btn ${isShuffled ? "btn-primary" : "btn-subtle"} btn-sm" type="button" data-action="fc-toggle-shuffle">
              ${isShuffled ? "已随机乱序" : "随机乱序"}
            </button>
            <button class="btn btn-subtle btn-sm" type="button" data-action="fc-reset">重置队列</button>
          </div>
        </div>

        <article class="flashcard-card">
          <div class="q-card-header">${renderQuestionBadges(q)}</div>
          <h2 class="flashcard-question">${formatInline(q.question)}</h2>
          ${renderSourceChips(q.postIds)}

          ${
            state.flashcard.revealed
              ? renderStudyDetailPanel(q)
              : `
                <div class="flashcard-reveal-cta">
                  <button class="btn btn-primary" type="button" data-action="fc-toggle-reveal">
                    显示具体回答与相关知识 (Space)
                  </button>
                  <span class="flashcard-hint">先口述 30–60 秒完整回答，再按 Space 核对具体回答与相关知识</span>
                </div>
              `
          }
        </article>

        <div class="flashcard-bottom-bar">
          <button class="btn btn-subtle btn-sm" type="button" data-action="fc-prev" ${state.flashcard.index === 0 ? "disabled" : ""}>
            上一题 (←)
          </button>

          <div class="flashcard-rate-group">
            ${RATING_OPTIONS.map(
              (opt) => `
                <button class="rate-btn rate-btn-${opt.id} ${currentMastery === opt.id ? "is-current" : ""}" type="button"
                  data-action="fc-rate" data-level="${opt.id}">
                  <kbd>${opt.key}</kbd>
                  <span>${escapeHtml(opt.label)}</span>
                </button>`
            ).join("")}
          </div>

          <button class="btn btn-subtle btn-sm" type="button" data-action="fc-next" ${state.flashcard.index >= deck.length - 1 ? "disabled" : ""}>
            下一题 (→)
          </button>
        </div>

        <div class="shortcut-legend" aria-hidden="true">
          <span><kbd>Space</kbd> 翻转回答与知识</span>
          <span><kbd>←</kbd> / <kbd>→</kbd> 切换题目</span>
          <span><kbd>1</kbd> 待复习</span>
          <span><kbd>2</kbd> 学习中</span>
          <span><kbd>3</kbd> 已掌握</span>
          <span><kbd>/</kbd> 搜索</span>
        </div>
      </div>
    `;
  }

  function renderInterviewMetaBadges(iv) {
    const srcMeta = SOURCE_META[iv.source] || SOURCE_META.hikarilan;
    const outcome = OUTCOME_META[iv.outcomeGroup] || OUTCOME_META.other;
    const trackLabel = schema.TRACKS?.[iv.track] || iv.track;
    const showDuration = iv.duration && iv.duration !== "未注明";
    const hasLikes = typeof iv.likes === "number" && Number.isFinite(iv.likes);

    return {
      srcMeta,
      outcome,
      trackLabel,
      submetaHtml: [
        `<span>${escapeHtml(iv.date)}</span>`,
        showDuration ? `<span>时长 ${escapeHtml(iv.duration)}</span>` : "",
        hasLikes ? `<span class="interview-likes">赞 ${iv.likes}</span>` : "",
        `<span>${escapeHtml(trackLabel)}</span>`,
        `<span class="badge ${outcome.className}">${escapeHtml(iv.result)}</span>`
      ]
        .filter(Boolean)
        .join("")
    };
  }

  function renderTakeawaysBox(takeaways) {
    if (!takeaways || !String(takeaways).trim()) return "";
    return `
      <div class="interview-takeaways">
        <div class="interview-takeaways-title">复盘与面试官反馈</div>
        <p>${formatInline(takeaways)}</p>
      </div>
    `;
  }

  function renderInterviewsView(filteredInterviews) {
    const sourceScoped =
      state.sourceFilter === "all"
        ? interviews
        : interviews.filter((iv) => iv.source === state.sourceFilter);
    const scopedCompanyCounts = new Map();
    for (const iv of sourceScoped) {
      scopedCompanyCounts.set(iv.company, (scopedCompanyCounts.get(iv.company) || 0) + 1);
    }
    const scopedCompanies = Array.from(scopedCompanyCounts.entries())
      .map(([company, count]) => ({ company, count }))
      .sort((a, b) => b.count - a.count || a.company.localeCompare(b.company, "zh-CN"));
    const rejectCount = sourceScoped.filter((iv) => iv.outcomeGroup === "reject").length;

    const companyChipsHtml = [
      `<button class="company-chip company-chip-reject ${state.onlyRejectInterviews ? "active" : ""}" type="button"
        data-action="toggle-reject-only" aria-pressed="${state.onlyRejectInterviews}">
        <span>仅看凉经复盘</span><span class="company-chip-count">${rejectCount}</span>
      </button>`,
      `<button class="company-chip ${state.companyFilter === "all" ? "active" : ""}" type="button" data-action="select-company" data-company="all">
        <span>全部公司</span><span class="company-chip-count">${sourceScoped.length}</span>
      </button>`,
      ...scopedCompanies.map(
        (item) => `
          <button class="company-chip ${state.companyFilter === item.company ? "active" : ""}" type="button"
            data-action="select-company" data-company="${escapeHtml(item.company)}">
            <span>${escapeHtml(item.company)}</span>
            <span class="company-chip-count">${item.count}</span>
          </button>`
      )
    ].join("");

    if (!filteredInterviews.length) {
      dom.mainContent.innerHTML = `
        <div class="section-banner">
          <div>
            <h2>${interviews.length} 篇真实面经档案</h2>
            <p>整合小红书 2026 AI & 大厂面经与 HikariLan 校招/实习面经，支持凉经复盘聚焦与题卡直达。</p>
          </div>
        </div>
        <div class="company-chip-bar">${companyChipsHtml}</div>
        <div class="empty-state">
          <h3>没有匹配的公司面经</h3>
          <p>请调整来源、凉经开关、公司、岗位方向或搜索关键词。</p>
          <button class="btn btn-subtle" type="button" data-action="clear-filters">重置全部筛选</button>
        </div>
      `;
      return;
    }

    const cardsHtml = filteredInterviews
      .map((iv) => {
        const { srcMeta, submetaHtml } = renderInterviewMetaBadges(iv);
        const linkedQuestions = questionsByPostId.get(iv.id) || [];
        const rawList = Array.isArray(iv.rawQuestions) ? iv.rawQuestions : [];
        const url = safeExternalUrl(iv.url);
        const companyLabel = iv.companyDetail || iv.company;
        const idLabel = iv.displayId || iv.id;

        return `
          <article class="interview-card">
            <div class="interview-card-top">
              <div>
                <div class="interview-meta-row">
                  <span class="interview-id-badge">${escapeHtml(idLabel)}</span>
                  <span class="source-badge ${srcMeta.badgeClass}">${escapeHtml(srcMeta.label)}</span>
                  <span class="interview-company">${escapeHtml(companyLabel)}</span>
                  <span class="interview-role">${escapeHtml(iv.role)}</span>
                </div>
                <div class="interview-submeta">${submetaHtml}</div>
              </div>
              <div class="interview-links">
                <button class="btn btn-subtle btn-sm" type="button" data-action="open-interview" data-id="${escapeHtml(iv.id)}">
                  详情抽屉
                </button>
                ${
                  url
                    ? `<a class="external-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">
                        <span>原文</span>
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/></svg>
                      </a>`
                    : ""
                }
              </div>
            </div>

            ${renderTakeawaysBox(iv.takeaways)}

            <details class="interview-raw-details" open>
              <summary class="interview-raw-summary">面经原题记录 (${rawList.length})</summary>
              <ol class="raw-question-list">
                ${rawList.map((item) => `<li>${formatInline(item)}</li>`).join("")}
              </ol>
            </details>

            ${
              linkedQuestions.length
                ? `
                  <div class="linked-kp-section">
                    <div class="linked-kp-title">关联精讲题卡 (${linkedQuestions.length})</div>
                    <div class="linked-kp-pills">
                      ${linkedQuestions
                        .map((q) => {
                          const t = topicById.get(q.topicId);
                          return `
                            <button class="linked-kp-pill" type="button" data-action="open-question" data-id="${escapeHtml(q.id)}" title="${escapeHtml(q.question)}">
                              <span class="topic-dot" style="background:${escapeHtml(t?.color || "#2563eb")}"></span>
                              <span class="linked-kp-pill-text">${escapeHtml(q.question)}</span>
                            </button>`;
                        })
                        .join("")}
                    </div>
                  </div>
                `
                : ""
            }
          </article>
        `;
      })
      .join("");

    dom.mainContent.innerHTML = `
      <div class="section-banner">
        <div>
          <h2>${interviews.length} 篇真实面经档案</h2>
          <p>整合小红书 2026 AI & 大厂面经与 HikariLan 校招/实习面经，支持凉经复盘聚焦与题卡直达。</p>
        </div>
      </div>
      <div class="company-chip-bar">${companyChipsHtml}</div>
      <div class="card-list">${cardsHtml}</div>
    `;
  }

  function renderDrawer() {
    if (state.drawer.type === "none") {
      dom.drawerBackdrop.hidden = true;
      dom.detailDrawer.hidden = true;
      dom.drawerContent.innerHTML = "";
      return;
    }

    dom.drawerBackdrop.hidden = false;
    dom.detailDrawer.hidden = false;

    const closeBtnHtml = `
      <button class="icon-btn" type="button" data-action="close-drawer" aria-label="关闭详情抽屉">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    `;

    if (state.drawer.type === "interview") {
      const iv = interviewById.get(state.drawer.id);
      if (!iv) {
        state.drawer = { type: "none" };
        renderDrawer();
        return;
      }
      const { srcMeta, submetaHtml } = renderInterviewMetaBadges(iv);
      const linkedQuestions = questionsByPostId.get(iv.id) || [];
      const rawList = Array.isArray(iv.rawQuestions) ? iv.rawQuestions : [];
      const url = safeExternalUrl(iv.url);
      const companyLabel = iv.companyDetail || iv.company;
      const idLabel = iv.displayId || iv.id;

      dom.drawerContent.innerHTML = `
        <div class="drawer-header">
          <div>
            <div class="drawer-eyebrow">
              <span class="interview-id-badge">${escapeHtml(idLabel)}</span>
              <span class="source-badge ${srcMeta.badgeClass}">${escapeHtml(srcMeta.label)}</span>
              ${submetaHtml}
            </div>
            <h2 id="drawer-title" class="drawer-title">${escapeHtml(companyLabel)} · ${escapeHtml(iv.role)}</h2>
          </div>
          ${closeBtnHtml}
        </div>
        <div class="drawer-body">
          ${renderTakeawaysBox(iv.takeaways)}
          <section>
            <h3 class="kp-block-title">面经原题记录 (${rawList.length})</h3>
            <ol class="raw-question-list">
              ${rawList.map((item) => `<li>${formatInline(item)}</li>`).join("")}
            </ol>
          </section>
          <section>
            <h3 class="kp-block-title">关联精讲题卡 (${linkedQuestions.length})</h3>
            ${
              linkedQuestions.length
                ? `
                  <div class="linked-kp-pills">
                    ${linkedQuestions
                      .map((q) => {
                        const t = topicById.get(q.topicId);
                        const m = getMastery(q.id);
                        return `
                          <button class="linked-kp-pill" type="button" data-action="open-question" data-id="${escapeHtml(q.id)}">
                            <span class="topic-dot" style="background:${escapeHtml(t?.color || "#2563eb")}"></span>
                            <span>${escapeHtml(q.question)}</span>
                            <span class="badge badge-mastery-${escapeHtml(m)}">${escapeHtml(getMasteryLabel(m))}</span>
                          </button>`;
                      })
                      .join("")}
                  </div>
                `
                : `<p class="result-count">暂无已关联的精讲题卡。</p>`
            }
          </section>
        </div>
        <div class="drawer-footer">
          <span class="result-count">${escapeHtml(iv.title)}</span>
          ${
            url
              ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(srcMeta.externalLabel)}</a>`
              : ""
          }
        </div>
      `;
      return;
    }

    if (state.drawer.type === "question") {
      const q = questionById.get(state.drawer.id);
      if (!q) {
        state.drawer = { type: "none" };
        renderDrawer();
        return;
      }

      dom.drawerContent.innerHTML = `
        <div class="drawer-header">
          <div>
            <div class="drawer-eyebrow">${renderQuestionBadges(q)}</div>
            <h2 id="drawer-title" class="drawer-title">${formatInline(q.question)}</h2>
          </div>
          ${closeBtnHtml}
        </div>
        <div class="drawer-body">
          ${renderSourceChips(q.postIds)}
          ${renderStudyDetailPanel(q)}
        </div>
        <div class="drawer-footer">
          <span class="result-count">掌握度标记</span>
          ${renderMasterySegmented(q.id)}
        </div>
      `;
    }
  }

  function render() {
    applyTheme();
    const filteredQuestions = getFilteredQuestions();
    const filteredInterviews = getFilteredInterviews();

    renderSidebar();
    renderTopControls(filteredQuestions, filteredInterviews);

    if (state.mode === "library") {
      renderLibraryView(filteredQuestions);
    } else if (state.mode === "flashcard") {
      renderFlashcardView(filteredQuestions);
    } else {
      renderInterviewsView(filteredInterviews);
    }

    renderDrawer();
  }

  function setMastery(questionId, level, toggleIfSame) {
    const current = getMastery(questionId);
    const next = toggleIfSame && current === level ? "unseen" : level;
    if (next === "unseen") {
      delete state.progress[questionId];
    } else {
      state.progress[questionId] = next;
    }
    saveProgress();
    return next;
  }

  function rateFlashcard(level) {
    const filteredBefore = getFilteredQuestions();
    const deckBefore = getFlashcardDeck(filteredBefore);
    if (!deckBefore.length) return;

    const currentQ = deckBefore[state.flashcard.index];
    if (!currentQ) return;

    setMastery(currentQ.id, level, false);
    const label = getMasteryLabel(level);

    const filteredAfter = getFilteredQuestions();
    const deckAfter = getFlashcardDeck(filteredAfter);

    if (!deckAfter.length) {
      state.flashcard.index = 0;
      state.flashcard.revealed = false;
      showToast(`已标记为「${label}」· 当前队列已完成`);
      render();
      return;
    }

    const stillPresentIndex = deckAfter.findIndex((q) => q.id === currentQ.id);
    if (stillPresentIndex === -1) {
      state.flashcard.index = Math.min(state.flashcard.index, deckAfter.length - 1);
      state.flashcard.revealed = false;
      showToast(`已标记为「${label}」`);
    } else if (stillPresentIndex + 1 < deckAfter.length) {
      state.flashcard.index = stillPresentIndex + 1;
      state.flashcard.revealed = false;
      showToast(`已标记为「${label}」`);
    } else {
      state.flashcard.index = stillPresentIndex;
      showToast(`已标记为「${label}」· 已到本轮最后一题`);
    }

    render();
  }

  function clearAllFilters() {
    state.sourceFilter = "all";
    state.onlyRejectInterviews = false;
    state.topicId = "all";
    state.track = "all";
    state.masteryFilter = "all";
    state.difficultyFilter = "all";
    state.companyFilter = "all";
    state.search = "";
    dom.searchInput.value = "";
    state.flashcard.index = 0;
    state.flashcard.revealed = false;
    render();
  }

  function exportProgress() {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      progress: state.progress
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `talktolearn-study-progress-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("学习进度 JSON 已导出");
  }

  function importProgressFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const source = parsed && typeof parsed === "object" && parsed.progress ? parsed.progress : parsed;
        if (!source || typeof source !== "object" || Array.isArray(source)) {
          throw new Error("invalid format");
        }
        const cleaned = sanitizeProgress(source);
        state.progress = cleaned;
        saveProgress();
        render();
        showToast(`已导入 ${Object.keys(cleaned).length} 条学习进度`);
      } catch {
        showToast("导入失败：JSON 格式无效");
      }
    };
    reader.readAsText(file);
  }

  function resetProgress() {
    if (!global.confirm("确定要清空所有学习进度吗？此操作无法撤销。")) return;
    state.progress = {};
    saveProgress();
    render();
    showToast("已清空全部学习进度");
  }

  function handleActionClick(target) {
    const action = target.dataset.action;
    if (!action) return;

    switch (action) {
      case "select-topic": {
        state.topicId = target.dataset.topicId || "all";
        if (state.mode === "interviews") state.mode = "library";
        state.flashcard.index = 0;
        state.flashcard.revealed = false;
        state.mobileSidebarOpen = false;
        render();
        break;
      }
      case "set-mode": {
        const nextMode = target.dataset.mode;
        if (nextMode === "library" || nextMode === "flashcard" || nextMode === "interviews") {
          state.mode = nextMode;
          if (nextMode === "flashcard") {
            state.flashcard.revealed = false;
          }
          render();
        }
        break;
      }
      case "set-source": {
        state.sourceFilter = target.dataset.source || "all";
        state.flashcard.index = 0;
        state.flashcard.revealed = false;
        render();
        break;
      }
      case "toggle-reject-only": {
        state.onlyRejectInterviews = !state.onlyRejectInterviews;
        render();
        break;
      }
      case "set-track": {
        state.track = target.dataset.track || "all";
        state.flashcard.index = 0;
        state.flashcard.revealed = false;
        render();
        break;
      }
      case "set-mastery-filter": {
        state.masteryFilter = target.dataset.mastery || "all";
        state.flashcard.index = 0;
        state.flashcard.revealed = false;
        render();
        break;
      }
      case "select-company": {
        state.companyFilter = target.dataset.company || "all";
        state.flashcard.index = 0;
        state.flashcard.revealed = false;
        render();
        break;
      }
      case "clear-filters": {
        clearAllFilters();
        break;
      }
      case "toggle-reveal": {
        const id = target.dataset.id;
        if (!id) break;
        if (state.revealedIds.has(id)) state.revealedIds.delete(id);
        else state.revealedIds.add(id);
        render();
        break;
      }
      case "rate-question": {
        const id = target.dataset.id;
        const level = target.dataset.level;
        if (!id || !VALID_MASTERY.has(level)) break;
        setMastery(id, level, true);
        render();
        break;
      }
      case "copy-answer": {
        const id = target.dataset.id;
        const formatted = formatAnswerForCopy(questionById.get(id));
        if (formatted) copyText(formatted, target, "具体回答已复制到剪贴板");
        break;
      }
      case "copy-code": {
        const id = target.dataset.id;
        const code = questionById.get(id)?.knowledgePoints?.codeOrDiagram;
        if (code) copyText(code, target, "代码片段已复制到剪贴板");
        break;
      }
      case "open-interview": {
        const id = target.dataset.id;
        if (id && interviewById.has(id)) {
          state.drawer = { type: "interview", id };
          renderDrawer();
        }
        break;
      }
      case "open-question": {
        const id = target.dataset.id;
        if (questionById.has(id)) {
          state.drawer = { type: "question", id };
          renderDrawer();
        }
        break;
      }
      case "close-drawer": {
        state.drawer = { type: "none" };
        renderDrawer();
        break;
      }
      case "fc-toggle-reveal": {
        state.flashcard.revealed = !state.flashcard.revealed;
        render();
        break;
      }
      case "fc-prev": {
        if (state.flashcard.index > 0) {
          state.flashcard.index -= 1;
          state.flashcard.revealed = false;
          render();
        }
        break;
      }
      case "fc-next": {
        const deck = getFlashcardDeck(getFilteredQuestions());
        if (state.flashcard.index < deck.length - 1) {
          state.flashcard.index += 1;
          state.flashcard.revealed = false;
          render();
        }
        break;
      }
      case "fc-rate": {
        const level = target.dataset.level;
        if (VALID_MASTERY.has(level)) rateFlashcard(level);
        break;
      }
      case "fc-toggle-shuffle": {
        if (state.flashcard.shuffledOrder) {
          state.flashcard.shuffledOrder = null;
          showToast("已恢复默认顺序");
        } else {
          state.flashcard.shuffledOrder = shuffleIds(questions.map((q) => q.id));
          showToast("已开启随机乱序");
        }
        state.flashcard.index = 0;
        state.flashcard.revealed = false;
        render();
        break;
      }
      case "fc-reset": {
        state.flashcard.index = 0;
        state.flashcard.revealed = false;
        if (state.flashcard.shuffledOrder) {
          state.flashcard.shuffledOrder = shuffleIds(questions.map((q) => q.id));
        }
        showToast("闪卡队列已重置");
        render();
        break;
      }
    }
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const actionTarget = event.target.closest("[data-action]");
      if (actionTarget) {
        handleActionClick(actionTarget);
      }
    });

    dom.searchInput.addEventListener("input", (event) => {
      state.search = event.target.value;
      state.flashcard.index = 0;
      state.flashcard.revealed = false;
      render();
    });

    dom.difficultySelect.addEventListener("change", (event) => {
      state.difficultyFilter = event.target.value;
      state.flashcard.index = 0;
      state.flashcard.revealed = false;
      render();
    });

    dom.companySelect.addEventListener("change", (event) => {
      state.companyFilter = event.target.value;
      state.flashcard.index = 0;
      state.flashcard.revealed = false;
      render();
    });

    dom.clearFiltersBtn.addEventListener("click", clearAllFilters);

    dom.toggleAllRevealBtn.addEventListener("click", () => {
      const filtered = getFilteredQuestions();
      if (!filtered.length) return;
      const allRevealed = filtered.every((q) => state.revealedIds.has(q.id));
      if (allRevealed) {
        for (const q of filtered) state.revealedIds.delete(q.id);
      } else {
        for (const q of filtered) state.revealedIds.add(q.id);
      }
      render();
    });

    dom.themeToggleBtn.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveTheme(state.theme);
      applyTheme();
    });

    document.getElementById("sidebar-open-btn").addEventListener("click", () => {
      state.mobileSidebarOpen = true;
      renderSidebar();
    });

    document.getElementById("sidebar-close-btn").addEventListener("click", () => {
      state.mobileSidebarOpen = false;
      renderSidebar();
    });

    dom.sidebarBackdrop.addEventListener("click", () => {
      state.mobileSidebarOpen = false;
      renderSidebar();
    });

    dom.drawerBackdrop.addEventListener("click", () => {
      state.drawer = { type: "none" };
      renderDrawer();
    });

    document.getElementById("btn-export-progress").addEventListener("click", exportProgress);
    document.getElementById("btn-import-progress").addEventListener("click", () => dom.importInput.click());
    dom.importInput.addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      importProgressFile(file);
      event.target.value = "";
    });
    document.getElementById("btn-reset-progress").addEventListener("click", resetProgress);

    document.addEventListener("keydown", (event) => {
      const tag = event.target?.tagName;
      const isTyping =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        Boolean(event.target?.isContentEditable);

      if (event.key === "Escape") {
        if (state.drawer.type !== "none") {
          state.drawer = { type: "none" };
          renderDrawer();
          return;
        }
        if (state.mobileSidebarOpen) {
          state.mobileSidebarOpen = false;
          renderSidebar();
          return;
        }
        if (document.activeElement === dom.searchInput) {
          dom.searchInput.blur();
        }
        return;
      }

      if (isTyping) return;

      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        dom.searchInput.focus();
        dom.searchInput.select();
        return;
      }

      if (state.mode !== "flashcard" || state.drawer.type !== "none") return;

      if (event.code === "Space" || event.key === " ") {
        event.preventDefault();
        state.flashcard.revealed = !state.flashcard.revealed;
        render();
      } else if (event.key === "ArrowLeft") {
        if (state.flashcard.index > 0) {
          event.preventDefault();
          state.flashcard.index -= 1;
          state.flashcard.revealed = false;
          render();
        }
      } else if (event.key === "ArrowRight") {
        const deck = getFlashcardDeck(getFilteredQuestions());
        if (state.flashcard.index < deck.length - 1) {
          event.preventDefault();
          state.flashcard.index += 1;
          state.flashcard.revealed = false;
          render();
        }
      } else if (event.key === "1") {
        rateFlashcard("review");
      } else if (event.key === "2") {
        rateFlashcard("learning");
      } else if (event.key === "3") {
        rateFlashcard("mastered");
      }
    });
  }

  renderCompanySelectOptions();
  bindEvents();
  render();
})(window);
