/**
 * @typedef {Object} Lane
 * @property {string} id
 * @property {string} label
 * @property {string} color
 */

/**
 * @typedef {Object} HistoryNode
 * @property {string} id
 * @property {string} title
 * @property {number} startYear
 * @property {number} endYear
 * @property {string} lane
 * @property {string} category
 * @property {string[]} [sourcePdfs]
 * @property {string[]} [parallelIds]
 * @property {string|null} [parentId]
 * @property {string} summary
 * @property {Record<string, string[]>} sections
 * @property {string[]} examFacts
 * @property {string[]} keywords
 * @property {Object[]} [children]
 * @property {number} [sortOrder]
 */

/**
 * @typedef {Object} HistoryData
 * @property {Object} meta
 * @property {Lane[]} lanes
 * @property {HistoryNode[]} nodes
 * @property {Object[]} [edges]
 */

/** @type {HistoryData|null} */
let cache = null;

/**
 * @returns {Promise<HistoryData>}
 */
export async function loadHistoryData() {
  if (cache) return cache;
  const res = await fetch("data/historyData.json");
  if (!res.ok) {
    throw new Error(`Failed to load history data: ${res.status}`);
  }
  cache = await res.json();
  return cache;
}

/**
 * @param {string} id
 * @returns {HistoryNode|undefined}
 */
export function getNodeById(id) {
  return cache?.nodes.find((n) => n.id === id);
}

/**
 * @returns {HistoryData|null}
 */
export function getData() {
  return cache;
}
