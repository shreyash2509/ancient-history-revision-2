/** @typedef {import('./dataLoader.js').HistoryNode} HistoryNode */

export const YEAR_MIN = -3300;
export const YEAR_MAX = 1700;

/**
 * @param {number} year
 * @returns {string}
 */
export function formatYear(year) {
  if (year < 0) {
    return `${Math.abs(year)} BCE`;
  }
  if (year === 0) {
    return "0";
  }
  return `${year} CE`;
}

/**
 * @param {number} start
 * @param {number} end
 * @returns {string}
 */
export function formatRange(start, end) {
  return `${formatYear(start)} – ${formatYear(end)}`;
}

/**
 * @param {number} year
 * @param {number} min
 * @param {number} max
 * @param {number} widthPx
 * @returns {number}
 */
export function yearToPx(year, min, max, widthPx) {
  const span = max - min || 1;
  return ((year - min) / span) * widthPx;
}

/**
 * @param {number} start
 * @param {number} end
 * @param {number} min
 * @param {number} max
 * @returns {{ left: string, width: string }}
 */
export function rangeToPercent(start, end, min, max) {
  const span = max - min || 1;
  const left = ((start - min) / span) * 100;
  const width = Math.max(((end - start) / span) * 100, 0.8);
  return {
    left: `${left}%`,
    width: `${width}%`,
  };
}

/**
 * @param {Function} fn
 * @param {number} ms
 * @returns {Function}
 */
export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/**
 * @param {string} text
 * @returns {string}
 */
export function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/**
 * @param {HistoryNode[]} nodes
 * @returns {{ min: number, max: number }}
 */
export function getYearBounds(nodes) {
  let min = YEAR_MIN;
  let max = YEAR_MAX;
  for (const n of nodes) {
    if (n.startYear < min) min = n.startYear;
    if (n.endYear > max) max = n.endYear;
  }
  return { min, max };
}
