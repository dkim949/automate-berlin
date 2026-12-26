"use strict";

// Keep the snapshot and the basket aligned by owner, independent of display order.
const branches = {
  schiller: "Schiller-Bibliothek",
  luisenbad: "Bibliothek am Luisenbad",
  hansa: "Hansabibliothek",
  schaeffer: "Philipp-Schaeffer-Bibliothek",
};

const policy = {
  checked_on: "2026-12-12",
  review_on: "2027-01-12",
  transport_cents: 100,
  max_books: 60,
};

/** @param {Date} date @returns {boolean} Whether the local review window is open. */
function in_review_window(date) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return false;
  const day = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
  return day >= policy.checked_on && day < policy.review_on;
}

/**
 * Compare whole baskets. Never silently omit an unknown owner or special item.
 * @param {Record<string, string>} counts Raw count field values, one per owner.
 * @param {string} destination Single drop-off branch.
 * @param {boolean} ordinary Whether all books are in scope.
 * @param {Date} date Date to check in Berlin.
 * @param {boolean} [confirmed] User rechecked the same terms for this session.
 * @returns {{status:string, total?:number, stops?:number, split_cents?:number,
 *   transported?:number, cost_cents?:number, prices?:Record<string, number>}}
 */
function compare(counts, destination, ordinary, date, confirmed = false) {
  if (ordinary !== true) return { status: "exception" };
  const owners = Object.keys(branches);
  if (!owners.includes(destination) || !counts || typeof counts !== "object" ||
      Object.keys(counts).length !== owners.length ||
      !owners.every(owner => Object.hasOwn(counts, owner))) {
    return { status: "unknown" };
  }

  let total = 0;
  let stops = 0;
  for (const owner of owners) {
    const value = counts[owner];
    if (typeof value !== "string" || !/^[0-9]+$/.test(value)) {
      return { status: "invalid" };
    }
    const count = Number(value);
    total += count;
    if (count > 0) stops++;
  }
  if (total > policy.max_books) return { status: "limit" };
  if (!total) return { status: "empty" };
  if (!in_review_window(date) && confirmed !== true) return { status: "stale" };

  const prices = {};
  for (const owner of owners) {
    prices[owner] = (total - Number(counts[owner])) * policy.transport_cents;
  }
  return {
    status: "ok", total, stops, split_cents: 0,
    transported: total - Number(counts[destination]),
    cost_cents: prices[destination], prices,
  };
}

if (typeof module !== "undefined") {
  module.exports = { branches, policy, in_review_window, compare };
}
