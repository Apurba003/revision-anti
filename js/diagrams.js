/* ==========================================================================
   Diagram Sanitizer, Mermaid SVG Renderer & KaTeX Math Helper
   ========================================================================== */

window.ReviseDiagrams = (() => {
  let initialized = false;
  let diagramCounter = 0;

  function initMermaid(theme = "emerald") {
    if (!window.mermaid) return;
    const themeMap = {
      emerald: {
        primaryColor: "#ecfdf5",
        primaryTextColor: "#064e3b",
        primaryBorderColor: "#059669",
        lineColor: "#059669",
        secondaryColor: "#eff6ff",
        tertiaryColor: "#fffbeb"
      },
      navy: {
        primaryColor: "#eff6ff",
        primaryTextColor: "#1e3a8a",
        primaryBorderColor: "#1d4ed8",
        lineColor: "#1d4ed8",
        secondaryColor: "#f8fafc",
        tertiaryColor: "#fffbeb"
      },
      amber: {
        primaryColor: "#fffbeb",
        primaryTextColor: "#78350f",
        primaryBorderColor: "#b45309",
        lineColor: "#b45309",
        secondaryColor: "#fef3c7",
        tertiaryColor: "#f3f4f6"
      },
      slate: {
        primaryColor: "#f3f4f6",
        primaryTextColor: "#111827",
        primaryBorderColor: "#374151",
        lineColor: "#374151",
        secondaryColor: "#e5e7eb",
        tertiaryColor: "#ffffff"
      }
    };

    const vars = themeMap[theme] || themeMap.emerald;

    window.mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: "base",
      themeVariables: {
        ...vars,
        fontFamily: "Plus Jakarta Sans, sans-serif",
        fontSize: "13px"
      },
      flowchart: {
        htmlLabels: false,
        useMaxWidth: true,
        curve: "basis",
        padding: 12
      }
    });
    initialized = true;
  }

  /**
   * Cleans LLM-generated Mermaid syntax so parentheses, colons, percentages,
   * and unquoted special characters do not break the Mermaid parser.
   */
  function sanitizeMermaid(raw) {
    if (!raw || typeof raw !== "string") return "";

    let code = raw
      .replace(/```mermaid/gi, "")
      .replace(/```/g, "")
      .replace(/<br\s*\/?>/gi, " - ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim();

    if (!/^(flowchart|graph|mindmap|sequenceDiagram|pie)\b/i.test(code)) {
      code = "flowchart TD\n" + code;
    }

    const lines = code.split(/\r?\n/).map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";

      // Skip header/subgraph/style/end/classDef lines
      if (/^(flowchart|graph|mindmap|sequenceDiagram|pie|subgraph|end|style|classDef|linkStyle|%%)/i.test(trimmed)) {
        return trimmed;
      }

      // Quote square-bracket labels A[...] if not already quoted
      let fixed = trimmed.replace(
        /([A-Za-z0-9_]+)\[([^\]"]+)\]/g,
        (_, id, label) => `${id}["${label.replace(/"/g, "'")}"]`
      );

      // Quote rounded-bracket labels A(...) if not already quoted and not A((...))
      fixed = fixed.replace(
        /([A-Za-z0-9_]+)\(([^()"]+)\)/g,
        (_, id, label) => `${id}("${label.replace(/"/g, "'")}")`
      );

      // Quote diamond labels A{...} if not already quoted
      fixed = fixed.replace(
        /([A-Za-z0-9_]+)\{([^{}"]+)\}/g,
        (_, id, label) => `${id}{"${label.replace(/"/g, "'")}"}`
      );

      return fixed;
    });

    return lines.filter(Boolean).join("\n");
  }

  /**
   * Builds a clean pure-SVG fallback flowchart if Mermaid fails on rare syntax edge cases.
   */
  function buildFallbackSvg(rawCode) {
    const cleanLines = (rawCode || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^(flowchart|graph|subgraph|end|style|classDef)/i.test(l));

    const labels = [];
    const seen = new Set();
    cleanLines.forEach((line) => {
      const matches = [...line.matchAll(/["\[({]([^"\])\}]{2,55})["\])}]/g)];
      matches.forEach((m) => {
        const text = m[1].trim();
        if (text && !seen.has(text)) {
          seen.add(text);
          labels.push(text);
        }
      });
    });

    const items = labels.slice(0, 6);
    if (!items.length) items.push("Core Topic Overview", "Key Rules & Concepts", "Exam Formulas & Shortcuts");

    const boxW = 300;
    const boxH = 38;
    const gap = 22;
    const totalH = items.length * boxH + (items.length - 1) * gap + 24;
    const svgW = 360;

    const nodesSvg = items
      .map((label, idx) => {
        const y = 12 + idx * (boxH + gap);
        const safe = label
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        const arrow =
          idx < items.length - 1
            ? `<line x1="${svgW / 2}" y1="${y + boxH}" x2="${svgW / 2}" y2="${y + boxH + gap - 4}" stroke="#059669" stroke-width="2" />
               <polygon points="${svgW / 2 - 5},${y + boxH + gap - 8} ${svgW / 2 + 5},${y + boxH + gap - 8} ${svgW / 2},${y + boxH + gap}" fill="#059669" />`
            : "";
        return `
          <rect x="${(svgW - boxW) / 2}" y="${y}" width="${boxW}" height="${boxH}" rx="9" fill="#ecfdf5" stroke="#059669" stroke-width="1.6" />
          <text x="${svgW / 2}" y="${y + 23}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12.5" font-weight="600" fill="#064e3b">${safe}</text>
          ${arrow}
        `;
      })
      .join("");

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${totalH}" width="${svgW}" height="${totalH}">${nodesSvg}</svg>`;
  }

  async function renderDiagram(containerEl, rawCode, theme = "emerald") {
    if (!containerEl) return;
    if (!initialized) initMermaid(theme);

    const sanitized = sanitizeMermaid(rawCode);
    if (!sanitized || !window.mermaid) {
      containerEl.innerHTML = buildFallbackSvg(rawCode);
      return;
    }

    diagramCounter += 1;
    const renderId = `rvm-diagram-${Date.now()}-${diagramCounter}`;

    try {
      const { svg } = await window.mermaid.render(renderId, sanitized);
      containerEl.innerHTML = svg;
    } catch (err) {
      console.warn("Mermaid fallback triggered:", err);
      // Clean up any stray temp element Mermaid may inject on failure
      const stray = document.getElementById(`d${renderId}`);
      if (stray) stray.remove();
      containerEl.innerHTML = buildFallbackSvg(rawCode);
    }
  }

  async function renderAllIn(rootEl, theme = "emerald") {
    initMermaid(theme);
    const targets = rootEl.querySelectorAll(".mermaid-render-target[data-diagram]");
    for (const target of targets) {
      let code = target.getAttribute("data-diagram") || "";
      // Module cards in 2-column book layout are ~350px wide; convert wide LR chains to vertical TD
      if (target.closest(".module-card")) {
        code = code.replace(/^\s*(flowchart|graph)\s+LR\b/im, "$1 TD");
      }
      await renderDiagram(target, code, theme);
    }
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(rootEl, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        console.warn("KaTeX render warning:", e);
      }
    }
  }

  return {
    initMermaid,
    sanitizeMermaid,
    renderDiagram,
    renderAllIn
  };
})();
