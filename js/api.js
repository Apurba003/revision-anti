/* ==========================================================================
   Gemini API Client — Native YouTube Video Understanding + Study Handbook
   ========================================================================== */

window.ReviseAPI = (() => {
  const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

  const SUBJECT_PROMPTS = {
    auto: "Auto-detect the subject from the lecture/input. If it relates to Banking/SSC/Competitive exams, emphasize formulas, shortcuts, RBI/financial rules, and memory mnemonics.",
    "banking-awareness":
      "Subject Focus: Banking Awareness, Economy & RBI (IBPS/SBI/RBI Grade B). Highlight acts, committees, repo/CRR/SLR mechanisms, Basel norms, financial inclusion schemes, dates, limits, and comparison tables.",
    quant:
      "Subject Focus: Quantitative Aptitude (Banking/Competitive Exams). Emphasize core formulas, speed-math ratio/percentage shortcuts, step-by-step worked numericals, and common calculation traps.",
    reasoning:
      "Subject Focus: Logical Reasoning & Puzzles (Banking/SSC). Emphasize syllogism/inequality rules, seating/blood-relation step trees (use Mermaid flowcharts), shortcut patterns, and worked examples.",
    english:
      "Subject Focus: English Grammar, Vocabulary & Comprehension (Banking Exams). Emphasize grammar rules, error-spotting exceptions, root-word/mnemonic memory hooks, tone indicators, and solved sentence examples.",
    computer:
      "Subject Focus: Computer Awareness (IBPS RRB/PO). Emphasize OSI layers, DBMS, networking protocols, memory hierarchy, shortcut keys, and comparison tables.",
    general:
      "Subject Focus: General Academic / Technical Lecture. Break concepts down clearly with visual diagrams, real-world analogies, memory hooks, and key takeaways."
  };

  function extractYouTubeId(url) {
    if (!url || typeof url !== "string") return null;
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([A-Za-z0-9_-]{11})/,
      /youtu\.be\/([A-Za-z0-9_-]{11})/
    ];
    for (const re of patterns) {
      const m = url.match(re);
      if (m && m[1]) return m[1];
    }
    return null;
  }

  function extractAllYouTubeUrls(text) {
    if (!text) return [];
    const urlRegex = /https?:\/\/[^\s"'<>]+/g;
    const matches = text.match(urlRegex) || [];
    const seen = new Set();
    const cleanUrls = [];
    for (const raw of matches) {
      const id = extractYouTubeId(raw);
      if (id && !seen.has(id)) {
        seen.add(id);
        cleanUrls.push({
          id,
          url: `https://www.youtube.com/watch?v=${id}`,
          thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
        });
      }
    }
    return cleanUrls;
  }

  async function testApiKey(apiKey) {
    const cleanKey = (apiKey || "").trim();
    if (!cleanKey) {
      return { ok: false, message: "Please paste a Gemini API key." };
    }
    try {
      const res = await fetch(`${BASE_URL}?key=${encodeURIComponent(cleanKey)}`);
      const data = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          message: data?.error?.message || `HTTP ${res.status}`
        };
      }
      const count = Array.isArray(data.models) ? data.models.length : 0;
      return { ok: true, message: `Connected (${count} models ready)` };
    } catch (err) {
      return { ok: false, message: err.message || "Network error" };
    }
  }

  function buildHandbookPrompt({ userText, subject, language, videoCount }) {
    const subjectInstruction = SUBJECT_PROMPTS[subject] || SUBJECT_PROMPTS.auto;
    const langInstruction =
      language === "Hindi"
        ? "Write explanations and bullet points in clean, natural Hindi (Devanagari) while keeping key technical/banking terms in English brackets for clarity."
        : language === "Hinglish"
          ? "Write explanations in easy-to-remember Hinglish (clear English keywords + simple Hindi connectors) ideal for Indian Banking/competitive exam revision."
          : "Write ALL notes, headings, diagrams, memory tricks, and explanations in crisp, simple, easy-to-remember English ideal for fast revision.";

    return `You are ReviseMap Pro, an elite exam-notes designer who transforms YouTube lectures and study inputs into stylish, visual, easy-to-remember A4 Study Handbooks.

${subjectInstruction}
${langInstruction}
${videoCount > 1 ? `Note: ${videoCount} related videos are attached. Merge all of them cohesively into one unified master revision handbook.` : ""}

User Input / Additional Instructions:
${userText ? userText : "Generate complete, exam-ready structured revision notes with visual diagrams from the attached video/images."}

STRICT OUTPUT RULES:
1. Return ONLY a valid JSON object matching the exact schema below. Do NOT wrap in markdown code fences.
2. Make notes deeply memorable: bold key terms using **term** inside strings, add creative Memory Hooks / Mnemonics, include step-by-step worked examples whenever the lecture solves questions, and include comparison tables where multiple concepts/types are contrasted.
3. Include a rich Master Mermaid Diagram ("masterDiagram") AND at least 1-2 section Mermaid diagrams inside key modules ("diagram") so the handbook has multiple visual diagrams.
4. MERMAID SYNTAX SAFETY:
   - Always start diagrams with "flowchart TD" (prefer vertical TD for crisp readability in 2-column A4 pages).
   - Always quote EVERY node label in double quotes, e.g. A["Repo Rate: RBI lends to Banks"] --> B["Liquidity Decreases"].
   - NEVER use unquoted parentheses, colons, HTML tags like <br>, or HTML entities like &lt;. Keep node labels concise (under 42 chars).

REQUIRED JSON SCHEMA:
{
  "title": "Clear, Stylish Handbook Title",
  "subtitle": "1-line scope summary",
  "subject": "Detected or Selected Subject (e.g., Banking Awareness / Quantitative Aptitude)",
  "examTag": "e.g., IBPS PO / SBI PO / RBI / General Revision",
  "revisionMinutes": 8,
  "executiveSummary": "3-4 crisp sentences summarizing the core big picture of the lecture.",
  "masterDiagram": {
    "title": "Master Concept Flowchart",
    "caption": "Big-picture visual map of the entire topic",
    "mermaid": "flowchart TD\\n  A[\\"Core Concept\\"] --> B[\\"Branch 1\\"]\\n  A --> C[\\"Branch 2\\"]"
  },
  "modules": [
    {
      "heading": "Topic 1: Clear Section Heading",
      "bullets": [
        "**Key Concept**: Clear, memorable explanation in simple language.",
        "**Important Rule**: Concise fact or step."
      ],
      "memoryHook": "Short mnemonic, acronym, or visualization trick to never forget this topic.",
      "formulaOrRule": "Key formula, RBI rate rule, grammar structure, or shortcut (empty string if not applicable).",
      "workedExample": "Step-by-step solved example from the lecture (empty string if purely conceptual).",
      "diagram": {
        "title": "Optional Visual Diagram Title",
        "mermaid": "flowchart LR\\n  X[\\"Step 1\\"] --> Y[\\"Step 2\\"]"
      },
      "comparisonTable": {
        "headers": ["Column 1", "Column 2", "Column 3"],
        "rows": [["Val 1", "Val 2", "Val 3"]]
      }
    }
  ],
  "cheatSheet": [
    {
      "title": "Rapid Fact / Formula Group",
      "points": ["Short 1-line point 1", "Short 1-line point 2"]
    }
  ],
  "examTraps": [
    "Common mistake or tricky exam twist students fall for."
  ],
  "quiz": [
    {
      "question": "Exam-level MCQ question based on the lecture",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why this option is right in 1-2 sentences."
    }
  ]
}

Generate 4 to 7 comprehensive modules, 3 to 4 cheatSheet cards, 3 examTraps, and 5 quiz questions. Keep comparisonTable or diagram null/omitted on modules where not needed, but include at least 2 diagrams total (1 masterDiagram + at least 1 module diagram) and at least 1 comparisonTable.`;
  }

  function safeParseJson(rawText) {
    if (!rawText) throw new Error("Empty response from Gemini API.");
    let cleaned = rawText.trim();
    cleaned = cleaned.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/, "").trim();

    try {
      return JSON.parse(cleaned);
    } catch (_) {
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      if (start !== -1 && end > start) {
        const slice = cleaned.slice(start, end + 1);
        return JSON.parse(slice);
      }
      throw new Error("Could not parse structured notes JSON from Gemini.");
    }
  }

  async function callGemini({ apiKey, model, parts, responseMimeType = "application/json", temperature = 0.3 }) {
    const endpoint = `${BASE_URL}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const body = {
      contents: [{ parts }],
      generationConfig: {
        temperature,
        maxOutputTokens: 8192
      }
    };
    if (responseMimeType) {
      body.generationConfig.responseMimeType = responseMimeType;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = payload?.error?.message || `API request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }

    const candidate = payload?.candidates?.[0];
    const text = candidate?.content?.parts?.map((p) => p.text || "").join("") || "";
    if (!text) {
      const reason = candidate?.finishReason || "UNKNOWN";
      throw new Error(`Gemini returned empty output (reason: ${reason}).`);
    }
    return text;
  }

  async function generateHandbook({
    apiKey,
    model = "gemini-3.5-flash",
    promptText = "",
    subject = "auto",
    language = "English",
    images = [],
    overrideVideos = null
  }) {
    const videos = overrideVideos || extractAllYouTubeUrls(promptText);
    const parts = [];

    // Attach up to 4 YouTube URLs directly via fileData
    const selectedVideos = videos.slice(0, 4);
    for (const v of selectedVideos) {
      parts.push({
        fileData: {
          fileUri: v.url
        }
      });
    }

    // Attach up to 4 study images
    for (const img of (images || []).slice(0, 4)) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.base64
        }
      });
    }

    // Add structured prompt
    parts.push({
      text: buildHandbookPrompt({
        userText: promptText,
        subject,
        language,
        videoCount: selectedVideos.length
      })
    });

    let rawJsonText;
    let usedModel = model;
    try {
      rawJsonText = await callGemini({ apiKey, model, parts });
    } catch (err) {
      // Automatic fallback if selected preview/pro model is busy or unavailable
      if (model !== "gemini-3.5-flash" && (err.status === 404 || err.status === 429 || err.status === 503)) {
        usedModel = "gemini-3.5-flash";
        rawJsonText = await callGemini({ apiKey, model: usedModel, parts });
      } else {
        throw err;
      }
    }

    const parsed = safeParseJson(rawJsonText);
    return {
      handbook: parsed,
      videos: selectedVideos,
      usedModel,
      language,
      subject
    };
  }

  async function askFollowUpDoubt({ apiKey, model = "gemini-3.5-flash", handbook, videoUrl, chatHistory, question }) {
    const contextSummary = JSON.stringify({
      title: handbook.title,
      subject: handbook.subject,
      summary: handbook.executiveSummary,
      modules: (handbook.modules || []).map((m) => ({
        heading: m.heading,
        bullets: m.bullets,
        formulaOrRule: m.formulaOrRule,
        memoryHook: m.memoryHook
      }))
    });

    const parts = [];
    if (videoUrl) {
      parts.push({ fileData: { fileUri: videoUrl } });
    }

    const historyText = (chatHistory || [])
      .slice(-6)
      .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.text}`)
      .join("\n");

    parts.push({
      text: `You are a helpful Banking & Exam Study Tutor. Answer the student's follow-up doubt concisely, clearly, and in easy English using bullet points, tricks, or worked steps where helpful.

Lecture Notes Context:
${contextSummary}

Recent Conversation:
${historyText}

Student Question: ${question}`
    });

    return await callGemini({
      apiKey,
      model,
      parts,
      responseMimeType: null,
      temperature: 0.4
    });
  }

  return {
    extractYouTubeId,
    extractAllYouTubeUrls,
    testApiKey,
    generateHandbook,
    askFollowUpDoubt
  };
})();
