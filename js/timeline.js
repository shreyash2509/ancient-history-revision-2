import { formatYear, formatRange, rangeToPercent, getYearBounds } from "./utils.js";

/** @typedef {import('./dataLoader.js').HistoryNode} HistoryNode */
/** @typedef {import('./dataLoader.js').Lane} Lane */

export class Timeline {
  /**
   * @param {Object} opts
   * @param {HistoryNode[]} opts.nodes
   * @param {Lane[]} opts.lanes
   * @param {Object[]} opts.edges
   * @param {HTMLElement} opts.scrollEl
   * @param {HTMLElement} opts.canvasEl
   * @param {HTMLElement} opts.axisEl
   * @param {HTMLElement} opts.lanesEl
   * @param {SVGElement} opts.svgEl
   * @param {(node: HistoryNode) => void} opts.onNodeClick
   */
  constructor(opts) {
    this.nodes = opts.nodes.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    this.lanes = opts.lanes;
    this.edges = opts.edges || [];
    this.scrollEl = opts.scrollEl;
    this.canvasEl = opts.canvasEl;
    this.axisEl = opts.axisEl;
    this.lanesEl = opts.lanesEl;
    this.svgEl = opts.svgEl;
    this.onNodeClick = opts.onNodeClick;
    this.zoom = 1;
    this.activeLane = "all";
    this.selectedId = null;
    const bounds = getYearBounds(this.nodes);
    this.yearMin = bounds.min;
    this.yearMax = bounds.max;
    this.baseWidth = 3200;
  }

  setZoom(delta) {
    this.zoom = Math.min(2.5, Math.max(0.5, this.zoom + delta));
    this.render();
    return this.zoom;
  }

  setActiveLane(laneId) {
    this.activeLane = laneId;
    this.render();
  }

  selectNode(id) {
    this.selectedId = id;
    this.lanesEl.querySelectorAll(".timeline-node").forEach((el) => {
      el.classList.toggle("active", id != null && el.dataset.id === id);
    });
  }

  scrollToNode(id) {
    const el = this.lanesEl.querySelector(`[data-id="${id}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }

  render() {
    const width = Math.round(this.baseWidth * this.zoom);
    this.canvasEl.style.width = `${width}px`;
    this.svgEl.setAttribute("width", String(width));
    this.svgEl.setAttribute("height", String(this.lanes.length * 80 + 40));
    this.renderAxis(width);
    this.renderLanes(width);
    this.renderConnectors(width);
  }

  /**
   * @param {number} width
   */
  renderAxis(width) {
    this.axisEl.style.width = `${width}px`;
    this.axisEl.innerHTML = "";
    const span = this.yearMax - this.yearMin;
    const step = span > 4000 ? 500 : span > 2000 ? 250 : span > 800 ? 100 : 50;
    const start = Math.ceil(this.yearMin / step) * step;
    for (let y = start; y <= this.yearMax; y += step) {
      const tick = document.createElement("span");
      tick.className = "axis-tick";
      const pct = ((y - this.yearMin) / span) * 100;
      tick.style.left = `${pct}%`;
      tick.textContent = formatYear(y);
      this.axisEl.appendChild(tick);
    }
  }

  /**
   * @param {number} width
   */
  renderLanes(width) {
    this.lanesEl.innerHTML = "";
    const laneMap = Object.fromEntries(this.lanes.map((l) => [l.id, l]));
    const nodesByLane = {};

    for (const node of this.nodes) {
      if (!nodesByLane[node.lane]) nodesByLane[node.lane] = [];
      nodesByLane[node.lane].push(node);
    }

    for (const lane of this.lanes) {
      const laneNodes = nodesByLane[lane.id] || [];
      if (laneNodes.length === 0) continue;
      if (this.activeLane !== "all" && this.activeLane !== lane.id) continue;

      const row = document.createElement("div");
      row.className = "timeline-lane";
      row.dataset.lane = lane.id;
      row.style.width = `${width}px`;

      const label = document.createElement("span");
      label.className = "lane-label";
      label.style.background = `${lane.color}22`;
      label.style.color = lane.color;
      label.textContent = lane.label;
      row.appendChild(label);

      for (const node of laneNodes) {
        const el = this.createNodeEl(node, lane, width);
        row.appendChild(el);
      }

      this.lanesEl.appendChild(row);
    }
  }

  /**
   * @param {HistoryNode} node
   * @param {Lane} lane
   * @param {number} width
   */
  createNodeEl(node, lane, width) {
    const pos = rangeToPercent(node.startYear, node.endYear, this.yearMin, this.yearMax);
    const el = document.createElement("button");
    el.type = "button";
    el.className = "timeline-node span-node";
    el.dataset.id = node.id;
    el.style.setProperty("--node-color", lane.color);
    el.style.left = pos.left;
    el.style.width = pos.width;
    el.style.borderColor = lane.color;
    if (this.selectedId === node.id) el.classList.add("active");

    el.innerHTML = `
      <p class="node-title">${node.title}</p>
      <p class="node-dates">${formatRange(node.startYear, node.endYear)}</p>
      <span class="node-bar" style="background:${lane.color}"></span>
    `;

    el.addEventListener("click", () => {
      this.selectNode(node.id);
      this.onNodeClick(node);
    });

    return el;
  }

  /**
   * @param {number} width
   */
  renderConnectors(width) {
    this.svgEl.innerHTML = "";
    const span = this.yearMax - this.yearMin;
    const laneIndex = {};
    let idx = 0;
    this.lanesEl.querySelectorAll(".timeline-lane").forEach((row) => {
      laneIndex[row.dataset.lane] = idx;
      idx += 1;
    });
    const laneHeight = 72;

    const nodeCenter = (/** @type {string} */ id) => {
      const n = this.nodes.find((x) => x.id === id);
      const el = this.lanesEl.querySelector(`[data-id="${id}"]`);
      if (!n || !el) return null;
      const row = el.closest(".timeline-lane");
      if (!row) return null;
      const li = laneIndex[row.dataset.lane];
      if (li === undefined) return null;
      const midYear = (n.startYear + n.endYear) / 2;
      const x = ((midYear - this.yearMin) / span) * width;
      const y = li * (laneHeight + 12) + laneHeight / 2 + 20;
      return { x, y };
    };

    const drawn = new Set();
    for (const edge of this.edges) {
      const key = [edge.from, edge.to].sort().join("-");
      if (drawn.has(key)) continue;
      drawn.add(key);
      const a = nodeCenter(edge.from);
      const b = nodeCenter(edge.to);
      if (!a || !b) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(a.x));
      line.setAttribute("y1", String(a.y));
      line.setAttribute("x2", String(b.x));
      line.setAttribute("y2", String(b.y));
      this.svgEl.appendChild(line);
    }

    for (const node of this.nodes) {
      if (!node.parallelIds?.length) continue;
      for (const pid of node.parallelIds) {
        const key = [node.id, pid].sort().join("-");
        if (drawn.has(key)) continue;
        const hasEdge = this.edges.some(
          (e) =>
            (e.from === node.id && e.to === pid) || (e.from === pid && e.to === node.id)
        );
        if (!hasEdge) {
          const a = nodeCenter(node.id);
          const b = nodeCenter(pid);
          if (!a || !b) continue;
          drawn.add(key);
          const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          line.setAttribute("x1", String(a.x));
          line.setAttribute("y1", String(a.y));
          line.setAttribute("x2", String(b.x));
          line.setAttribute("y2", String(b.y));
          this.svgEl.appendChild(line);
        }
      }
    }
  }
}
