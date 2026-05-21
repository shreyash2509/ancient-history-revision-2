import { formatRange, escapeHtml } from "./utils.js";

/** @typedef {import('./dataLoader.js').HistoryNode} HistoryNode */
/** @typedef {import('./dataLoader.js').Lane} Lane */

const SECTION_LABELS = {
  rulers: "Important rulers",
  events: "Key events",
  administration: "Administration",
  architecture: "Architecture",
  religion: "Religion",
  literature: "Literature",
  artCulture: "Art & culture",
};

export class DetailPanel {
  /**
   * @param {Object} opts
   * @param {HTMLElement} opts.panelEl
   * @param {HTMLElement} opts.contentEl
   * @param {HTMLElement} opts.overlayEl
   * @param {HTMLElement} opts.closeBtn
   * @param {Lane[]} opts.lanes
   */
  constructor(opts) {
    this.panelEl = opts.panelEl;
    this.contentEl = opts.contentEl;
    this.overlayEl = opts.overlayEl;
    this.closeBtn = opts.closeBtn;
    this.laneMap = Object.fromEntries(opts.lanes.map((l) => [l.id, l]));
    this.examMode = false;

    this.closeBtn.addEventListener("click", () => this.close());
    this.overlayEl.addEventListener("click", () => this.close());
  }

  setExamMode(on) {
    this.examMode = on;
  }

  /**
   * @param {HistoryNode} node
   */
  open(node) {
    const lane = this.laneMap[node.lane];
    this.contentEl.innerHTML = this.render(node, lane);
    this.panelEl.hidden = false;
    this.panelEl.classList.add("open");
    this.overlayEl.hidden = false;
  }

  close() {
    this.panelEl.classList.remove("open");
    this.panelEl.hidden = true;
    this.overlayEl.hidden = true;
  }

  /**
   * @param {HistoryNode} node
   * @param {Lane|undefined} lane
   */
  render(node, lane) {
    const laneColor = lane?.color ?? "#2563eb";
    const sections = node.sections || {};

    let body = `
      <h2 class="panel-title">${escapeHtml(node.title)}</h2>
      <div class="panel-meta">
        <span class="badge badge-date">${escapeHtml(formatRange(node.startYear, node.endYear))}</span>
        <span class="badge badge-lane" style="background:${laneColor}">${escapeHtml(lane?.label ?? node.lane)}</span>
        <span class="badge badge-category">${escapeHtml(node.category)}</span>
      </div>
    `;

    if (!this.examMode && node.summary) {
      body += `<p class="panel-summary">${escapeHtml(node.summary)}</p>`;
    }

    if (this.examMode) {
      body += this.renderExamFacts(node);
      body += this.renderKeywords(node);
    } else {
      for (const [key, label] of Object.entries(SECTION_LABELS)) {
        const items = sections[key];
        if (items?.length) body += this.renderSection(label, items);
      }
      body += this.renderExamFacts(node);
      body += this.renderKeywords(node);
      body += this.renderChildren(node);
      body += this.renderSources(node);
    }

    return body;
  }

  /**
   * @param {string} title
   * @param {string[]} items
   */
  renderSection(title, items) {
    const lis = items.map((i) => `<li>${escapeHtml(i)}</li>`).join("");
    return `
      <details class="collapsible" open>
        <summary>${escapeHtml(title)}</summary>
        <div class="collapsible-body"><ul>${lis}</ul></div>
      </details>
    `;
  }

  /** @param {HistoryNode} node */
  renderExamFacts(node) {
    if (!node.examFacts?.length) return "";
    const facts = node.examFacts
      .map((f, i) => {
        const pyq = f.toLowerCase().includes("ssc") ? " pyq" : "";
        return `<div class="exam-fact${pyq}">${escapeHtml(f)}</div>`;
      })
      .join("");
    return `
      <details class="collapsible" open>
        <summary>SSC exam facts</summary>
        <div class="collapsible-body">${facts}</div>
      </details>
    `;
  }

  /** @param {HistoryNode} node */
  renderKeywords(node) {
    if (!node.keywords?.length) return "";
    const tags = node.keywords.map((k) => `<span class="keyword">${escapeHtml(k)}</span>`).join("");
    return `
      <details class="collapsible">
        <summary>Keywords</summary>
        <div class="collapsible-body"><div class="keywords">${tags}</div></div>
      </details>
    `;
  }

  /** @param {HistoryNode} node */
  renderChildren(node) {
    if (!node.children?.length) return "";
    const cards = node.children
      .map(
        (c) => `
      <div class="child-card">
        <h4>${escapeHtml(c.title)} <small>(${escapeHtml(c.type)})</small></h4>
        <ul>${(c.details || []).map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ul>
      </div>
    `
      )
      .join("");
    return `<details class="collapsible"><summary>Sub-topics</summary><div class="collapsible-body">${cards}</div></details>`;
  }

  /** @param {HistoryNode} node */
  renderSources(node) {
    if (!node.sourcePdfs?.length) return "";
    return `<p class="source-pdfs"><strong>Sources:</strong> ${node.sourcePdfs.map(escapeHtml).join("; ")}</p>`;
  }
}
