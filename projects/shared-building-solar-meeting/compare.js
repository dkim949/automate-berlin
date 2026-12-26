"use strict";

// Manual rows use the same precision as the public sample. Empty ≠ zero.
function read_row(fields) {
  const [id, area, modules, ...parts] = fields.map(value => value.trim());
  if (!/^[1-9]\d{0,8}$/.test(id)) {
    throw new Error("Öffentliche Gebäude-ID mit 1–9 Ziffern eingeben.");
  }
  if (!/^\d{1,7}([.,]\d)?$/.test(area)) {
    throw new Error("Fläche ab 0 mit höchstens einer Nachkommastelle eingeben.");
  }
  if (!/^\d{1,7}$/.test(modules)) {
    throw new Error("Modulzahl als ganze Zahl ab 0 eingeben.");
  }
  let shade = null;
  if (parts.some(Boolean)) {
    if (parts.length !== 3 || !parts.every(value => /^\d{1,3}$/.test(value))) {
      throw new Error("Alle drei Prozentwerte ganzzahlig ausfüllen oder alle leer lassen.");
    }
    shade = parts.map(value => Number(value) / 100);
  }
  return {id: Number(id), area: Number(area.replace(",", ".")), modules: Number(modules), shade};
}

function compare(rows) {
  if (rows.length !== 3) throw new Error("Drei Gebäude auswählen.");
  for (const {id, area, modules, shade} of rows) {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error("Gebäude-ID prüfen.");
    if (!Number.isFinite(area) || area < 0 || !Number.isSafeInteger(modules) || modules < 0) {
      throw new Error("Fläche und Modulzahl prüfen.");
    }
    if (!area && modules > 0) throw new Error("Module bei 0 m²? Bitte die Quelle prüfen.");
    if (shade != null && (!Array.isArray(shade) || shade.length !== 3 ||
        !shade.every(v => Number.isFinite(v) && v >= 0 && v <= 1) ||
        Math.abs(shade.reduce((sum, v) => sum + v, 0) - 1) > 1e-8)) {
      throw new Error("Die drei Verschattungsanteile müssen zusammen 100 % ergeben.");
    }
  }
  if (new Set(rows.map(row => row.id)).size !== rows.length) {
    throw new Error("ID doppelt ausgewählt. Bitte drei verschiedene Gebäude wählen.");
  }

  const ranks = rows.map(row => ({
    area: 1 + rows.filter(other => other.area > row.area).length,
    modules: 1 + rows.filter(other => other.modules > row.modules).length,
  }));
  // Consider all three pairs, including a reversal below a shared leader.
  const pairs = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const [a, b] = rows[i].area >= rows[j].area ? [i, j] : [j, i];
      const area = Math.round((rows[a].area - rows[b].area) * 10) / 10;
      const modules = rows[a].modules - rows[b].modules;
      pairs.push({a, b, area, modules, reversal: area > 0 && modules < 0});
    }
  }
  return {ranks, pairs};
}

if (typeof module !== "undefined") module.exports = {read_row, compare};
