/* ==========================================================================
   ReviseMap Main Application Controller
   ========================================================================== */

(() => {
  const STORAGE_KEYS = {
    API_KEY: "rvm_gemini_api_key",
    HISTORY: "rvm_handbook_history",
    PREFS: "rvm_user_prefs"
  };

  const SUBJECT_LABELS = {
    auto: "✨ Auto-Detect",
    "banking-awareness": "🏦 Banking & RBI",
    quant: "🧮 Quant Tricks",
    reasoning: "🧩 Reasoning & Puzzles",
    english: "📘 English & Grammar",
    computer: "💻 Computer GK",
    general: "📚 Any Subject"
  };

  const SAMPLE_LINKS = [
    "https://www.youtube.com/watch?v=aircAruvnKk",
    "https://www.youtube.com/watch?v=PHe0bXAIuk0"
  ];

  const state = {
    apiKey: "",
    model: "gemini-3.5-flash",
    modelLabel: "RVM MARK2",
    subject: "auto",
    language: "English",
    layout: "two-col",
    theme: "emerald",
    history: [],
    activeEntryId: null,
    attachedImages: [],
    isGenerating: false,
    recognition: null,
    isRecording: false
  };

  // DOM Cache
  const $ = (id) => document.getElementById(id);
  const els = {
    sidebar: $("sidebar"),
    sidebarBackdrop: $("sidebarBackdrop"),
    mobileMenuBtn: $("mobileMenuBtn"),
    collapseSidebarBtn: $("collapseSidebarBtn"),
    toggleSearchBtn: $("toggleSearchBtn"),
    sidebarSearchWrap: $("sidebarSearchWrap"),
    sidebarSearchInput: $("sidebarSearchInput"),
    newTaskBtn: $("newTaskBtn"),
    brandHomeBtn: $("brandHomeBtn"),
    sidebarSubjectSelect: $("sidebarSubjectSelect"),
    sidebarLanguageSelect: $("sidebarLanguageSelect"),
    openBatchModalBtn: $("openBatchModalBtn"),
    openBatchModalBtnPlus: $("openBatchModalBtnPlus"),
    taskList: $("taskList"),
    taskCountBadge: $("taskCountBadge"),
    openGuideBtn: $("openGuideBtn"),
    openSettingsBtn: $("openSettingsBtn"),
    openPrefsBtn: $("openPrefsBtn"),
    sidebarApiStatus: $("sidebarApiStatus"),

    bannerKeyBtn: $("bannerKeyBtn"),
    bannerKeyLabel: $("bannerKeyLabel"),
    headerKeyBtn: $("headerKeyBtn"),
    headerKeyDot: $("headerKeyDot"),
    headerKeyText: $("headerKeyText"),

    modelDropdownWrap: $("modelDropdownWrap"),
    modelSelectorBtn: $("modelSelectorBtn"),
    selectedModelLabel: $("selectedModelLabel"),
    modelDropdownMenu: $("modelDropdownMenu"),

    headerExportControls: $("headerExportControls"),
    layoutTwoColBtn: $("layoutTwoColBtn"),
    layoutOneColBtn: $("layoutOneColBtn"),
    themeSelect: $("themeSelect"),
    printPdfBtn: $("printPdfBtn"),
    downloadPdfBtn: $("downloadPdfBtn"),

    heroEmpty: $("heroEmpty"),
    howToPillBtn: $("howToPillBtn"),
    onboardingCard: $("onboardingCard"),
    closeOnboardingBtn: $("closeOnboardingBtn"),
    trySampleBtn: $("trySampleBtn"),
    gotItBtn: $("gotItBtn"),
    subjectChips: $("subjectChips"),

    generationLoader: $("generationLoader"),
    loaderTitle: $("loaderTitle"),
    loaderSubtitle: $("loaderSubtitle"),
    loaderSteps: $("loaderSteps"),

    handbookWorkspace: $("handbookWorkspace"),
    a4HandbookRoot: $("a4HandbookRoot"),
    diagramsGallery: $("diagramsGallery"),
    cheatsheetView: $("cheatsheetView"),
    quizView: $("quizView"),
    doubtMessages: $("doubtMessages"),
    doubtForm: $("doubtForm"),
    doubtInput: $("doubtInput"),
    doubtSendBtn: $("doubtSendBtn"),
    downloadHtmlBtn: $("downloadHtmlBtn"),
    copyMarkdownBtn: $("copyMarkdownBtn"),

    composerDock: $("composerDock"),
    promptInput: $("promptInput"),
    addImageBtn: $("addImageBtn"),
    imageFileInput: $("imageFileInput"),
    attachmentStrip: $("attachmentStrip"),
    activeSubjectBadge: $("activeSubjectBadge"),
    composerLanguageSelect: $("composerLanguageSelect"),
    voiceInputBtn: $("voiceInputBtn"),
    sendBtn: $("sendBtn"),

    settingsModal: $("settingsModal"),
    apiKeyInput: $("apiKeyInput"),
    toggleKeyVisibilityBtn: $("toggleKeyVisibilityBtn"),
    testApiKeyBtn: $("testApiKeyBtn"),
    keyTestStatus: $("keyTestStatus"),
    prefDefaultLayout: $("prefDefaultLayout"),
    prefDefaultTheme: $("prefDefaultTheme"),
    clearHistoryBtn: $("clearHistoryBtn"),
    saveSettingsBtn: $("saveSettingsBtn"),

    batchModal: $("batchModal"),
    batchTitleInput: $("batchTitleInput"),
    batchLinksInput: $("batchLinksInput"),
    runBatchBtn: $("runBatchBtn"),

    guideModal: $("guideModal"),
    toast: $("toast")
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function decodeEntities(str) {
    return String(str ?? "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&");
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInlineMarkdown(text) {
    let safe = escapeHtml(decodeEntities(text));
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
    return safe;
  }

  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 3400);
  }

  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
      localStorage.setItem(
        STORAGE_KEYS.PREFS,
        JSON.stringify({
          model: state.model,
          modelLabel: state.modelLabel,
          subject: state.subject,
          language: state.language,
          layout: state.layout,
          theme: state.theme
        })
      );
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history.slice(0, 30)));
    } catch (e) {
      console.warn("Storage warning:", e);
    }
  }

  function importHashKeyIfPresent() {
    if (window.location.hash && window.location.hash.includes("key=")) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const hashKey = params.get("key");
      if (hashKey && hashKey.trim().length > 10) {
        state.apiKey = hashKey.trim();
        localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
        history.replaceState(null, "", window.location.pathname + window.location.search);
        return true;
      }
    }
    return false;
  }

  function loadState() {
    // Support #key=... hash auto-import (client-side only, scrubbed immediately)
    importHashKeyIfPresent();

    state.apiKey = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
    try {
      const prefs = JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFS) || "{}");
      if (prefs.model) state.model = prefs.model;
      if (prefs.modelLabel) state.modelLabel = prefs.modelLabel;
      if (prefs.subject) state.subject = prefs.subject;
      if (prefs.language) state.language = prefs.language;
      if (prefs.layout) state.layout = prefs.layout;
      if (prefs.theme) state.theme = prefs.theme;
    } catch (_) {}

    try {
      const hist = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || "[]");
      if (Array.isArray(hist)) state.history = hist;
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Sync UI Controls with State
     ------------------------------------------------------------------------ */
  function syncKeyIndicators() {
    const hasKey = Boolean(state.apiKey && state.apiKey.trim());
    els.headerKeyDot.classList.toggle("connected", hasKey);
    els.headerKeyText.textContent = hasKey ? "API Ready" : "Add API Key";
    els.bannerKeyLabel.textContent = hasKey ? "🔑 Gemini Connected" : "🔑 Setup Gemini Key";
    els.sidebarApiStatus.textContent = hasKey ? "Connected ✓" : "Key required";
    els.apiKeyInput.value = state.apiKey;
  }

  function syncPreferencesUI() {
    document.body.setAttribute("data-theme", state.theme);
    document.body.setAttribute("data-layout", state.layout);

    els.selectedModelLabel.textContent = state.modelLabel;
    document.querySelectorAll(".model-option").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.model === state.model);
    });

    els.sidebarSubjectSelect.value = state.subject;
    els.activeSubjectBadge.textContent = SUBJECT_LABELS[state.subject] || SUBJECT_LABELS.auto;
    document.querySelectorAll("#subjectChips .chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.subject === state.subject);
    });

    els.sidebarLanguageSelect.value = state.language;
    els.composerLanguageSelect.value = state.language;

    els.layoutTwoColBtn.classList.toggle("active", state.layout === "two-col");
    els.layoutOneColBtn.classList.toggle("active", state.layout === "one-col");
    els.themeSelect.value = state.theme;
    els.prefDefaultLayout.value = state.layout;
    els.prefDefaultTheme.value = state.theme;
  }

  function updateComposerSendState() {
    const hasText = els.promptInput.value.trim().length > 0;
    const hasImages = state.attachedImages.length > 0;
    const ready = (hasText || hasImages) && !state.isGenerating;
    els.sendBtn.disabled = !ready;
    els.sendBtn.querySelector(".icon-wave").classList.toggle("hidden", ready);
    els.sendBtn.querySelector(".icon-arrow").classList.toggle("hidden", !ready);
  }

  function renderTaskList(filterText = "") {
    const query = filterText.trim().toLowerCase();
    const filtered = state.history.filter(
      (item) =>
        !query ||
        (item.handbook?.title || "").toLowerCase().includes(query) ||
        (item.handbook?.subject || "").toLowerCase().includes(query)
    );

    els.taskCountBadge.textContent = String(state.history.length);

    if (!filtered.length) {
      els.taskList.innerHTML = `
        <div class="task-entry" style="cursor:default; opacity:0.7;">
          <span class="task-entry-icon">💬</span>
          <div class="task-entry-info">
            <div class="task-entry-title">${query ? "No matching notes" : "New chat"}</div>
            <div class="task-entry-meta">${query ? "Try another keyword" : "Paste a YouTube link"}</div>
          </div>
        </div>`;
      return;
    }

    els.taskList.innerHTML = filtered
      .map((item) => {
        const active = item.id === state.activeEntryId ? "active" : "";
        const title = escapeHtml(item.handbook?.title || "Untitled Notes");
        const subj = escapeHtml(item.handbook?.subject || "Study Notes");
        return `
          <div class="task-entry ${active}" data-entry-id="${escapeHtml(item.id)}">
            <span class="task-entry-icon">📄</span>
            <div class="task-entry-info">
              <div class="task-entry-title">${title}</div>
              <div class="task-entry-meta">${subj}</div>
            </div>
            <button type="button" class="task-delete-btn" data-delete-id="${escapeHtml(item.id)}" title="Delete note">✕</button>
          </div>`;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     Render Active Handbook into All Workspace Tabs
     ------------------------------------------------------------------------ */
  function getActiveEntry() {
    return state.history.find((h) => h.id === state.activeEntryId) || null;
  }

  function switchWorkspaceTab(tabName) {
    document.querySelectorAll(".ws-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `panel-${tabName}`);
    });
  }

  function renderTableHtml(table) {
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows) || !table.rows.length) {
      return "";
    }
    const ths = table.headers.map((h) => `<th>${formatInlineMarkdown(h)}</th>`).join("");
    const trs = table.rows
      .map((row) => `<tr>${(row || []).map((cell) => `<td>${formatInlineMarkdown(cell)}</td>`).join("")}</tr>`)
      .join("");
    return `
      <div class="handbook-table-wrap">
        <table class="handbook-table">
          <thead><tr>${ths}</tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>`;
  }

  async function renderActiveHandbook() {
    const entry = getActiveEntry();
    if (!entry) {
      els.handbookWorkspace.classList.add("hidden");
      els.headerExportControls.classList.add("hidden");
      els.heroEmpty.classList.remove("hidden");
      return;
    }

    els.heroEmpty.classList.add("hidden");
    els.generationLoader.classList.add("hidden");
    els.handbookWorkspace.classList.remove("hidden");
    els.headerExportControls.classList.remove("hidden");

    const hb = entry.handbook;
    const primaryVideo = entry.videos?.[0] || null;
    const dateStr = new Date(entry.createdAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    // 1. Render Study Handbook (Print-ready A4 structure)
    const masterDiagramHtml = hb.masterDiagram?.mermaid
      ? `
      <div class="diagram-box">
        <div class="diagram-header">
          <span class="diagram-title">🗺️ ${escapeHtml(hb.masterDiagram.title || "Master Concept Flowchart")}</span>
          <span class="diagram-caption">${escapeHtml(hb.masterDiagram.caption || "Visual overview for instant recall")}</span>
        </div>
        <div class="mermaid-render-target" data-diagram="${escapeHtml(hb.masterDiagram.mermaid)}"></div>
      </div>`
      : "";

    const modulesHtml = (hb.modules || [])
      .map((mod, idx) => {
        const bullets = (mod.bullets || [])
          .map((b) => `<li>${formatInlineMarkdown(b)}</li>`)
          .join("");

        const trickHtml = mod.memoryHook
          ? `<div class="callout-box trick-box">
              <div class="callout-label">🧠 Memory Hook / Mnemonic</div>
              <div>${formatInlineMarkdown(mod.memoryHook)}</div>
            </div>`
          : "";

        const formulaHtml = mod.formulaOrRule
          ? `<div class="callout-box formula-box">
              <div class="callout-label">⚡ Formula / Shortcut / Rule</div>
              <span class="formula-code">${formatInlineMarkdown(mod.formulaOrRule)}</span>
            </div>`
          : "";

        const exampleHtml = mod.workedExample
          ? `<div class="callout-box example-box">
              <div class="callout-label">✍️ Worked Exam Example</div>
              <div>${formatInlineMarkdown(mod.workedExample)}</div>
            </div>`
          : "";

        const modDiagramHtml = mod.diagram?.mermaid
          ? `<div class="diagram-box" style="margin-top:12px; margin-bottom:4px;">
              <div class="diagram-header">
                <span class="diagram-title">📐 ${escapeHtml(mod.diagram.title || "Concept Flow")}</span>
              </div>
              <div class="mermaid-render-target" data-diagram="${escapeHtml(mod.diagram.mermaid)}"></div>
            </div>`
          : "";

        const tableHtml = renderTableHtml(mod.comparisonTable);

        return `
          <section class="module-card">
            <div class="module-head">
              <span class="module-num">${idx + 1}</span>
              <h3>${escapeHtml(mod.heading || `Topic ${idx + 1}`)}</h3>
            </div>
            <ul class="module-bullets">${bullets}</ul>
            ${trickHtml}
            ${formulaHtml}
            ${exampleHtml}
            ${tableHtml}
            ${modDiagramHtml}
          </section>`;
      })
      .join("");

    const cheatCardsHtml = (hb.cheatSheet || [])
      .map(
        (c) => `
        <div class="cheat-card">
          <strong>${escapeHtml(c.title)}</strong>
          <ul style="margin:0; padding-left:16px;">
            ${(c.points || []).map((p) => `<li>${formatInlineMarkdown(p)}</li>`).join("")}
          </ul>
        </div>`
      )
      .join("");

    const trapsHtml =
      Array.isArray(hb.examTraps) && hb.examTraps.length
        ? `<div class="traps-box">
            <h3>⚠️ Common Exam Traps to Avoid</h3>
            <ul>${hb.examTraps.map((t) => `<li>${formatInlineMarkdown(t)}</li>`).join("")}</ul>
          </div>`
        : "";

    els.a4HandbookRoot.innerHTML = `
      <header class="handbook-cover">
        <div class="cover-badges">
          <span class="cover-badge gold">${escapeHtml(hb.subject || "Study Notes")}</span>
          <span class="cover-badge">${escapeHtml(hb.examTag || "Exam Revision")}</span>
          <span class="cover-badge">⏱️ ${escapeHtml(hb.revisionMinutes || 8)} min revision</span>
          <span class="cover-badge">${escapeHtml(entry.language || "English")}</span>
        </div>
        <h1>${escapeHtml(hb.title || "Study Revision Handbook")}</h1>
        <p class="cover-subtitle">${escapeHtml(hb.subtitle || "")}</p>
        <div class="cover-meta-row">
          <span>📅 Generated ${dateStr}</span>
          <span>🤖 ${escapeHtml(entry.usedModel || state.model)}</span>
          ${
            primaryVideo
              ? `<a class="cover-video-link" href="${escapeHtml(primaryVideo.url)}" target="_blank" rel="noopener noreferrer">▶ Watch Source Lecture</a>`
              : ""
          }
        </div>
      </header>

      <section class="exec-summary-box">
        <h2>Executive Big Picture</h2>
        <p>${formatInlineMarkdown(hb.executiveSummary || "")}</p>
      </section>

      ${masterDiagramHtml}

      <div class="handbook-modules-flow">
        ${modulesHtml}
      </div>

      ${
        cheatCardsHtml
          ? `<section class="cheatsheet-section">
              <h2>⚡ 2-Minute Last-Day Cheat Sheet</h2>
              <div class="cheatsheet-grid">${cheatCardsHtml}</div>
              ${trapsHtml}
            </section>`
          : trapsHtml
      }
    `;

    // Render all Mermaid diagrams & KaTeX inside A4 Handbook
    await window.ReviseDiagrams.renderAllIn(els.a4HandbookRoot, state.theme);

    // 2. Render Visual Diagrams Gallery Tab
    const allDiagrams = [];
    if (hb.masterDiagram?.mermaid) {
      allDiagrams.push({
        title: hb.masterDiagram.title || "Master Concept Flowchart",
        mermaid: hb.masterDiagram.mermaid
      });
    }
    (hb.modules || []).forEach((m, i) => {
      if (m.diagram?.mermaid) {
        allDiagrams.push({
          title: m.diagram.title || `Module ${i + 1} Diagram`,
          mermaid: m.diagram.mermaid
        });
      }
    });

    els.diagramsGallery.innerHTML = allDiagrams.length
      ? allDiagrams
          .map(
            (d, idx) => `
          <div class="diagram-gallery-card">
            <div class="diagram-gallery-head">
              <strong>🗺️ ${escapeHtml(d.title)}</strong>
              <button type="button" class="mini-action-btn download-svg-btn" data-diag-idx="${idx}">⬇️ Download SVG</button>
            </div>
            <div class="mermaid-render-target" data-diagram="${escapeHtml(d.mermaid)}"></div>
          </div>`
          )
          .join("")
      : `<div class="diagram-gallery-card"><p>No diagrams generated for this note.</p></div>`;

    await window.ReviseDiagrams.renderAllIn(els.diagramsGallery, state.theme);

    // 3. Render Cheat Sheet Tab
    els.cheatsheetView.innerHTML = `
      <div class="cheatsheet-section" style="margin-top:0;">
        <h2>⚡ Rapid Revision Cheat Sheet &amp; Memory Hooks</h2>
        <div class="cheatsheet-grid">
          ${cheatCardsHtml}
          ${(hb.modules || [])
            .filter((m) => m.memoryHook)
            .map(
              (m) => `
              <div class="cheat-card" style="border-color:#fde68a; background:#fffbeb;">
                <strong style="color:#b45309;">🧠 ${escapeHtml(m.heading)}</strong>
                <div>${formatInlineMarkdown(m.memoryHook)}</div>
              </div>`
            )
            .join("")}
        </div>
        ${trapsHtml}
      </div>`;

    // 4. Render Quiz Tab
    renderQuiz(hb.quiz || []);

    // 5. Render Doubt Chat Tab
    renderDoubtChat(entry.chatHistory || []);
  }

  function renderQuiz(quizList) {
    if (!quizList.length) {
      els.quizView.innerHTML = `<div class="quiz-card"><p>No quiz questions generated for this note.</p></div>`;
      return;
    }

    els.quizView.innerHTML = quizList
      .map(
        (q, qIdx) => `
      <div class="quiz-card" data-q-idx="${qIdx}">
        <div class="quiz-q">Q${qIdx + 1}. ${formatInlineMarkdown(q.question)}</div>
        <div class="quiz-options">
          ${(q.options || [])
            .map(
              (opt, oIdx) => `
            <button type="button" class="quiz-opt-btn" data-q-idx="${qIdx}" data-o-idx="${oIdx}">
              ${String.fromCharCode(65 + oIdx)}. ${formatInlineMarkdown(opt)}
            </button>`
            )
            .join("")}
        </div>
        <div class="quiz-explanation hidden" id="quiz-exp-${qIdx}">
          <strong>Explanation:</strong> ${formatInlineMarkdown(q.explanation || "")}
        </div>
      </div>`
      )
      .join("");
  }

  function renderDoubtChat(chatHistory) {
    const baseHtml = `
      <div class="doubt-msg assistant">
        <div class="doubt-bubble">
          Ask any follow-up question about this lecture! For example: <em>"Explain this shortcut with 2 Banking PO numericals"</em> or <em>"Make a quick mnemonic for all terms"</em>.
        </div>
      </div>`;
    const msgsHtml = (chatHistory || [])
      .map(
        (m) => `
      <div class="doubt-msg ${m.role === "user" ? "user" : "assistant"}">
        <div class="doubt-bubble">${formatInlineMarkdown(m.text)}</div>
      </div>`
      )
      .join("");
    els.doubtMessages.innerHTML = baseHtml + msgsHtml;
    els.doubtMessages.scrollTop = els.doubtMessages.scrollHeight;
  }

  /* ------------------------------------------------------------------------
     Generation Workflow
     ------------------------------------------------------------------------ */
  function setLoaderStep(stepNum) {
    els.loaderSteps.querySelectorAll(".l-step").forEach((el) => {
      const s = Number(el.dataset.step);
      el.classList.toggle("active", s === stepNum);
      el.classList.toggle("done", s < stepNum);
    });
  }

  async function runGeneration({ promptText, overrideVideos = null, customBatchTitle = "" }) {
    if (!state.apiKey.trim()) {
      openModal(els.settingsModal);
      showToast("Please enter your Gemini API key first.");
      return;
    }

    state.isGenerating = true;
    updateComposerSendState();
    els.heroEmpty.classList.add("hidden");
    els.handbookWorkspace.classList.add("hidden");
    els.headerExportControls.classList.add("hidden");
    els.generationLoader.classList.remove("hidden");
    setLoaderStep(1);

    const stepTimer1 = setTimeout(() => setLoaderStep(2), 2500);
    const stepTimer2 = setTimeout(() => setLoaderStep(3), 6000);

    try {
      const result = await window.ReviseAPI.generateHandbook({
        apiKey: state.apiKey,
        model: state.model,
        promptText: customBatchTitle
          ? `Master Study Pack Title: ${customBatchTitle}\n${promptText}`
          : promptText,
        subject: state.subject,
        language: state.language,
        images: state.attachedImages,
        overrideVideos
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setLoaderStep(3);

      const newEntry = {
        id: `rvm-${Date.now()}`,
        createdAt: Date.now(),
        promptText,
        videos: result.videos,
        usedModel: result.usedModel,
        language: result.language,
        subject: result.subject,
        handbook: result.handbook,
        chatHistory: []
      };

      state.history.unshift(newEntry);
      state.activeEntryId = newEntry.id;
      state.attachedImages = [];
      renderAttachments();
      els.promptInput.value = "";
      updateComposerSendState();
      saveState();

      renderTaskList(els.sidebarSearchInput.value);
      switchWorkspaceTab("notes");
      await renderActiveHandbook();
      showToast("Stylish Diagram Handbook ready! Click Vector A4 PDF or Download PDF.");
    } catch (err) {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      els.generationLoader.classList.add("hidden");
      if (!getActiveEntry()) {
        els.heroEmpty.classList.remove("hidden");
      } else {
        els.handbookWorkspace.classList.remove("hidden");
        els.headerExportControls.classList.remove("hidden");
      }
      showToast(`Error: ${err.message}`);
    } finally {
      state.isGenerating = false;
      updateComposerSendState();
    }
  }

  /* ------------------------------------------------------------------------
     Attachments & Voice Input
     ------------------------------------------------------------------------ */
  function renderAttachments() {
    if (!state.attachedImages.length) {
      els.attachmentStrip.classList.add("hidden");
      els.attachmentStrip.innerHTML = "";
      return;
    }
    els.attachmentStrip.classList.remove("hidden");
    els.attachmentStrip.innerHTML = state.attachedImages
      .map(
        (img, idx) => `
      <div class="att-chip">
        <img src="${img.previewUrl}" alt="Study attachment ${idx + 1}" />
        <button type="button" class="att-remove" data-att-idx="${idx}">✕</button>
      </div>`
      )
      .join("");
  }

  function handleImageFiles(files) {
    const remaining = 4 - state.attachedImages.length;
    if (remaining <= 0) {
      showToast("Maximum 4 study images allowed per message.");
      return;
    }
    Array.from(files)
      .slice(0, remaining)
      .forEach((file) => {
        if (!file.type.startsWith("image/")) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          const base64 = dataUrl.split(",")[1] || "";
          state.attachedImages.push({
            mimeType: file.type,
            base64,
            previewUrl: dataUrl
          });
          renderAttachments();
          updateComposerSendState();
        };
        reader.readAsDataURL(file);
      });
  }

  function toggleVoiceInput() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice input is supported in Chrome / Edge browsers.");
      return;
    }
    if (state.isRecording && state.recognition) {
      state.recognition.stop();
      return;
    }
    const rec = new SpeechRec();
    rec.lang = state.language === "Hindi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.onstart = () => {
      state.isRecording = true;
      els.voiceInputBtn.classList.add("recording");
    };
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        els.promptInput.value = (els.promptInput.value + " " + transcript).trim();
        updateComposerSendState();
      }
    };
    rec.onerror = () => {
      showToast("Could not capture voice input.");
    };
    rec.onend = () => {
      state.isRecording = false;
      els.voiceInputBtn.classList.remove("recording");
    };
    state.recognition = rec;
    rec.start();
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Sidebar collapse & mobile drawer
    els.collapseSidebarBtn.addEventListener("click", () => {
      els.sidebar.classList.toggle("collapsed");
    });

    const closeMobileSidebar = () => {
      els.sidebar.classList.remove("open");
      els.sidebarBackdrop.classList.remove("open");
    };

    els.mobileMenuBtn.addEventListener("click", () => {
      els.sidebar.classList.add("open");
      els.sidebarBackdrop.classList.add("open");
    });
    els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    // Search tasks
    els.toggleSearchBtn.addEventListener("click", () => {
      els.sidebarSearchWrap.classList.toggle("hidden");
      if (!els.sidebarSearchWrap.classList.contains("hidden")) {
        els.sidebarSearchInput.focus();
      }
    });
    els.sidebarSearchInput.addEventListener("input", () => {
      renderTaskList(els.sidebarSearchInput.value);
    });

    // New task
    const resetToNewTask = (e) => {
      if (e) e.preventDefault();
      state.activeEntryId = null;
      renderTaskList(els.sidebarSearchInput.value);
      renderActiveHandbook();
      els.promptInput.focus();
      closeMobileSidebar();
    };
    els.newTaskBtn.addEventListener("click", resetToNewTask);
    els.brandHomeBtn.addEventListener("click", resetToNewTask);

    // Task selection / deletion
    els.taskList.addEventListener("click", (e) => {
      const delBtn = e.target.closest("[data-delete-id]");
      if (delBtn) {
        e.stopPropagation();
        const delId = delBtn.dataset.deleteId;
        state.history = state.history.filter((h) => h.id !== delId);
        if (state.activeEntryId === delId) {
          state.activeEntryId = state.history[0]?.id || null;
        }
        saveState();
        renderTaskList(els.sidebarSearchInput.value);
        renderActiveHandbook();
        return;
      }
      const entryEl = e.target.closest("[data-entry-id]");
      if (entryEl) {
        state.activeEntryId = entryEl.dataset.entryId;
        renderTaskList(els.sidebarSearchInput.value);
        switchWorkspaceTab("notes");
        renderActiveHandbook();
        closeMobileSidebar();
      }
    });

    // Subject & Language synchronization
    const setSubject = (subj) => {
      state.subject = subj;
      saveState();
      syncPreferencesUI();
    };
    els.sidebarSubjectSelect.addEventListener("change", (e) => setSubject(e.target.value));
    els.subjectChips.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (chip) setSubject(chip.dataset.subject);
    });

    const setLanguage = (lang) => {
      state.language = lang;
      saveState();
      syncPreferencesUI();
    };
    els.sidebarLanguageSelect.addEventListener("change", (e) => setLanguage(e.target.value));
    els.composerLanguageSelect.addEventListener("change", (e) => setLanguage(e.target.value));

    // Model dropdown
    els.modelSelectorBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      els.modelDropdownMenu.classList.toggle("hidden");
    });
    document.addEventListener("click", (e) => {
      if (!els.modelDropdownWrap.contains(e.target)) {
        els.modelDropdownMenu.classList.add("hidden");
      }
    });
    els.modelDropdownMenu.addEventListener("click", (e) => {
      const opt = e.target.closest(".model-option");
      if (!opt) return;
      state.model = opt.dataset.model;
      state.modelLabel = opt.dataset.label;
      saveState();
      syncPreferencesUI();
      els.modelDropdownMenu.classList.add("hidden");
    });

    // Layout & Theme controls
    els.layoutTwoColBtn.addEventListener("click", () => {
      state.layout = "two-col";
      saveState();
      syncPreferencesUI();
    });
    els.layoutOneColBtn.addEventListener("click", () => {
      state.layout = "one-col";
      saveState();
      syncPreferencesUI();
    });
    els.themeSelect.addEventListener("change", async (e) => {
      state.theme = e.target.value;
      saveState();
      syncPreferencesUI();
      if (getActiveEntry()) await renderActiveHandbook();
    });

    // PDF & Export buttons
    els.printPdfBtn.addEventListener("click", () => {
      const entry = getActiveEntry();
      window.RevisePDF.printVectorPdf(entry?.handbook?.title);
    });
    els.downloadPdfBtn.addEventListener("click", () => {
      const entry = getActiveEntry();
      window.RevisePDF.downloadDirectPdf(els.a4HandbookRoot, entry?.handbook?.title, showToast);
    });
    els.downloadHtmlBtn.addEventListener("click", () => {
      const entry = getActiveEntry();
      window.RevisePDF.downloadStandaloneHtml(els.a4HandbookRoot, entry?.handbook?.title);
      showToast("Standalone HTML notes downloaded.");
    });
    els.copyMarkdownBtn.addEventListener("click", async () => {
      const entry = getActiveEntry();
      const md = window.RevisePDF.handbookToMarkdown(entry?.handbook);
      try {
        await navigator.clipboard.writeText(md);
        showToast("Notes copied to clipboard!");
      } catch (_) {
        showToast("Clipboard permission denied.");
      }
    });

    // Workspace tabs
    document.querySelectorAll(".ws-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchWorkspaceTab(btn.dataset.tab));
    });

    // Download SVG from Visual Diagrams tab
    els.diagramsGallery.addEventListener("click", (e) => {
      const btn = e.target.closest(".download-svg-btn");
      if (!btn) return;
      const card = btn.closest(".diagram-gallery-card");
      const svg = card?.querySelector("svg");
      if (!svg) return;
      const xml = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `diagram_${Number(btn.dataset.diagIdx) + 1}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    // Quiz answer selection
    els.quizView.addEventListener("click", (e) => {
      const btn = e.target.closest(".quiz-opt-btn");
      if (!btn) return;
      const entry = getActiveEntry();
      const qIdx = Number(btn.dataset.qIdx);
      const oIdx = Number(btn.dataset.oIdx);
      const q = entry?.handbook?.quiz?.[qIdx];
      if (!q) return;

      const card = btn.closest(".quiz-card");
      card.querySelectorAll(".quiz-opt-btn").forEach((b, idx) => {
        b.disabled = true;
        if (idx === q.correctIndex) b.classList.add("correct");
        else if (idx === oIdx) b.classList.add("wrong");
      });
      const exp = document.getElementById(`quiz-exp-${qIdx}`);
      if (exp) exp.classList.remove("hidden");
    });

    // Follow-up Doubt Chat
    els.doubtForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const entry = getActiveEntry();
      const q = els.doubtInput.value.trim();
      if (!entry || !q) return;
      if (!state.apiKey.trim()) {
        openModal(els.settingsModal);
        return;
      }

      entry.chatHistory = entry.chatHistory || [];
      entry.chatHistory.push({ role: "user", text: q });
      els.doubtInput.value = "";
      els.doubtSendBtn.disabled = true;
      renderDoubtChat(entry.chatHistory);

      try {
        const answer = await window.ReviseAPI.askFollowUpDoubt({
          apiKey: state.apiKey,
          model: state.model,
          handbook: entry.handbook,
          videoUrl: entry.videos?.[0]?.url || null,
          chatHistory: entry.chatHistory.slice(0, -1),
          question: q
        });
        entry.chatHistory.push({ role: "assistant", text: answer });
        saveState();
        renderDoubtChat(entry.chatHistory);
      } catch (err) {
        entry.chatHistory.push({ role: "assistant", text: `Error: ${err.message}` });
        renderDoubtChat(entry.chatHistory);
      } finally {
        els.doubtSendBtn.disabled = false;
      }
    });

    // Onboarding pill & sample link
    els.howToPillBtn.addEventListener("click", () => {
      els.onboardingCard.classList.toggle("hidden");
    });
    els.closeOnboardingBtn.addEventListener("click", () => {
      els.onboardingCard.classList.add("hidden");
    });
    els.gotItBtn.addEventListener("click", () => {
      els.onboardingCard.classList.add("hidden");
      els.promptInput.focus();
    });
    els.trySampleBtn.addEventListener("click", () => {
      const sample = SAMPLE_LINKS[0];
      els.promptInput.value = sample;
      els.onboardingCard.classList.add("hidden");
      updateComposerSendState();
      els.promptInput.focus();
    });

    // Composer input, attachments, voice, send
    els.promptInput.addEventListener("input", () => {
      els.promptInput.style.height = "auto";
      els.promptInput.style.height = Math.min(els.promptInput.scrollHeight, 140) + "px";
      updateComposerSendState();
    });
    els.promptInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (!els.sendBtn.disabled) els.sendBtn.click();
      }
    });
    els.sendBtn.addEventListener("click", () => {
      const text = els.promptInput.value.trim();
      if (!text && !state.attachedImages.length) return;
      runGeneration({ promptText: text });
    });

    els.addImageBtn.addEventListener("click", () => els.imageFileInput.click());
    els.imageFileInput.addEventListener("change", (e) => {
      if (e.target.files?.length) handleImageFiles(e.target.files);
      e.target.value = "";
    });
    els.attachmentStrip.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-att-idx]");
      if (!rm) return;
      state.attachedImages.splice(Number(rm.dataset.attIdx), 1);
      renderAttachments();
      updateComposerSendState();
    });
    els.voiceInputBtn.addEventListener("click", toggleVoiceInput);

    // Modals: Settings / API Key
    const openKeyModal = () => {
      els.keyTestStatus.textContent = "";
      openModal(els.settingsModal);
    };
    els.headerKeyBtn.addEventListener("click", openKeyModal);
    els.bannerKeyBtn.addEventListener("click", openKeyModal);
    els.openSettingsBtn.addEventListener("click", openKeyModal);
    els.openPrefsBtn.addEventListener("click", openKeyModal);

    els.toggleKeyVisibilityBtn.addEventListener("click", () => {
      const isPwd = els.apiKeyInput.type === "password";
      els.apiKeyInput.type = isPwd ? "text" : "password";
      els.toggleKeyVisibilityBtn.textContent = isPwd ? "Hide" : "Show";
    });

    els.testApiKeyBtn.addEventListener("click", async () => {
      els.keyTestStatus.className = "key-test-status";
      els.keyTestStatus.textContent = "Testing...";
      const res = await window.ReviseAPI.testApiKey(els.apiKeyInput.value);
      els.keyTestStatus.classList.add(res.ok ? "ok" : "err");
      els.keyTestStatus.textContent = res.ok ? `✓ ${res.message}` : `✕ ${res.message}`;
    });

    els.saveSettingsBtn.addEventListener("click", async () => {
      state.apiKey = els.apiKeyInput.value.trim();
      state.layout = els.prefDefaultLayout.value;
      state.theme = els.prefDefaultTheme.value;
      saveState();
      syncKeyIndicators();
      syncPreferencesUI();
      closeModal(els.settingsModal);
      if (getActiveEntry()) await renderActiveHandbook();
      showToast(state.apiKey ? "API key & preferences saved locally!" : "Preferences updated.");
    });

    els.clearHistoryBtn.addEventListener("click", () => {
      state.history = [];
      state.activeEntryId = null;
      saveState();
      renderTaskList();
      renderActiveHandbook();
      closeModal(els.settingsModal);
      showToast("Saved note history cleared.");
    });

    // Modals: Batch Study Pack
    const openBatch = () => openModal(els.batchModal);
    els.openBatchModalBtn.addEventListener("click", openBatch);
    els.openBatchModalBtnPlus.addEventListener("click", openBatch);

    els.runBatchBtn.addEventListener("click", () => {
      const title = els.batchTitleInput.value.trim();
      const raw = els.batchLinksInput.value.trim();
      const videos = window.ReviseAPI.extractAllYouTubeUrls(raw);
      if (!raw) {
        showToast("Paste at least 1 YouTube link or topic.");
        return;
      }
      closeModal(els.batchModal);
      runGeneration({
        promptText: raw,
        overrideVideos: videos.length ? videos : null,
        customBatchTitle: title
      });
    });

    // Modal: Guide
    els.openGuideBtn.addEventListener("click", () => openModal(els.guideModal));

    // Close modals via close buttons, backdrop, or Escape
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });
    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal(overlay);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-overlay").forEach((m) => closeModal(m));
      }
    });

    window.addEventListener("hashchange", () => {
      if (importHashKeyIfPresent()) {
        syncKeyIndicators();
        showToast("Gemini API key imported & saved locally!");
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function init() {
    loadState();
    syncKeyIndicators();
    syncPreferencesUI();
    renderTaskList();
    updateComposerSendState();
    bindEvents();

    if (state.history.length > 0) {
      state.activeEntryId = state.history[0].id;
      renderTaskList();
      renderActiveHandbook();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
