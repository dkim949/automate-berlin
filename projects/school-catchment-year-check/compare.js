"use strict";

/**
 * Compute the envelope of all rings in one prepared absolute M … Z path.
 * @param {string} path
 * @returns {number[]} Minimum x/y and maximum x/y on the shared grid.
 */
function bounds(path) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [, x, y] of path.matchAll(/(\d+),(\d+)/g)) {
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  }
  return box;
}

/**
 * A gap proves separation. Touching or overlapping boxes prove nothing.
 * @param {Record<number, Record<string, string>>} layers
 * @param {string} code Four digits from the Mitte selector.
 * @returns {"unknown"|"earlier"|"plan"|"separate"|"uncertain"}
 */
function valid_shape(path) {
  return typeof path === "string" && bounds(path).every(Number.isFinite);
}

function compare(layers, code) {
  if (typeof code !== "string" || !/^01\d{2}$/.test(code)) return "unknown";
  const earlier = layers[2026][code];
  const plan = layers[2027][code];
  if ((Object.hasOwn(layers[2026], code) && !valid_shape(earlier)) ||
      (Object.hasOwn(layers[2027], code) && !valid_shape(plan))) return "unknown";
  if (!earlier) return plan ? "plan" : "unknown";
  if (!plan) return "earlier";
  const a = bounds(earlier);
  const b = bounds(plan);
  // One grid unit covers rounding at both ends of a gap.
  const apart = [0, 1].some(i => a[i + 2] + 1 < b[i] || b[i + 2] + 1 < a[i]);
  return apart ? "separate" : "uncertain";
}

if (typeof module !== "undefined") module.exports = { compare };
