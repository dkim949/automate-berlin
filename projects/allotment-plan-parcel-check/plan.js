"use strict";

// Keep the WFS wording, including its unnumbered Bahnflächen label.
const categories = {
  "1": "dauerhaft gesicherte Kleingärten",
  "2": "dauerhaft zu erhaltende Kleingärten",
  "3": "Kleingärten mit langfristiger Nutzungsperspektive",
  "4": "bauliche Entwicklung von Kleingärten",
  "5": "Sonstige Kleingärten",
  "7": "Umwandlung in Erholungsanlagen",
  "B": "Bahnflächen",
};

// KEP 2030 appendix, district tables 22–44. The ID stays a string.
const districts = [
  "", "Mitte", "Friedrichshain-Kreuzberg", "Pankow", "Charlottenburg-Wilmersdorf",
  "Spandau", "Steglitz-Zehlendorf", "Tempelhof-Schöneberg", "Neukölln",
  "Treptow-Köpenick", "Marzahn-Hellersdorf", "Lichtenberg", "Reinickendorf",
];

/** @param {string} value @returns {string} */
function normalize(value) {
  return value.toLowerCase().replaceAll("ß", "ss").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").trim();
}

/**
 * Group by the published number only. A shared ID can have different names.
 * @param {Array<[string, string, string|null, string]>} rows
 * @returns {Map<string, object>}
 */
function index_plan(rows) {
  const groups = new Map();
  for (const [id, name, part, code] of rows) {
    if (typeof id !== "string" || !/^\d{5}$/.test(id) || !districts[Number(id.slice(0, 2))] ||
        typeof name !== "string" || !name.trim() || typeof code !== "string" || !Object.hasOwn(categories, code) ||
        !(part === null || part === "-" || (typeof part === "string" && /^[a-e]$/.test(part)))) {
      throw new Error("Unbekannter KEP-Eintrag");
    }
    if (!groups.has(id)) {
      groups.set(id, {id, district: districts[Number(id.slice(0, 2))], names: [], parts: []});
    }
    const group = groups.get(id);
    if (group.parts.some(row => row.part === part || !is_letter(part) || !is_letter(row.part))) {
      throw new Error("Teilflächen nicht eindeutig: " + id);
    }
    group.parts.push({name, part, code});
  }
  for (const group of groups.values()) {
    if (group.parts.length > 1) group.parts.sort((a, b) => a.part.localeCompare(b.part));
    group.names = [...new Set(group.parts.map(row => row.name))];
    group.title = group.names.join(" / ");
    group.category_count = new Set(group.parts.map(row => row.code)).size;
    group.key = normalize([group.title, group.district, group.id].join(" "));
  }
  return groups;
}

/** @param {string|null} part @returns {boolean} */
function is_letter(part) {
  return part !== null && part !== "-";
}

/**
 * Search across names, districts and numbers without turning a plot number into a plan ID.
 * @param {object[]} groups @param {string} query @returns {object[]}
 */
function search_plan(groups, query) {
  const normalized = normalize(query);
  const key = normalized.match(/(?:^|\s)(\d{5})\s*([a-z])(?=$|\s)/);
  if (key) {
    const rest = normalized.slice(0, key.index) + " " + normalized.slice(key.index + key[0].length);
    const words = rest.trim().split(/\s+/).filter(Boolean);
    return groups.filter(group => group.id === key[1] &&
      group.parts.some(row => row.part === key[2]) && words.every(word => group.key.includes(word)));
  }
  const words = normalized.split(/\s+/);
  return groups.filter(group => words.every(word => group.key.includes(word)));
}

/** @param {object} group @returns {string} */
function summary(group) {
  if (group.parts.length < 2) return "Nur ein Eintrag im Plan. Ein Vergleich ist hier nicht möglich.";
  if (group.category_count > 1) return `${group.parts.length} Teilflächen mit ${group.category_count} verschiedenen Kategorien`;
  return `${group.parts.length} Teilflächen mit derselben Kategorie`;
}

/**
 * The optional letter is the resident's claim to check, never an assignment.
 * @param {object} group @param {string} [part] @returns {string}
 */
function question(group, part = "") {
  const row = group.parts.find(item => is_letter(item.part) && item.part === part);
  if (part && !row) throw new Error("Teilfläche nicht im Auszug");
  const reference = `„${row ? row.name : group.title}“ (KEP ${group.id}, ${group.district})`;
  const plan = "KEP 2030 vom August 2020";
  let ask;
  if (row) {
    ask = `Gehört die angebotene Parzelle in ${reference} zur Teilfläche ${part} aus dem ${plan}?`;
  } else if (group.parts.length > 1) {
    const letters = group.parts.map(item => item.part);
    const last = letters.pop();
    ask = `Zu welcher Teilfläche aus dem ${plan} gehört die angebotene Parzelle in ${reference} – ${letters.join(", ")} oder ${last}?`;
  } else {
    ask = `Ist ${reference} im ${plan} der richtige Eintrag für die angebotene Parzelle?`;
  }
  return ask + " Können Sie mir die Lage auf einem aktuellen, datierten Plan zeigen?";
}

if (typeof module !== "undefined") {
  module.exports = {categories, index_plan, search_plan, summary, question, is_letter};
}
