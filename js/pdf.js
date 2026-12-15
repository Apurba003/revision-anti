/* ==========================================================================
   PDF & HTML Export Engine — Vector A4 Print + Direct .PDF Download
   ========================================================================== */

window.RevisePDF = (() => {
  function sanitizeFilename(name) {
    return (name || "ReviseMap_Notes")
      .replace(/[^a-zA-Z0-9 _-]+/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 64) || "ReviseMap_Notes";
  }

  function printVectorPdf(title) {
    const prevTitle = document.title;
    document.title = `${sanitizeFilename(title)}_ReviseMap`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 800);
  }

  /**
   * Converts an inline SVG node into a high-DPI PNG <img> so html2canvas
   * renders diagrams cleanly without foreignObject or style loss.
   */
  function svgToPngImage(svgEl) {
    return new Promise((resolve) => {
      try {
        const cloneSvg = svgEl.cloneNode(true);
        const rect = svgEl.getBoundingClientRect();
        const viewBox = svgEl.viewBox?.baseVal;
        const w = Math.max(Math.round(rect.width || viewBox?.width || 480), 240);
        const h = Math.max(Math.round(rect.height || viewBox?.height || 260), 120);

        cloneSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        cloneSvg.setAttribute("width", String(w));
        cloneSvg.setAttribute("height", String(h));

        // Remove any foreignObject or external @import rules that taint HTMLCanvasElement
        cloneSvg.querySelectorAll("foreignObject").forEach((fo) => fo.remove());
        cloneSvg.querySelectorAll("style").forEach((st) => {
          st.textContent = (st.textContent || "").replace(/@import[^;]+;/gi, "");
        });

        const xml = new XMLSerializer().serializeToString(cloneSvg);
        const base64Svg = btoa(unescape(encodeURIComponent(xml)));
        const dataUrl = `data:image/svg+xml;base64,${base64Svg}`;

        const img = new Image();
        img.onload = () => {
          try {
            const scale = 2;
            const canvas = document.createElement("canvas");
            canvas.width = w * scale;
            canvas.height = h * scale;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.scale(scale, scale);
            ctx.drawImage(img, 0, 0, w, h);

            const outImg = document.createElement("img");
            outImg.src = canvas.toDataURL("image/png");
            outImg.style.maxWidth = "100%";
            outImg.style.height = "auto";
            outImg.style.display = "block";
            outImg.style.margin = "0 auto";
            resolve(outImg);
          } catch (_) {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = dataUrl;
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function downloadDirectPdf(handbookEl, title, notify) {
    if (!handbookEl) return;
    if (!window.html2pdf) {
      if (notify) notify("PDF library still loading — opening Vector Print PDF instead.");
      printVectorPdf(title);
      return;
    }

    if (notify) notify("Preparing high-resolution A4 PDF...");

    // Create an offscreen A4 container
    const wrapper = document.createElement("div");
    wrapper.style.position = "fixed";
    wrapper.style.left = "-99999px";
    wrapper.style.top = "0";
    wrapper.style.width = "760px";
    wrapper.style.background = "#ffffff";
    wrapper.style.zIndex = "-1";

    const clone = handbookEl.cloneNode(true);
    clone.style.border = "none";
    clone.style.boxShadow = "none";
    clone.style.padding = "12px";
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    try {
      // Rasterize all Mermaid SVGs cleanly into PNGs inside the clone
      const origSvgs = handbookEl.querySelectorAll(".mermaid-render-target svg");
      const cloneTargets = clone.querySelectorAll(".mermaid-render-target");
      for (let i = 0; i < origSvgs.length && i < cloneTargets.length; i++) {
        const pngImg = await svgToPngImage(origSvgs[i]);
        if (pngImg) {
          cloneTargets[i].innerHTML = "";
          cloneTargets[i].appendChild(pngImg);
        }
      }

      const filename = `${sanitizeFilename(title)}_ReviseMap.pdf`;
      await window
        .html2pdf()
        .set({
          margin: [10, 10, 12, 10],
          filename,
          image: { type: "jpeg", quality: 0.96 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff"
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["avoid-all", "css", "legacy"] }
        })
        .from(clone)
        .save();

      if (notify) notify("PDF downloaded successfully!");
    } catch (err) {
      console.error("Direct PDF error:", err);
      if (notify) notify("Direct PDF failed — opening Vector Print dialog instead.");
      printVectorPdf(title);
    } finally {
      wrapper.remove();
    }
  }

  function downloadStandaloneHtml(handbookEl, title) {
    if (!handbookEl) return;
    const theme = document.body.getAttribute("data-theme") || "emerald";
    const layout = document.body.getAttribute("data-layout") || "two-col";
    const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${sanitizeFilename(title)} — ReviseMap Notes</title>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Outfit:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    body { font-family: "Plus Jakarta Sans", sans-serif; max-width: 960px; margin: 24px auto; padding: 0 16px; color: #111827; background: #fff; }
    .handbook-cover { background: linear-gradient(135deg, #0f3d2e, #059669); color: #fff; border-radius: 14px; padding: 22px; margin-bottom: 18px; }
    .cover-badges { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
    .cover-badge { background: rgba(255,255,255,0.2); padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .cover-badge.gold { background: #facc15; color: #111827; }
    .exec-summary-box { background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 16px; border-radius: 10px; margin-bottom: 18px; }
    .diagram-box { border: 1px solid #e5e7eb; border-radius: 12px; padding: 14px; margin-bottom: 18px; break-inside: avoid; }
    .mermaid-render-target svg { max-width: 100%; height: auto; display: block; margin: 0 auto; }
    .handbook-modules-flow { column-count: ${layout === "two-col" ? 2 : 1}; column-gap: 20px; }
    .module-card { break-inside: avoid; border: 1px solid #e5e7eb; border-radius: 12px; padding: 14px; margin-bottom: 16px; }
    .module-head { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
    .module-num { width: 24px; height: 24px; background: #0f3d2e; color: #fff; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; }
    .callout-box { border-radius: 9px; padding: 9px 12px; margin-top: 8px; font-size: 12.5px; }
    .trick-box { background: #fffbeb; border: 1px solid #fde68a; }
    .formula-box { background: #eff6ff; border: 1px solid #bfdbfe; }
    .example-box { background: #f8fafc; border: 1px solid #cbd5e1; }
    .handbook-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
    .handbook-table th { background: #0f3d2e; color: #fff; padding: 7px; text-align: left; }
    .handbook-table td { padding: 6px 7px; border-bottom: 1px solid #e5e7eb; }
    .cheatsheet-section { border: 1.5px dashed #059669; background: #ecfdf5; border-radius: 12px; padding: 14px; margin-top: 16px; break-inside: avoid; }
    .cheatsheet-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
    .cheat-card { background: #fff; border: 1px solid #a7f3d0; border-radius: 9px; padding: 10px; font-size: 12.5px; }
    .traps-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 12px; margin-top: 12px; }
    @media print { @page { size: A4; margin: 11mm; } body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body data-theme="${theme}">
  ${handbookEl.innerHTML}
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sanitizeFilename(title)}_ReviseMap.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handbookToMarkdown(handbook) {
    if (!handbook) return "";
    const lines = [];
    lines.push(`# ${handbook.title || "Study Handbook"}`);
    if (handbook.subtitle) lines.push(`*${handbook.subtitle}*`);
    lines.push("");
    if (handbook.executiveSummary) {
      lines.push("## Executive Summary");
      lines.push(handbook.executiveSummary);
      lines.push("");
    }
    if (handbook.masterDiagram?.mermaid) {
      lines.push("## Master Concept Diagram");
      lines.push("```mermaid");
      lines.push(handbook.masterDiagram.mermaid);
      lines.push("```");
      lines.push("");
    }
    (handbook.modules || []).forEach((m, idx) => {
      lines.push(`## ${idx + 1}. ${m.heading}`);
      (m.bullets || []).forEach((b) => lines.push(`- ${b}`));
      if (m.memoryHook) lines.push(`> **Memory Hook:** ${m.memoryHook}`);
      if (m.formulaOrRule) lines.push(`> **Formula / Rule:** ${m.formulaOrRule}`);
      if (m.workedExample) lines.push(`> **Worked Example:** ${m.workedExample}`);
      lines.push("");
    });
    if (Array.isArray(handbook.cheatSheet) && handbook.cheatSheet.length) {
      lines.push("## Quick Cheat Sheet");
      handbook.cheatSheet.forEach((c) => {
        lines.push(`### ${c.title}`);
        (c.points || []).forEach((p) => lines.push(`- ${p}`));
      });
    }
    return lines.join("\n");
  }

  return {
    printVectorPdf,
    downloadDirectPdf,
    downloadStandaloneHtml,
    handbookToMarkdown
  };
})();
