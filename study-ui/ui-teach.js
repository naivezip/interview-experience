(function (global) {
  "use strict";

  const PAGE_SIZE = 24;
  const resourceApi = global.STUDY_RESOURCES || {
    RESOURCE_KINDS: {},
    resolveQuestionResources: () => []
  };
  const questions = Array.isArray(global.STUDY_QUESTIONS) ? global.STUDY_QUESTIONS : [];
  const questionById = new Map(questions.map((q) => [q.id, q]));

  const uiState = {
    cardTabs: new Map(),
    detailLayout: "layered",
    filtersOpen: true,
    visibleCount: PAGE_SIZE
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
    return escapeHtml(value).replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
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

  function safeExternalUrl(url) {
    if (typeof url !== "string") return "";
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : "";
  }

  function formatResourceHost(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  function renderResourcesGrid(resources) {
    if (!resources.length) {
      return `<p class="result-count">暂无延伸学习资料。</p>`;
    }
    const kinds = resourceApi.RESOURCE_KINDS || {};
    const cards = resources
      .map((res) => {
        const meta = kinds[res.kind] || { label: "参考资料", className: "res-kind-doc" };
        const safeUrl = safeExternalUrl(res.url);
        const host = formatResourceHost(safeUrl);
        return `
          <a class="resource-card" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">
            <div class="resource-card-top">
              <span class="res-kind-badge ${escapeHtml(meta.className)}">${escapeHtml(meta.label)}</span>
              <span class="resource-host">${escapeHtml(host)}</span>
              <svg class="resource-ext-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/></svg>
            </div>
            <div class="resource-title">${escapeHtml(res.title)}</div>
            <p class="resource-why">${formatInline(res.why)}</p>
          </a>
        `;
      })
      .join("");
    return `<div class="resource-grid">${cards}</div>`;
  }

  function buildLayeredDetailHtml(q) {
    const ans = q.answer || {};
    const kp = q.knowledgePoints || {};
    const resources = resourceApi.resolveQuestionResources(q);
    const isAllMode = uiState.detailLayout === "all";
    const activeTab = isAllMode ? "all" : (uiState.cardTabs.get(q.id) || "teach");

    const teachHtml = `
      <section class="teach-layer" aria-label="面试直答与机制拆解">
        ${
          kp.summary
            ? `<div class="teach-essence"><div class="teach-essence-label">一句话本质</div><p>${formatInline(kp.summary)}</p></div>`
            : ""
        }
        ${ans.directAnswer ? `<p class="answer-direct">${formatInline(ans.directAnswer)}</p>` : ""}
        ${
          Array.isArray(ans.steps) && ans.steps.length
            ? `<div class="teach-block"><h4 class="kp-block-title">执行路径与分步拆解</h4><ol class="answer-steps">${ans.steps.map((s) => `<li>${formatStepText(s)}</li>`).join("")}</ol></div>`
            : ""
        }
        ${
          ans.example
            ? `<div class="answer-example"><div class="answer-example-label">工程案例与实战量化</div><p>${formatInline(ans.example)}</p></div>`
            : ""
        }
        ${
          kp.codeOrDiagram && String(kp.codeOrDiagram).trim()
            ? `<section class="kp-code-wrap"><div class="kp-code-header"><span>代码 / 架构图 / 公式</span><button class="copy-code-btn" type="button" data-action="copy-code" data-id="${escapeHtml(q.id)}">复制</button></div><pre class="kp-code-pre"><code>${escapeHtml(kp.codeOrDiagram)}</code></pre></section>`
            : ""
        }
      </section>
    `;

    const deepParts = [];
    if (Array.isArray(kp.keyPoints) && kp.keyPoints.length) {
      deepParts.push(`<section class="deep-block"><h4 class="kp-block-title">核心知识与原理</h4><ul class="kp-list">${kp.keyPoints.map((pt) => `<li>${formatInline(pt)}</li>`).join("")}</ul></section>`);
    }
    if (Array.isArray(kp.followUps) && kp.followUps.length) {
      deepParts.push(`<section class="deep-block kp-followups"><h4 class="kp-block-title">高频追问与应对</h4><ul class="kp-list">${kp.followUps.map((pt) => `<li>${formatInline(pt)}</li>`).join("")}</ul></section>`);
    }
    if (Array.isArray(kp.pitfalls) && kp.pitfalls.length) {
      deepParts.push(`<section class="deep-block kp-pitfalls"><h4 class="kp-block-title">真实凉经与避坑指南</h4><ul class="kp-list">${kp.pitfalls.map((pt) => `<li>${formatInline(pt)}</li>`).join("")}</ul></section>`);
    }
    const deepHtml = `<section class="deep-layer" aria-label="原理追问与避坑">${deepParts.join("")}</section>`;

    const resourcesHtml = `
      <section class="resources-layer" aria-label="延伸学习资料">
        <div class="resources-intro">精选一手官方文档、经典论文与权威教材，方便面试后系统补齐底层原理。</div>
        ${renderResourcesGrid(resources)}
      </section>
    `;

    let bodyHtml = teachHtml;
    if (activeTab === "all") {
      bodyHtml = `
        ${teachHtml}
        <div class="study-section-divider"><span>原理、追问与避坑</span></div>
        ${deepHtml}
        <div class="study-section-divider"><span>延伸学习资料 (${resources.length})</span></div>
        ${resourcesHtml}
      `;
    } else if (activeTab === "deep") {
      bodyHtml = deepHtml;
    } else if (activeTab === "resources") {
      bodyHtml = resourcesHtml;
    }

    return `
      <div class="detail-toolbar">
        <div class="detail-tabs" role="tablist" aria-label="精讲层次">
          <button class="detail-tab ${activeTab === "teach" ? "active" : ""}" type="button" role="tab"
            aria-selected="${activeTab === "teach"}" data-teach-action="set-tab" data-id="${escapeHtml(q.id)}" data-tab="teach">
            直答与拆解
          </button>
          <button class="detail-tab ${activeTab === "deep" ? "active" : ""}" type="button" role="tab"
            aria-selected="${activeTab === "deep"}" data-teach-action="set-tab" data-id="${escapeHtml(q.id)}" data-tab="deep">
            原理与避坑
          </button>
          <button class="detail-tab ${activeTab === "resources" ? "active" : ""}" type="button" role="tab"
            aria-selected="${activeTab === "resources"}" data-teach-action="set-tab" data-id="${escapeHtml(q.id)}" data-tab="resources">
            延伸资料 <span class="detail-tab-count">${resources.length}</span>
          </button>
        </div>
        <div class="detail-toolbar-actions">
          <button class="detail-util-btn ${isAllMode ? "is-active" : ""}" type="button" data-teach-action="toggle-layout">
            ${isAllMode ? "切回分层" : "展开全览"}
          </button>
          <button class="copy-answer-btn" type="button" data-action="copy-answer" data-id="${escapeHtml(q.id)}">复制回答</button>
        </div>
      </div>
      <div class="detail-body">${bodyHtml}</div>
    `;
  }

  function resolvePanelQuestionId(panel) {
    const card = panel.closest("[data-question-id]");
    if (card && card.dataset.questionId) return card.dataset.questionId;
    const copyBtn = panel.querySelector("[data-action='copy-answer'][data-id]");
    if (copyBtn && copyBtn.dataset.id) return copyBtn.dataset.id;
    return "";
  }

  function enhanceDetailPanels(root) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    const panels = root.querySelectorAll(".study-detail-panel");
    for (const panel of panels) {
      const qId = resolvePanelQuestionId(panel);
      const q = questionById.get(qId);
      if (!q) continue;
      panel.classList.add("teach-enhanced");
      panel.dataset.teachQuestionId = q.id;
      panel.innerHTML = buildLayeredDetailHtml(q);
    }
  }

  function applyPagination(mainEl) {
    if (!mainEl || typeof mainEl.querySelector !== "function") return;
    const cardList = mainEl.querySelector(".card-list");
    if (!cardList) return;
    const cards = Array.from(cardList.querySelectorAll(":scope > .q-card"));
    if (!cards.length) return;

    const total = cards.length;
    const limit = Math.min(uiState.visibleCount, total);
    cards.forEach((card, idx) => {
      card.classList.toggle("is-paginated-hidden", idx >= limit);
    });

    const existingBar = mainEl.querySelector(".load-more-bar");
    if (existingBar) existingBar.remove();

    const remaining = total - limit;
    if (remaining > 0) {
      const bar = document.createElement("div");
      bar.className = "load-more-bar";
      bar.innerHTML = `
        <span class="load-more-meta">已显示 ${limit} / ${total} 道题</span>
        <div class="load-more-actions">
          <button class="btn btn-subtle btn-sm" type="button" data-teach-action="load-more">
            再加载 ${Math.min(PAGE_SIZE, remaining)} 道题
          </button>
          <button class="btn btn-ghost btn-sm" type="button" data-teach-action="show-all">
            显示全部 (${total})
          </button>
        </div>
      `;
      mainEl.appendChild(bar);
    }
  }

  function syncFilterBar() {
    const filterBar = document.getElementById("filter-bar");
    const toggleBtn = document.getElementById("btn-toggle-filters");
    const badge = document.getElementById("active-filter-badge");
    if (!filterBar || !toggleBtn) return;

    filterBar.hidden = !uiState.filtersOpen;
    toggleBtn.setAttribute("aria-expanded", String(uiState.filtersOpen));

    let activeCount = 0;
    const diffSelect = document.getElementById("difficulty-select");
    const companySelect = document.getElementById("company-select");
    if (diffSelect && diffSelect.value && diffSelect.value !== "all") activeCount += 1;
    if (companySelect && companySelect.value && companySelect.value !== "all") activeCount += 1;

    for (const groupId of ["source-pills", "track-pills", "mastery-pills"]) {
      const grp = document.getElementById(groupId);
      if (!grp) continue;
      const activePill = grp.querySelector(".pill-btn.active");
      if (activePill) {
        const val =
          activePill.dataset.source ||
          activePill.dataset.track ||
          activePill.dataset.mastery ||
          "all";
        if (val !== "all") activeCount += 1;
      }
    }

    toggleBtn.classList.toggle("is-active", uiState.filtersOpen || activeCount > 0);
    if (badge) {
      badge.hidden = activeCount === 0;
      badge.textContent = String(activeCount);
    }
  }

  function enhanceAll() {
    const mainEl = document.getElementById("main-content");
    const drawerEl = document.getElementById("drawer-content");
    enhanceDetailPanels(mainEl);
    enhanceDetailPanels(drawerEl);
    applyPagination(mainEl);
    syncFilterBar();
  }

  function init() {
    const mainEl = document.getElementById("main-content");
    const drawerEl = document.getElementById("drawer-content");
    const filterBar = document.getElementById("filter-bar");
    const toggleBtn = document.getElementById("btn-toggle-filters");

    let syncing = false;
    const runEnhancement = () => {
      if (syncing) return;
      syncing = true;
      try {
        enhanceAll();
      } finally {
        syncing = false;
      }
    };

    if (typeof global.MutationObserver === "function") {
      const observer = new global.MutationObserver(() => runEnhancement());
      if (mainEl) observer.observe(mainEl, { childList: true });
      if (drawerEl) observer.observe(drawerEl, { childList: true });
      if (filterBar) observer.observe(filterBar, { childList: true, subtree: true });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        uiState.filtersOpen = !uiState.filtersOpen;
        syncFilterBar();
      });
    }

    document.addEventListener("click", (event) => {
      const target = event.target && typeof event.target.closest === "function"
        ? event.target.closest("[data-teach-action]")
        : null;
      if (!target) return;

      const action = target.dataset.teachAction;
      if (action === "set-tab") {
        const id = target.dataset.id;
        const tab = target.dataset.tab;
        if (id && tab) {
          uiState.detailLayout = "layered";
          uiState.cardTabs.set(id, tab);
          runEnhancement();
        }
      } else if (action === "toggle-layout") {
        uiState.detailLayout = uiState.detailLayout === "all" ? "layered" : "all";
        runEnhancement();
      } else if (action === "load-more") {
        uiState.visibleCount += PAGE_SIZE;
        applyPagination(document.getElementById("main-content"));
      } else if (action === "show-all") {
        uiState.visibleCount = questions.length;
        applyPagination(document.getElementById("main-content"));
      }
    });

    const resetOnFilterEvents = (event) => {
      const target = event.target && typeof event.target.closest === "function"
        ? event.target.closest("[data-action]")
        : null;
      if (!target) return;
      const act = target.dataset.action;
      if (
        act === "select-topic" ||
        act === "set-source" ||
        act === "set-track" ||
        act === "set-mastery-filter" ||
        act === "select-company" ||
        act === "clear-filters"
      ) {
        uiState.visibleCount = PAGE_SIZE;
      }
    };
    document.addEventListener("click", resetOnFilterEvents);

    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        uiState.visibleCount = PAGE_SIZE;
      });
    }

    runEnhancement();
  }

  global.STUDY_TEACH_UI = {
    PAGE_SIZE,
    buildLayeredDetailHtml,
    enhanceAll,
    uiState
  };

  init();
})(typeof window !== "undefined" ? window : globalThis);
