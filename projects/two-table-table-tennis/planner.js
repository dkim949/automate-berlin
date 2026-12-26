/**
 * Evaluate a reviewed row for a single site. The icon is never a filter.
 * @param {unknown[]} row
 * @param {number} minimum
 * @returns {string} Empty for a candidate, otherwise the reason for exclusion.
 */
function exclusion(row, minimum) {
  const [id, name, hint, zip, tables, , comparison, review] = row;
  if (!Number.isSafeInteger(id) || id < 1 || typeof name !== "string" || !name.trim()
      || typeof hint !== "string" || !hint.trim() || !Number.isInteger(zip) || zip < 10000 || zip > 99999) {
    return "Ortsangabe fehlt";
  }
  if (review === "works") return "Teilbereich gesperrt, Auswirkungen auf Platten unklar";
  if (review === "toddler") return "Kleinkinderspielplatz";
  if (comparison === "address") return "abweichende Hausnummer";
  if (comparison === "conflict") return "widersprüchliche Plattenzahlen";
  if (!Number.isSafeInteger(tables) || tables < 0) return "Plattenzahl unbekannt";
  if (review !== "general" || comparison !== "match") return "Abgleich unvollständig";
  if (tables < minimum) return "weniger als " + minimum + " Platten";
  return "";
}

/**
 * Keep the reviewed order. Never pool counts or reuse a disputed identity.
 * @param {unknown[][]} rows One Ortsteil, in suggested order.
 * @param {number} players
 * @returns {{minimum:number, candidates:object[], skipped:string[]}}
 */
function plan(rows, players) {
  if (![8, 12].includes(players)) throw new RangeError("Bitte 8 oder 12 Personen wählen.");
  const minimum = players / 4;
  const candidates = [];
  const skipped = [];
  const records = Array.isArray(rows) ? rows.filter(Array.isArray) : [];
  for (const [index, row] of records.entries()) {
    const [id, name, hint, zip, tables, symbol] = row;
    let reason = exclusion(row, minimum);
    if (!reason && records.some((other, i) => i !== index && (other[0] === id ||
        (other[1] === name && other[2] === hint && other[3] === zip)))) {
      reason = "Ort nicht eindeutig";
    }
    if (reason) {
      skipped.push((name || "Unbekannter Ort") + (hint && hint !== name ? " · " + hint : "") + " – " + reason);
    } else {
      candidates.push({id, name, hint, zip, tables, symbol: symbol === true});
    }
  }
  return {minimum, candidates, skipped};
}

if (typeof module !== "undefined") module.exports = {plan};
