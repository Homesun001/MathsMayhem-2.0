import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { renderKatexHtml } from '../components/MathKatex';
import {
  CATEGORY_LABELS,
  getFormulaCoverageSummary,
  getResolvedFormulaCatalog,
  HANDBOOK_STATUS_META,
  HANDBOOK_SUPPLEMENT_GROUPS,
  type FormulaEntry,
  type ResolvedTopicFormulas,
} from '../data/formulaData';
import { LOGO_BANNER_DARK_URL, VTU_MODULES } from '../data/vtuData';

export interface PdfExportOptions {
  moduleId?: string | null; // null/undefined => complete formula book
  includeSupplements?: boolean;
  onProgress?: (current: number, total: number, stage: string) => void;
}

const A4_PX_W = 794; // 210mm at 96dpi
const A4_PX_H = 1123; // 297mm at 96dpi
const PAGE_BODY_MAX_H = 955; // space between header & footer

function escHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchAsDataUrl(url: string, mime = 'font/woff2'): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Asset fetch failed: ${res.status}`);
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

async function collectKatexCss(): Promise<string> {
  const collected: string[] = [];
  const baseFallback = window.location.href;
  const fontUrlSet = new Set<string>();
  const rawRules: string[] = [];

  for (let i = 0; i < document.styleSheets.length; i++) {
    const sheet = document.styleSheets[i];
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    const sheetBase = sheet.href || baseFallback;
    for (let j = 0; j < rules.length; j++) {
      const rule = rules[j];
      const text = rule.cssText;
      const isKatexFont = rule instanceof CSSFontFaceRule && /KaTeX/i.test(text);
      const isKatexRule = text.includes('.katex');
      if (!isKatexFont && !isKatexRule) continue;

      const resolved = text.replace(/url\((['"]?)([^)'"]+)\1\)/g, (_m, _q, rawUrl: string) => {
        if (rawUrl.startsWith('data:')) return `url("${rawUrl}")`;
        let absUrl = rawUrl;
        if (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://')) {
          try {
            absUrl = new URL(rawUrl, sheetBase).href;
          } catch {
            absUrl = rawUrl;
          }
        }
        if (isKatexFont && absUrl.includes('.woff2')) {
          fontUrlSet.add(absUrl);
        }
        return `url("${absUrl}")`;
      });
      rawRules.push(resolved);
    }
  }

  // Inline .woff2 KaTeX fonts as data URLs so SVG <foreignObject> renders every math glyph cleanly
  const dataUrlMap = new Map<string, string>();
  await Promise.all(
    Array.from(fontUrlSet).map(async (u) => {
      try {
        dataUrlMap.set(u, await fetchAsDataUrl(u));
      } catch {
        // leave URL as-is if fetch fails
      }
    })
  );

  for (const r of rawRules) {
    let out = r;
    dataUrlMap.forEach((dataUrl, origUrl) => {
      if (out.includes(origUrl)) {
        out = out.split(origUrl).join(dataUrl);
      }
    });
    collected.push(out);
  }
  return collected.join('\n');
}

function buildFormulaCardHtml(f: FormulaEntry): string {
  const mathHtml = renderKatexHtml(f.latex, true);
  const catLabel = CATEGORY_LABELS[f.category];
  return `
    <div class="f-card">
      <div class="f-head">
        <span class="f-name">${escHtml(f.name)}</span>
        <span class="f-badges">
          <span class="f-cat">${escHtml(catLabel)}</span>
          ${f.handbookRef ? `<span class="f-ref">${escHtml(f.handbookRef)}</span>` : ''}
        </span>
      </div>
      <div class="f-math">${mathHtml}</div>
      <div class="f-meta">
        <div><strong>Symbols:</strong> ${escHtml(f.variables)}</div>
        ${f.conditions ? `<div class="f-cond"><strong>Conditions:</strong> ${escHtml(f.conditions)}</div>` : ''}
        ${f.example ? `<div class="f-ex"><strong>Example:</strong> ${escHtml(f.example)}</div>` : ''}
      </div>
    </div>
  `;
}

function buildTopicHeaderHtml(item: ResolvedTopicFormulas): string {
  const statusInfo = HANDBOOK_STATUS_META[item.handbookStatus];
  return `
    <div class="t-header">
      <div class="t-header-top">
        <span class="t-mod-tag">Module ${item.moduleNumber}</span>
        <span class="t-status t-status-${item.handbookStatus}">${escHtml(statusInfo.badge)} · ${escHtml(item.handbookPages)}</span>
      </div>
      <div class="t-title">${escHtml(item.topic.title)}</div>
      <div class="t-note">${escHtml(item.comparisonNote)}</div>
    </div>
  `;
}

function buildModuleBannerHtml(modNum: number, modTitle: string, topicCount: number): string {
  return `
    <div class="m-banner">
      <div class="m-eyebrow">VTU 1BMATS101 · MODULE ${modNum}</div>
      <div class="m-title">${escHtml(modTitle)}</div>
      <div class="m-sub">${topicCount} ${topicCount === 1 ? 'topic' : 'topics'} · Verified Definitions, Identities, Theorems &amp; Conditions</div>
    </div>
  `;
}

interface ContentBlock {
  kind: 'module' | 'topic' | 'formula' | 'supplement-head';
  moduleNumber?: number;
  moduleTitle?: string;
  topicTitle?: string;
  handbookBadge?: string;
  html: string;
}

export async function downloadFormulaBookPdf(options: PdfExportOptions = {}): Promise<void> {
  const { moduleId = null, includeSupplements = true, onProgress } = options;
  const catalog = getResolvedFormulaCatalog();
  const coverage = getFormulaCoverageSummary();

  const targetTopics = moduleId
    ? catalog.filter((t) => t.module.id === moduleId)
    : catalog;

  if (!targetTopics.length) {
    throw new Error('No formulas found for the selected module.');
  }

  const isCompleteBook = !moduleId;
  const singleModIdx = moduleId ? VTU_MODULES.findIndex((m) => m.id === moduleId) : -1;
  const singleMod = singleModIdx >= 0 ? VTU_MODULES[singleModIdx] : null;
  const docTitle = isCompleteBook
    ? 'Complete Formula Book'
    : `Module ${singleModIdx + 1}: ${singleMod?.name.split(':')[1]?.trim() ?? singleMod?.name ?? ''}`;

  onProgress?.(0, 1, 'Preparing KaTeX equations & A4 layout...');

  const katexCss = await collectKatexCss();
  let coverLogoDataUrl = '';
  try {
    coverLogoDataUrl = await fetchAsDataUrl(LOGO_BANNER_DARK_URL, 'image/png');
  } catch {
    coverLogoDataUrl = '';
  }
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = `${A4_PX_W}px`;
  iframe.style.height = `${A4_PX_H}px`;
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error('Unable to initialize PDF render frame.');

    const baseStyles = `
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        background: #F6F0E7;
        color: #2A191E;
        font-family: system-ui, -apple-system, 'Segoe UI', Arial, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      .measure-stage {
        width: 714px;
        padding: 0;
      }
      .pdf-page {
        width: ${A4_PX_W}px;
        height: ${A4_PX_H}px;
        background: #F6F0E7;
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      /* Cover Page */
      .pdf-page.cover-page {
        background: #482B34 !important;
        color: #F6F0E7;
        padding: 56px 54px;
        justify-content: space-between;
      }
      .cover-logo {
        height: 82px;
        width: auto;
        display: block;
        margin-bottom: 22px;
      }
      .cover-top-rule {
        height: 4px;
        width: 96px;
        background: #B28A52;
        margin-bottom: 18px;
      }
      .cover-brand {
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #B28A52;
      }
      .cover-title {
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 40px;
        font-weight: 700;
        line-height: 1.16;
        margin: 18px 0 14px;
        color: #F6F0E7;
      }
      .cover-sub {
        font-size: 16px;
        line-height: 1.55;
        color: #E9D9D5;
        max-width: 560px;
      }
      .cover-card {
        background: #361F27;
        border: 1px solid rgba(178, 138, 82, 0.42);
        border-radius: 12px;
        padding: 24px 26px;
        margin-top: 32px;
      }
      .cover-card-title {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: #B28A52;
        margin-bottom: 14px;
      }
      .cover-stats {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 12px;
      }
      .cover-stat {
        background: rgba(246, 240, 231, 0.06);
        border: 1px solid rgba(233, 217, 213, 0.16);
        border-radius: 8px;
        padding: 12px;
      }
      .cover-stat strong {
        display: block;
        font-size: 22px;
        color: #F6F0E7;
      }
      .cover-stat span {
        display: block;
        font-size: 11px;
        color: #E9D9D5;
        margin-top: 2px;
      }
      .cover-modules {
        margin-top: 24px;
        display: grid;
        grid-template-columns: 1fr;
        gap: 8px;
      }
      .cover-mod-row {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        padding: 8px 12px;
        border-radius: 6px;
        background: rgba(246, 240, 231, 0.05);
        border-left: 3px solid #B28A52;
        color: #F6F0E7;
      }
      .cover-mod-row span { color: #E9D9D5; font-size: 12px; }
      .cover-footer {
        border-top: 1px solid rgba(233, 217, 213, 0.22);
        padding-top: 16px;
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        color: #E9D9D5;
      }

      /* Inner Page Chrome */
      .page-header {
        height: 52px;
        padding: 16px 40px 8px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1.5px solid #D4B9B4;
        background: #F6F0E7;
        font-size: 11px;
        font-weight: 600;
        color: #713C46;
      }
      .page-header-right { color: #684F56; font-weight: 500; }
      .page-body {
        flex: 1;
        padding: 18px 40px 14px;
        overflow: hidden;
      }
      .page-footer {
        height: 44px;
        padding: 8px 40px 14px;
        border-top: 1px solid #E2D5CE;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        color: #684F56;
        background: #F6F0E7;
      }

      /* TOC */
      .toc-title {
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 24px;
        font-weight: 700;
        color: #482B34;
        margin: 0 0 6px;
      }
      .toc-sub {
        font-size: 12.5px;
        color: #684F56;
        margin: 0 0 16px;
      }
      .toc-list { display: flex; flex-direction: column; gap: 6px; }
      .toc-mod {
        font-size: 12px;
        font-weight: 700;
        color: #713C46;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-top: 10px;
        padding-bottom: 3px;
        border-bottom: 1px solid #D4B9B4;
      }
      .toc-row {
        display: flex;
        align-items: baseline;
        gap: 8px;
        font-size: 12.5px;
        color: #2A191E;
        padding: 3px 0;
      }
      .toc-row-title { font-weight: 600; }
      .toc-row-dots {
        flex: 1;
        border-bottom: 1px dotted #CEB8B2;
      }
      .toc-row-status {
        font-size: 10.5px;
        padding: 1px 7px;
        border-radius: 999px;
        background: #E9D9D5;
        color: #482B34;
        font-weight: 600;
      }
      .toc-row-pg {
        font-family: ui-monospace, Consolas, monospace;
        font-size: 12px;
        font-weight: 700;
        color: #713C46;
        min-width: 24px;
        text-align: right;
      }

      /* Module & Topic & Formula Blocks */
      .m-banner {
        background: #482B34;
        color: #F6F0E7;
        border-left: 5px solid #B28A52;
        border-radius: 8px;
        padding: 13px 16px;
        margin-bottom: 10px;
      }
      .m-eyebrow {
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.09em;
        color: #B28A52;
      }
      .m-title {
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 18px;
        font-weight: 700;
        margin: 2px 0;
      }
      .m-sub { font-size: 11.5px; color: #E9D9D5; }

      .t-header {
        background: #E9D9D5;
        border: 1px solid #D4B9B4;
        border-left: 4px solid #713C46;
        border-radius: 7px;
        padding: 9px 12px;
        margin: 6px 0 8px;
      }
      .t-header-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 3px;
      }
      .t-mod-tag {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        color: #713C46;
      }
      .t-status {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 7px;
        border-radius: 999px;
      }
      .t-status-covered { background: #EDF6F0; color: #2D6A4F; border: 1px solid #B7DFC8; }
      .t-status-partial { background: #FAF4EA; color: #8A652F; border: 1px solid #E5CEAA; }
      .t-status-missing { background: #FCF9F4; color: #713C46; border: 1px solid #D4B9B4; }
      .t-title {
        font-size: 14px;
        font-weight: 700;
        color: #2A191E;
      }
      .t-note {
        font-size: 11px;
        color: #684F56;
        margin-top: 2px;
        line-height: 1.35;
      }

      .f-card {
        background: #FCF9F4;
        border: 1px solid #E2D5CE;
        border-radius: 8px;
        padding: 10px 13px;
        margin-bottom: 9px;
      }
      .f-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .f-name {
        font-size: 12.5px;
        font-weight: 700;
        color: #482B34;
      }
      .f-badges { display: inline-flex; gap: 5px; flex-shrink: 0; }
      .f-cat {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 1px 6px;
        border-radius: 4px;
        background: #E9D9D5;
        color: #713C46;
      }
      .f-ref {
        font-size: 10px;
        font-weight: 600;
        padding: 1px 6px;
        border-radius: 4px;
        background: #FAF4EA;
        color: #8A652F;
        border: 1px solid #E5CEAA;
      }
      .f-math {
        background: #FFFFFF;
        border: 1px solid #E2D5CE;
        border-radius: 6px;
        padding: 8px 10px;
        margin-bottom: 7px;
        color: #2A191E;
        overflow: hidden;
      }
      .f-math .katex-display {
        margin: 2px 0;
        font-size: 13.5px;
      }
      .f-meta {
        font-size: 11px;
        line-height: 1.42;
        color: #482B34;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .f-cond { color: #684F56; }
      .f-ex { color: #713C46; }
    `;

    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${katexCss}\n${baseStyles}</style></head><body></body></html>`);
    doc.close();

    // Wait for KaTeX fonts to finish loading inside the iframe
    if (doc.fonts?.ready) {
      await doc.fonts.ready;
    }

    // Build ordered content blocks
    const blocks: ContentBlock[] = [];
    let lastModId = '';

    for (const item of targetTopics) {
      if (item.module.id !== lastModId) {
        lastModId = item.module.id;
        const modTitle = item.module.name.replace(/^Module \d+:\s*/i, '');
        const count = targetTopics.filter((x) => x.module.id === item.module.id).length;
        blocks.push({
          kind: 'module',
          moduleNumber: item.moduleNumber,
          moduleTitle: modTitle,
          html: buildModuleBannerHtml(item.moduleNumber, modTitle, count),
        });
      }
      blocks.push({
        kind: 'topic',
        moduleNumber: item.moduleNumber,
        topicTitle: item.topic.title,
        handbookBadge: HANDBOOK_STATUS_META[item.handbookStatus].badge,
        html: buildTopicHeaderHtml(item),
      });
      for (const f of item.formulas) {
        blocks.push({
          kind: 'formula',
          html: buildFormulaCardHtml(f),
        });
      }
    }

    if (isCompleteBook && includeSupplements) {
      blocks.push({
        kind: 'supplement-head',
        moduleTitle: 'Uploaded Handbook Supplement (MATDIP Foundations)',
        html: `
          <div class="m-banner">
            <div class="m-eyebrow">SUPPLEMENTARY REFERENCE · UPLOADED VTU MATDIP HANDBOOK</div>
            <div class="m-title">Additional Handbook Foundations (Outside 1BMATS101 Solvers)</div>
            <div class="m-sub">Included for complete coverage comparison against the uploaded 11-page VTU Handbook</div>
          </div>
        `,
      });
      for (const grp of HANDBOOK_SUPPLEMENT_GROUPS) {
        blocks.push({
          kind: 'topic',
          topicTitle: grp.title,
          handbookBadge: grp.handbookPages,
          html: `
            <div class="t-header">
              <div class="t-header-top">
                <span class="t-mod-tag">Handbook Supplement</span>
                <span class="t-status t-status-covered">${escHtml(grp.handbookPages)}</span>
              </div>
              <div class="t-title">${escHtml(grp.title)}</div>
              <div class="t-note">${escHtml(grp.note)}</div>
            </div>
          `,
        });
        for (const f of grp.formulas) {
          blocks.push({
            kind: 'formula',
            html: buildFormulaCardHtml(f),
          });
        }
      }
    }

    // Measure heights of all blocks in one stage
    const stage = doc.createElement('div');
    stage.className = 'measure-stage';
    stage.innerHTML = blocks.map((b, i) => `<div data-idx="${i}">${b.html}</div>`).join('');
    doc.body.appendChild(stage);

    const heights = Array.from(stage.children).map((el) => {
      const rect = (el as HTMLElement).getBoundingClientRect();
      const cs = doc.defaultView?.getComputedStyle(el as HTMLElement);
      const mb = cs ? parseFloat(cs.marginBottom) || 0 : 0;
      return Math.ceil(rect.height + mb + 6);
    });
    stage.remove();

    // Pack blocks onto pages so no formula card splits across pages
    const packedPages: ContentBlock[][] = [];
    let currentBlocks: ContentBlock[] = [];
    let usedH = 0;

    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      const h = heights[i];
      // Keep a module/topic header glued with its first following block when possible
      const nextH =
        (blk.kind === 'module' || blk.kind === 'topic' || blk.kind === 'supplement-head') &&
        i + 1 < blocks.length
          ? heights[i + 1]
          : 0;
      const needed = h + (currentBlocks.length > 0 ? nextH : 0);

      if (currentBlocks.length > 0 && usedH + needed > PAGE_BODY_MAX_H) {
        packedPages.push(currentBlocks);
        currentBlocks = [];
        usedH = 0;
      }
      currentBlocks.push(blk);
      usedH += h;
    }
    if (currentBlocks.length > 0) {
      packedPages.push(currentBlocks);
    }

    // Calculate TOC pages (1 TOC page if <= 20 entries, else 2)
    const tocEntries: Array<{
      kind: 'mod' | 'topic';
      label: string;
      status?: string;
      pageNum?: number;
    }> = [];
    const contentStartPage = 3; // Page 1 = Cover, Page 2 = TOC

    packedPages.forEach((pgBlocks, pgOffset) => {
      const pageNum = contentStartPage + pgOffset;
      pgBlocks.forEach((b) => {
        if (b.kind === 'module' && b.moduleTitle) {
          tocEntries.push({ kind: 'mod', label: `Module ${b.moduleNumber}: ${b.moduleTitle}` });
        } else if (b.kind === 'supplement-head' && b.moduleTitle) {
          tocEntries.push({ kind: 'mod', label: b.moduleTitle });
        } else if (b.kind === 'topic' && b.topicTitle) {
          tocEntries.push({
            kind: 'topic',
            label: b.topicTitle,
            status: b.handbookBadge,
            pageNum,
          });
        }
      });
    });

    const totalPages = 2 + packedPages.length;
    const allPageEls: HTMLElement[] = [];

    // Page 1: Cover Page
    const coverEl = doc.createElement('div');
    coverEl.className = 'pdf-page cover-page';
    const includedFormulaCount = targetTopics.reduce((s, t) => s + t.formulas.length, 0) +
      (isCompleteBook && includeSupplements
        ? HANDBOOK_SUPPLEMENT_GROUPS.reduce((s, g) => s + g.formulas.length, 0)
        : 0);

    coverEl.innerHTML = `
      <div>
        ${coverLogoDataUrl ? `<img src="${coverLogoDataUrl}" class="cover-logo" alt="Maths Mayhem 2.0" />` : ''}
        <div class="cover-top-rule"></div>
        <div class="cover-brand">Maths Mayhem 2.0 · VTU Formula Reference Centre</div>
        <h1 class="cover-title">${escHtml(docTitle)}</h1>
        <p class="cover-sub">
          VTU CSE Semester 1 · Course <strong>1BMATS101 (Calculus &amp; Linear Algebra)</strong><br>
          Verified mathematical definitions, theorems, identities, conditions &amp; handbook coverage audit.
        </p>
        <div class="cover-card">
          <div class="cover-card-title">Reference Overview &amp; Handbook Audit</div>
          <div class="cover-stats">
            <div class="cover-stat"><strong>${targetTopics.length}</strong><span>Topics Included</span></div>
            <div class="cover-stat"><strong>${includedFormulaCount}</strong><span>Verified Formulas</span></div>
            <div class="cover-stat"><strong>${coverage.coveredTopics.length}/${coverage.totalTopics}</strong><span>In VTU Handbook</span></div>
            <div class="cover-stat"><strong>${coverage.missingTopics.length}</strong><span>2025 Additions</span></div>
          </div>
          <div class="cover-modules">
            ${VTU_MODULES.filter((m) => !moduleId || m.id === moduleId)
              .map((m) => {
                const modNum = VTU_MODULES.findIndex((x) => x.id === m.id) + 1;
                return `<div class="cover-mod-row"><strong>Module ${modNum}: ${escHtml(
                  m.name.split(':')[1]?.trim() ?? m.name
                )}</strong><span>${m.topics.length} topics</span></div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
      <div class="cover-footer">
        <span>Maths Mayhem 2.0 · Academic Edition</span>
        <span>Generated ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })} · Page 1 of ${totalPages}</span>
      </div>
    `;
    doc.body.appendChild(coverEl);
    allPageEls.push(coverEl);

    // Page 2: Table of Contents
    const tocEl = doc.createElement('div');
    tocEl.className = 'pdf-page';
    tocEl.innerHTML = `
      <div class="page-header">
        <span>Maths Mayhem 2.0 · 1BMATS101</span>
        <span class="page-header-right">Table of Contents</span>
      </div>
      <div class="page-body">
        <h2 class="toc-title">Table of Contents</h2>
        <p class="toc-sub">Organized across VTU 1BMATS101 modules with uploaded MATDIP Handbook verification status.</p>
        <div class="toc-list">
          ${tocEntries
            .map((e) =>
              e.kind === 'mod'
                ? `<div class="toc-mod">${escHtml(e.label)}</div>`
                : `<div class="toc-row">
                    <span class="toc-row-title">${escHtml(e.label)}</span>
                    <span class="toc-row-dots"></span>
                    ${e.status ? `<span class="toc-row-status">${escHtml(e.status)}</span>` : ''}
                    <span class="toc-row-pg">${e.pageNum}</span>
                  </div>`
            )
            .join('')}
        </div>
      </div>
      <div class="page-footer">
        <span>VTU 1BMATS101 · Formula Reference Book</span>
        <span>Page 2 of ${totalPages}</span>
      </div>
    `;
    doc.body.appendChild(tocEl);
    allPageEls.push(tocEl);

    // Content Pages
    packedPages.forEach((pgBlocks, idx) => {
      const pageNum = contentStartPage + idx;
      const pageEl = doc.createElement('div');
      pageEl.className = 'pdf-page';
      pageEl.innerHTML = `
        <div class="page-header">
          <span>Maths Mayhem 2.0 · VTU 1BMATS101</span>
          <span class="page-header-right">${escHtml(docTitle)}</span>
        </div>
        <div class="page-body">
          ${pgBlocks.map((b) => b.html).join('')}
        </div>
        <div class="page-footer">
          <span>Burgundy &amp; Cream Academic Edition · KaTeX Verified</span>
          <span>Page ${pageNum} of ${totalPages}</span>
        </div>
      `;
      doc.body.appendChild(pageEl);
      allPageEls.push(pageEl);
    });

    // Render pages to PDF via html-to-image (native SVG foreignObject layout) -> jsPDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    for (let i = 0; i < allPageEls.length; i++) {
      onProgress?.(i + 1, allPageEls.length, `Rendering page ${i + 1} of ${allPageEls.length}...`);
      const isCover = allPageEls[i].classList.contains('cover-page');
      const imgData = await toJpeg(allPageEls[i], {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: isCover ? '#482B34' : '#F6F0E7',
        width: A4_PX_W,
        height: A4_PX_H,
      });

      if (i > 0) pdf.addPage('a4', 'portrait');
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    const fileSlug = isCompleteBook
      ? 'Maths_Mayhem_2.0_Complete_Formula_Book_1BMATS101.pdf'
      : `Maths_Mayhem_2.0_Module_${singleModIdx + 1}_Formulas.pdf`;
    pdf.save(fileSlug);
  } finally {
    iframe.remove();
  }
}
