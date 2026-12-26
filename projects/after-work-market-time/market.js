"use strict";

/**
 * @typedef {{name: string, opens: string, closes: string, status: string, date: string}} Market
 * @typedef {{date: string, arrival: string, duration: number}} Plan
 * @typedef {{market: Market, state: string, available?: number, spare?: number,
 *            latest?: number, wait?: number}} Result
 */

/** @param {string} value Berlin wall time. @returns {number} Minutes since midnight or NaN. */
function minutes(value) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

/** @param {number} value Same-day minute. @returns {string} */
function clock(value) {
  const part = n => String(n).padStart(2, "0");
  return part(Math.floor(value / 60)) + ":" + part(value % 60);
}

/** @param {string} date Local calendar date, YYYY-MM-DD. @returns {string} */
function day_kind(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "invalid";
  const day = new Date(date + "T00:00:00Z");
  if (isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return "invalid";

  // Only these two Berlin calendar years were checked. Never extrapolate.
  const easter = {2026: "04-05", 2027: "03-28"}[day.getUTCFullYear()];
  if (!easter) return "uncovered";
  const offset = (day.getTime() - Date.parse(date.slice(0, 5) + easter + "T00:00:00Z")) / 86400000;
  const fixed = ["01-01", "03-08", "05-01", "10-03", "12-25", "12-26"];
  if (fixed.includes(date.slice(5)) || [-2, 1, 39, 50].includes(offset)) return "holiday";
  if (["12-24", "12-31"].includes(date.slice(5))) return "special";
  return "ordinary";
}

/** @param {Plan} plan @returns {string} Empty when usable. */
function plan_error({date, arrival, duration}) {
  if (day_kind(date) === "invalid") return "Bitte ein gültiges Datum wählen.";
  if (!Number.isFinite(minutes(arrival))) return "Bitte eine Ankunftszeit eingeben.";
  if (!Number.isInteger(duration) || duration < 1 || duration > 1440)
    return "Bitte 1 bis 1440 ganze Minuten eingeben.";
  return "";
}

/** @param {Market} market @returns {boolean} */
function valid_hours(market) {
  return minutes(market.opens) < minutes(market.closes);
}

/**
 * Compare one date-bound, manually checked interval. Waiting never counts as shopping.
 * @param {Plan} plan
 * @param {Market} market
 * @returns {Result}
 */
function evaluate_market(plan, market) {
  if (plan_error(plan)) return {market, state: "invalid"};
  if (market.date !== plan.date) return {market, state: "unknown"};
  if (market.status === "cancelled") return {market, state: "cancelled"};
  if (market.status !== "dated" &&
      !(market.status === "regular" && day_kind(plan.date) === "ordinary")) {
    return {market, state: "unknown"};
  }
  if (!valid_hours(market)) return {market, state: "invalid"};

  const arrival = minutes(plan.arrival);
  const opens = minutes(market.opens);
  const closes = minutes(market.closes);
  const available = Math.max(0, closes - Math.max(arrival, opens));
  const spare = available - plan.duration;
  const latest = closes - plan.duration;
  const state = arrival >= closes ? "ended" : spare >= 0 ? "fits" : "short";
  return {market, state, available, spare, latest: latest >= opens ? latest : undefined,
    wait: Math.max(0, opens - arrival)};
}

/**
 * Keep input order for ties. The first two fits are the first choice and backup.
 * @param {Plan} plan
 * @param {Market[]} markets
 * @returns {Result[]}
 */
function compare_markets(plan, markets) {
  return markets.map(market => evaluate_market(plan, market))
    .sort((a, b) => (b.spare ?? -Infinity) - (a.spare ?? -Infinity));
}

if (typeof module !== "undefined") {
  module.exports = {minutes, clock, day_kind, plan_error, valid_hours, evaluate_market, compare_markets};
}
