"use strict";

/** @param {{east:number, north:number}} a @param {{east:number, north:number}} b @returns {number} */
function distance(a, b) {
  return Math.hypot(a.east - b.east, a.north - b.north);
}

/** @param {string} name @returns {string | undefined} Species without cultivar for this snapshot. */
function species(name) {
  if (typeof name !== "string") return;
  return name.match(/^([A-Z][a-z]+ (?!spp?\b)[a-z]+)(?: '[^']+')?$/)?.[1];
}

/**
 * Select the first usable triple in editorial priority order. Never fill gaps
 * with a repeated species, a second record of a site or an undated tree.
 * @param {typeof import('./inventory.js')} data
 * @param {string[]} sites
 * @param {Set<string>} missing
 * @returns {Array<typeof data.trees[number]>}
 */
function select_three(data, sites, missing = new Set()) {
  const local_sites = [...new Set(sites)];
  if (local_sites.filter(site => missing.has(site)).length >= 2) return [];
  const candidates = [];
  for (const site of local_sites) {
    if (!site || missing.has(site)) continue;
    const matches = data.trees.filter(tree => tree?.site === site);
    if (matches.length !== 1) continue;
    const tree = matches[0];
    if (![tree.id, tree.house, tree.name].every(value => typeof value === "string" && value.trim())) continue;
    if (!species(tree.botanical)) continue;
    if (!Number.isInteger(tree.year) || tree.year < 1000 || tree.year > Number(data.updated.slice(0, 4))) continue;
    if (!Number.isFinite(tree.east) || !Number.isFinite(tree.north)) continue;
    candidates.push(tree);
  }

  for (const [i, first] of candidates.entries()) {
    for (let j = i + 1; j < candidates.length; j++) {
      const second = candidates[j];
      for (const last of candidates.slice(j + 1)) {
        const triple = [first, second, last];
        if (new Set(triple.map(tree => species(tree.botanical))).size !== 3 ||
            new Set(triple.map(tree => tree.year)).size !== 3 ||
            new Set(triple.map(tree => tree.id)).size !== 3) continue;
        const gaps = [distance(first, second), distance(first, last), distance(second, last)];
        if (Math.min(...gaps) >= 10 && Math.max(...gaps) <= 80) {
          return triple.sort((a, b) => b.north - a.north);
        }
      }
    }
  }
  return [];
}

if (typeof module !== "undefined") module.exports = { distance, species, select_three };
