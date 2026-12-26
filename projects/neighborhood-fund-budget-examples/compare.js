"use strict";

const comparison = (() => {
  const euros = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

  /** @param {number} cents @returns {string} */
  function money(cents) {
    return Number.isSafeInteger(cents) && cents >= 0 ? euros.format(cents / 100) : "Betrag nicht belegt";
  }

  /** @param {typeof examples} rows @param {string} theme @param {string} area @param {string} year @returns {typeof examples} */
  function select(rows, theme, area = "", year = "") {
    return rows.filter(row => row.theme === theme &&
      (!area || row.areas.includes(area)) && (!year || String(row.year) === year));
  }

  /** @param {string} text @returns {number|null} Positive euro amounts in cents, or null on invalid input. */
  function parse_cents(text) {
    const value = text.trim();
    if (!/^(?:\d+|[1-9]\d{0,2}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value)) return null;
    const [whole, fraction = ""] = value.replaceAll(".", "").split(",");
    const cents = Number(whole + fraction.padEnd(2, "0"));
    return Number.isSafeInteger(cents) && cents > 0 && cents <= 9999999999 ? cents : null;
  }

  /** @param {string} total @param {string} request @returns {{error?: string, field?: string, requested?: number, remaining?: number}} */
  function plan(total, request) {
    const cost = parse_cents(total);
    const requested = parse_cents(request);
    if (total.trim() && cost === null) return { error: "Gesamtkosten", field: "total" };
    if (request.trim() && requested === null) return { error: "Förderwunsch", field: "request" };
    if (requested === null) return {};
    if (cost === null) return { requested };
    if (requested > cost) return { error: "excess", field: "request" };
    return { requested, remaining: cost - requested };
  }

  /** @param {number} requested @param {number} award @returns {string} */
  function difference(requested, award) {
    if (!Number.isSafeInteger(award) || award < 0) return "Differenz nicht berechenbar.";
    if (requested === award) return "Euer Wunsch entspricht diesem Betrag.";
    return `Euer Wunsch liegt ${money(Math.abs(requested - award))} ${requested > award ? "darüber" : "darunter"}.`;
  }

  return { money, select, parse_cents, plan, difference };
})();

if (typeof module !== "undefined") module.exports = comparison;
