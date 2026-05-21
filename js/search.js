import { debounce, escapeHtml } from "./utils.js";

/** @typedef {import('./dataLoader.js').HistoryNode} HistoryNode */

export class Search {
  /**
   * @param {Object} opts
   * @param {HTMLInputElement} opts.inputEl
   * @param {HTMLElement} opts.resultsEl
   * @param {HistoryNode[]} opts.nodes
   * @param {(node: HistoryNode) => void} opts.onSelect
   */
  constructor(opts) {
    this.inputEl = opts.inputEl;
    this.resultsEl = opts.resultsEl;
    this.nodes = opts.nodes;
    this.onSelect = opts.onSelect;

    this.inputEl.addEventListener(
      "input",
      debounce(() => this.search(this.inputEl.value.trim()), 200)
    );
    this.inputEl.addEventListener("focus", () => {
      if (this.inputEl.value.trim()) this.search(this.inputEl.value.trim());
    });
    document.addEventListener("click", (e) => {
      if (!this.inputEl.contains(/** @type {Node} */ (e.target)) && !this.resultsEl.contains(/** @type {Node} */ (e.target))) {
        this.hide();
      }
    });
  }

  /**
   * @param {string} q
   */
  search(q) {
    if (!q) {
      this.hide();
      return;
    }
    const lower = q.toLowerCase();
    const matches = this.nodes.filter((n) => {
      const hay = [
        n.title,
        n.summary,
        n.category,
        ...(n.keywords || []),
        ...(n.examFacts || []),
        ...Object.values(n.sections || {}).flat(),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(lower);
    });

    this.resultsEl.innerHTML = matches
      .slice(0, 12)
      .map(
        (n) =>
          `<button type="button" data-id="${n.id}">${escapeHtml(n.title)} <small>(${n.startYear})</small></button>`
      )
      .join("");

    this.resultsEl.hidden = matches.length === 0;
    this.resultsEl.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const node = this.nodes.find((x) => x.id === id);
        if (node) {
          this.onSelect(node);
          this.hide();
          this.inputEl.value = "";
        }
      });
    });
  }

  hide() {
    this.resultsEl.hidden = true;
  }
}
