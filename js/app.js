import { loadHistoryData } from "./dataLoader.js";
import { Timeline } from "./timeline.js";
import { DetailPanel } from "./detailPanel.js";
import { Search } from "./search.js";

/** @typedef {import('./dataLoader.js').HistoryNode} HistoryNode */

let timeline = null;
let panel = null;
let data = null;

async function init() {
  try {
    data = await loadHistoryData();
  } catch (e) {
    document.body.innerHTML = `<p style="padding:2rem">Failed to load data. Run <code>python3 -m http.server 8080</code> from project root.<br>${e.message}</p>`;
    return;
  }

  const scrollEl = document.getElementById("timeline-scroll");
  const canvasEl = document.getElementById("timeline-canvas");
  const axisEl = document.getElementById("timeline-axis");
  const lanesEl = document.getElementById("timeline-lanes");
  const svgEl = document.getElementById("parallel-connectors");
  const panelEl = document.getElementById("detail-panel");
  const contentEl = document.getElementById("panel-content");
  const overlayEl = document.getElementById("overlay");
  const closeBtn = document.getElementById("panel-close");

  panel = new DetailPanel({
    panelEl,
    contentEl,
    overlayEl,
    closeBtn,
    lanes: data.lanes,
  });

  const onNodeClick = (/** @type {HistoryNode} */ node) => {
    panel.open(node);
    timeline?.selectNode(node.id);
    location.hash = node.id;
  };

  timeline = new Timeline({
    nodes: data.nodes,
    lanes: data.lanes,
    edges: data.edges || [],
    scrollEl,
    canvasEl,
    axisEl,
    lanesEl,
    svgEl,
    onNodeClick,
  });

  timeline.render();

  new Search({
    inputEl: document.getElementById("search-input"),
    resultsEl: document.getElementById("search-results"),
    nodes: data.nodes,
    onSelect: (node) => {
      onNodeClick(node);
      timeline.scrollToNode(node.id);
    },
  });

  setupEraJump(data.nodes);
  setupLaneTabs(data.lanes);
  setupZoom();
  setupExamMode();
  setupFooterNav(data.nodes);
  setupKeyboard(scrollEl);
  handleHash(data.nodes);
}

/**
 * @param {HistoryNode[]} nodes
 */
function setupEraJump(nodes) {
  const select = document.getElementById("era-jump");
  nodes.forEach((n) => {
    const opt = document.createElement("option");
    opt.value = n.id;
    opt.textContent = n.title;
    select.appendChild(opt);
  });
  select.addEventListener("change", () => {
    const id = select.value;
    if (!id) return;
    const node = nodes.find((n) => n.id === id);
    if (node && timeline) {
      timeline.scrollToNode(id);
      timeline.selectNode(id);
      panel?.open(node);
      location.hash = id;
    }
  });
}

/**
 * @param {import('./dataLoader.js').Lane[]} lanes
 */
function setupLaneTabs(lanes) {
  const container = document.getElementById("lane-tabs");
  const all = document.createElement("button");
  all.type = "button";
  all.className = "lane-tab active";
  all.textContent = "All lanes";
  all.dataset.lane = "all";
  container.appendChild(all);

  lanes.forEach((lane) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lane-tab";
    btn.textContent = lane.label;
    btn.dataset.lane = lane.id;
    btn.style.setProperty("--tab-color", lane.color);
    container.appendChild(btn);
  });

  container.addEventListener("click", (e) => {
    const btn = e.target.closest(".lane-tab");
    if (!btn || !timeline) return;
    container.querySelectorAll(".lane-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const laneId = btn.dataset.lane;
    if (laneId !== "all") {
      btn.style.background = btn.style.getPropertyValue("--tab-color") || "#2563eb";
    }
    timeline.setActiveLane(laneId);
  });
}

function setupZoom() {
  const label = document.getElementById("zoom-label");
  document.getElementById("zoom-in").addEventListener("click", () => {
    const z = timeline?.setZoom(0.25) ?? 1;
    label.textContent = `${Math.round(z * 100)}%`;
  });
  document.getElementById("zoom-out").addEventListener("click", () => {
    const z = timeline?.setZoom(-0.25) ?? 1;
    label.textContent = `${Math.round(z * 100)}%`;
  });
}

function setupExamMode() {
  const cb = document.getElementById("exam-mode");
  cb.addEventListener("change", () => {
    panel?.setExamMode(cb.checked);
    const hash = location.hash.slice(1);
    if (hash && data) {
      const node = data.nodes.find((n) => n.id === hash);
      if (node) panel?.open(node);
    }
  });
}

/**
 * @param {HistoryNode[]} nodes
 */
function setupFooterNav(nodes) {
  const timelineSection = document.querySelector(".timeline-section");
  const topicsSection = document.getElementById("topics-section");
  const examSection = document.getElementById("exam-section");
  const toolbar = document.querySelector(".timeline-toolbar");
  const appMain = document.querySelector(".app-main");

  document.querySelectorAll(".footer-nav button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".footer-nav button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const view = btn.dataset.view;
      if (view === "timeline") {
        timelineSection.hidden = false;
        toolbar.hidden = false;
        appMain.hidden = false;
        topicsSection.hidden = true;
        examSection.hidden = true;
      } else if (view === "topics") {
        timelineSection.hidden = true;
        toolbar.hidden = true;
        appMain.hidden = true;
        topicsSection.hidden = false;
        examSection.hidden = true;
        renderTopicsGrid(nodes);
      } else if (view === "exam") {
        timelineSection.hidden = true;
        toolbar.hidden = true;
        appMain.hidden = true;
        topicsSection.hidden = true;
        examSection.hidden = false;
        renderExamList(nodes);
      }
    });
  });
}

/**
 * @param {HistoryNode[]} nodes
 */
function renderTopicsGrid(nodes) {
  const grid = document.getElementById("topics-grid");
  if (grid.dataset.rendered) return;
  grid.dataset.rendered = "1";
  const laneMap = Object.fromEntries(data.lanes.map((l) => [l.id, l]));

  grid.innerHTML = nodes
    .map((n) => {
      const lane = laneMap[n.lane];
      return `
        <article class="topic-card" data-id="${n.id}" style="border-left:4px solid ${lane?.color ?? "#2563eb"}">
          <h3>${n.title}</h3>
          <p class="dates">${n.startYear} – ${n.endYear}</p>
          <p style="font-size:0.8rem;color:#64748b">${n.summary?.slice(0, 100)}…</p>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".topic-card").forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.id;
      const node = nodes.find((n) => n.id === id);
      if (!node) return;
      document.querySelector('.footer-nav button[data-view="timeline"]').click();
      timeline?.scrollToNode(id);
      panel?.open(node);
      timeline?.selectNode(id);
      location.hash = id;
    });
  });
}

/**
 * @param {HistoryNode[]} nodes
 */
function renderExamList(nodes) {
  const list = document.getElementById("exam-list");
  if (list.dataset.rendered) return;
  list.dataset.rendered = "1";
  list.innerHTML = nodes
    .flatMap((n) =>
      (n.examFacts || []).map(
        (f) => `<li><strong>${n.title}:</strong> ${f}</li>`
      )
    )
    .join("");
}

/**
 * @param {HTMLElement} scrollEl
 */
function setupKeyboard(scrollEl) {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      panel?.close();
      timeline?.selectNode(null);
      return;
    }
    if (e.key === "/" && document.activeElement !== document.getElementById("search-input")) {
      e.preventDefault();
      document.getElementById("search-input").focus();
      return;
    }
    if (e.key === "ArrowLeft") {
      scrollEl.scrollBy({ left: -120, behavior: "smooth" });
    }
    if (e.key === "ArrowRight") {
      scrollEl.scrollBy({ left: 120, behavior: "smooth" });
    }
  });
}

/**
 * @param {HistoryNode[]} nodes
 */
function handleHash(nodes) {
  const go = () => {
    const id = location.hash.slice(1);
    if (!id) return;
    const node = nodes.find((n) => n.id === id);
    if (node) {
      timeline?.scrollToNode(id);
      timeline?.selectNode(id);
      panel?.open(node);
      document.getElementById("era-jump").value = id;
    }
  };
  window.addEventListener("hashchange", go);
  go();
}

init();
