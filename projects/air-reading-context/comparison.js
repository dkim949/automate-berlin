"use strict";

const stations = [
  { id: "174", name: "Frankfurter Allee", type: "Traffic" },
  { id: "010", name: "Wedding", type: "Urban background" },
];

const berlin_clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin", hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
});

function berlin_label(instant) {
  const parts = Object.fromEntries(berlin_clock.formatToParts(instant).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:00`;
}

function hour_label(hour) {
  return String(hour).padStart(2, "0") + ":00";
}

/** Build seven local Messzeit labels, oldest first. Refuse ambiguous weeks. */
function make_week(date, hour) {
  const midnight = Date.parse(date + "T00:00:00Z");
  if (!/^20\d\d-\d\d-\d\d$/.test(date) || !Number.isFinite(midnight) ||
      new Date(midnight).toISOString().slice(0, 10) !== date ||
      !Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error("Choose a valid date in 2000–2099 and a whole hour.");
  }

  // UTC arithmetic only enumerates calendar dates. Berlin determines each offset.
  const dates = Array.from({ length: 7 }, (_, index) =>
    new Date(midnight - (6 - index) * 86400000).toISOString().slice(0, 10));
  const offsets = dates.map(day => {
    const local = day + "T" + hour_label(hour);
    const matches = ["+01:00", "+02:00"].filter(offset =>
      berlin_label(new Date(local + offset)) === local);
    if (matches.length !== 1) {
      throw new Error(`${day} at ${hour_label(hour)} occurs ${matches.length === 0 ? "zero times" : "twice"} in Berlin. Choose another week.`);
    }
    return matches[0];
  });
  if (new Set(offsets).size !== 1) {
    throw new Error("The Berlin UTC offset changes during these seven days. Choose a week with one offset.");
  }
  return { dates, hour, offset: offsets[0] };
}

function validate_manual_week(week, retrieved, now) {
  const local_now = berlin_label(now);
  const target = week.dates.at(-1) + "T" + hour_label(week.hour);
  if (target > local_now) throw new Error("The measurement time is still in the future in Berlin.");
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(retrieved) ||
      retrieved < week.dates.at(-1) || retrieved > local_now.slice(0, 10)) {
    throw new Error("Retrieval must be on or after the selected day and no later than today in Berlin.");
  }
}

function parse_value(input) {
  const value = input.trim();
  if (value === "") return null;
  if (!/^\d{1,3}([.,]\d)?$/.test(value)) {
    throw new Error("Enter 0–999.9 with at most one decimal place, or leave a gap blank.");
  }
  return Number(value.replace(",", "."));
}

/** Compare a single station to its own earlier observations. */
function compare_station(station, week, readings) {
  if (!stations.some(s => s.id === station.id && s.type === station.type)) {
    throw new Error("Unknown station or mismatched station type.");
  }
  const slots = new Map(week.dates.map(day => [day + "T" + hour_label(week.hour) + week.offset, null]));
  const seen = new Set();
  for (const row of readings) {
    if (row.id !== station.id || row.type !== station.type) {
      throw new Error("Station ID and station type must match throughout.");
    }
    if (row.unit !== "µg/m³" || row.pollutant !== "NO₂" || row.period !== "1h") {
      throw new Error("Only hourly NO₂ readings in µg/m³ can be compared.");
    }
    if (!slots.has(row.timestamp) || seen.has(row.timestamp)) {
      throw new Error("Check the date, hour and Berlin offset. Each timestamp must match exactly once.");
    }
    if (row.value !== null && (typeof row.value !== "number" || !Number.isInteger(row.value * 10) ||
        row.value < 0 || row.value > 999.9)) {
      throw new Error("Invalid reading. Use a number or an explicit gap.");
    }
    seen.add(row.timestamp);
    slots.set(row.timestamp, row.value);
  }
  const values = [...slots.values()];
  const target = values[6];
  const prior = values.slice(0, 6).filter(value => value !== null);
  // Keep the numerator in integer tenths until the final division.
  const sum = prior.reduce((total, value) => total + value * 10, 0);
  const mean = prior.length ? sum / (10 * prior.length) : null;
  const difference = target === null || !prior.length ? null :
    (target * 10 * prior.length - sum) / (10 * prior.length);
  return { ...station, values, target, mean, difference, count: prior.length };
}

function compare_snapshot(source, hour) {
  const week = make_week(source.date, hour);
  if (source.stations.length !== stations.length) throw new Error("Unexpected station columns.");
  const results = stations.map(station => {
    const column = source.stations.find(item => item.id === station.id);
    if (!column) throw new Error("Station column missing.");
    const rows = Object.entries(column.days).map(([date, values]) => ({
      id: column.id, type: column.type, unit: source.unit,
      period: source.period, pollutant: source.pollutant,
      timestamp: date + "T" + hour_label(hour) + source.offset, value: values[hour],
    }));
    return compare_station(station, week, rows);
  });
  return { week, results };
}

if (typeof module !== "undefined") {
  module.exports = { stations, make_week, validate_manual_week, parse_value, compare_station, compare_snapshot };
}
