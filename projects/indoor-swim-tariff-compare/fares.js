"use strict";

// Deliberately fictional. Never use these to fill a missing adult fare.
const example_rates = {
  sse: [550, 800, 1200],
  mitte: [400, 600, 950],
};

// Full-day exceptions only, from the two holiday weeks on the Mitte page.
// Absence from this list says nothing about a pool's opening status.
const mitte_closures = new Set([
  "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01",
]);

/** @param {string} day @returns {boolean} */
function valid_date(day) {
  if (typeof day !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)) return false;
  const stamp = Date.parse(day);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === day;
}

/** @param {string} amount @returns {number|null} Positive euro cents. */
function cents(amount) {
  if (typeof amount !== "string") return null;
  const parts = /^(\d{1,3})(?:[,.](\d{1,2}))?$/.exec(amount.trim());
  if (!parts) return null;
  return Number(parts[1]) * 100 + Number((parts[2] || "").padEnd(2, "0")) || null;
}

/**
 * @typedef {{status: string, prices: string[]}} PoolInput
 * @typedef {{from: string, through: string, sse: PoolInput, mitte: PoolInput}} ManualRates
 * @typedef {{price: number, extra: number|null, increase: number|null}} Quote
 * @typedef {{example: boolean, limit: number|null, minutes: number, sse: Quote,
 *   mitte: Quote, difference: number}} Comparison
 */

/**
 * Check the common tariff window and dated scope before returning either price.
 * @param {ManualRates|undefined} rates
 * @param {string} day
 * @returns {{error: string}|{sse: number[], mitte: number[]}}
 */
function checked_rates(rates, day) {
  if (!valid_date(rates?.from) || !valid_date(rates?.through) || rates.from > rates.through) {
    return {error: "Enter the first and last dates covered by both tariffs, in order."};
  }
  if (day < rates.from || day > rates.through) {
    return {error: "Your visit falls outside the confirmed dates. Check both tariffs again."};
  }
  const prices = {};
  for (const [id, name] of [["sse", "SSE"], ["mitte", "Stadtbad Mitte"]]) {
    const pool = rates[id];
    if (pool?.status === "closed") return {error: name + " is marked closed or restricted. Choose another visit."};
    if (pool?.status === "other") return {error: name + " has a different tariff. Check with BBB directly."};
    if (pool?.status !== "matches") return {error: "Check public swimming and the adult tariff at " + name + " for this date."};
    if (!Array.isArray(pool.prices) || pool.prices.length !== 3) {
      return {error: "Enter all three prices for " + name + "."};
    }
    const row = Array.from(pool.prices, cents);
    if (row.includes(null)) return {error: "Enter positive prices for " + name + " with up to two decimals (e.g. 5,20)."};
    if (row[0] > row[1] || row[1] > row[2]) {
      return {error: "Check the order of the " + name + " prices. A longer ticket costs less."};
    }
    prices[id] = row;
  }
  return prices;
}

/**
 * @param {string} day Berlin calendar day.
 * @param {string} duration Total minutes inside.
 * @returns {string} Empty when the visit passes the offline checks.
 */
function visit_error(day, duration) {
  if (!valid_date(day)) return "Choose a valid visit date.";
  if (day < "2025-05-05") return "The indoor time bands started on 5 May 2025. Choose a later visit.";
  if (mitte_closures.has(day)) {
    return "Stadtbad Mitte lists a holiday closure for this date. Check the latest notice or choose another day.";
  }
  if (!valid_minutes(duration)) return "Enter a whole number of minutes from 1 to 360.";
  return "";
}

/** @param {string} duration @returns {boolean} */
function valid_minutes(duration) {
  return typeof duration === "string" && /^\d{1,3}$/.test(duration)
    && Number(duration) >= 1 && Number(duration) <= 360;
}

/**
 * Compare one standard adult admission for the same stay in both pools.
 * @param {{day: string, duration: string, mode: string, rates?: ManualRates}} visit
 * @returns {{error: string}|Comparison}
 */
function compare({day, duration, mode, rates}) {
  const error = visit_error(day, duration);
  if (error) return {error};
  if (mode !== "example" && mode !== "manual") return {error: "Choose a price source."};
  const example = mode === "example";
  let prices = example_rates;
  if (!example) {
    const checked = checked_rates(rates, day);
    if ("error" in checked) return checked;
    prices = checked;
  }

  const minutes = Number(duration);
  const tier = minutes <= 90 ? 0 : minutes <= 150 ? 1 : 2;
  const limit = [90, 150, null][tier];
  const quote = row => ({
    price: row[tier],
    extra: limit === null ? null : row[tier + 1] - row[tier],
    increase: tier === 0 ? null : row[tier] - row[tier - 1],
  });
  const sse = quote(prices.sse);
  const mitte = quote(prices.mitte);
  return {example, minutes, limit, sse, mitte, difference: Math.abs(sse.price - mitte.price)};
}

if (typeof module !== "undefined") module.exports = {compare};
