"use strict";

const by_id = id => document.getElementById(id);
const day_format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const short_day = date => day_format.format(new Date(date + "T00:00Z"));
const long_day = date => short_day(date) + " " + date.slice(0, 4);
const zone = week => week.offset === "+01:00" ? "CET" : "CEST";
const clock = week => hour_label(week.hour) + " " + zone(week);
const decimal = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const number = value => decimal.format(value).replace("-", "−").replace(/^−0$/, "0");
const unit = "µg/m³";

function element(tag, text, class_name) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (class_name) node.className = class_name;
  return node;
}

function render_card(week, result, scale) {
  const card = by_id("station").content.firstElementChild.cloneNode(true);
  const find = selector => card.querySelector(selector);
  const traffic = result.type === "Traffic";
  card.className = traffic ? "traffic" : "background";
  find("use").setAttribute("href", traffic ? "#road" : "#trees");
  find("h2").textContent = result.name;
  find(".metadata").textContent = result.type + " · Station " + result.id;
  find(".target-label").textContent = short_day(week.dates[6]);
  for (const [selector, value] of [[".target", result.target], [".mean", result.mean], [".delta", result.difference]]) {
    const stat = find(selector);
    if (value === null) {
      stat.textContent = selector === ".delta" ? "N/A" : "Missing";
      stat.classList.add("empty");
    } else {
      const prefix = selector === ".delta" && value > 0 && number(value) !== "0" ? "+" : "";
      stat.append(prefix + number(value), element("small", unit));
    }
  }

  const chart = find(".chart");
  chart.setAttribute("aria-label", `Provisional hourly NO₂ at ${clock(week)}, ${unit}`);
  result.values.forEach((value, index) => {
    const day = short_day(week.dates[index]);
    const item = document.createElement("li");
    const bar = element("div", "", "bar");
    if (value === null) bar.classList.add("missing");
    else bar.style.height = (value / scale * 100) + "%";
    bar.append(element("span", value === null ? "–" : number(value)));
    const label = `${day}, ${clock(week)} · ${value === null ? "Missing" : value + " " + unit}`;
    item.title = label;
    item.setAttribute("aria-label", label);
    item.append(bar, element("span", day, "day"));
    chart.append(item);
  });
  const gaps = week.dates.filter((_, i) => result.values[i] === null).map(short_day);
  find(".count").textContent = `${result.count} of 6 prior days`;
  find(".gap").textContent = gaps.length === 0 ? "No gaps" :
    gaps.length === 1 ? gaps[0] + " missing" : gaps.length + " missing";
  if (gaps.length) find(".gap").classList.add("has-gaps");
  return card;
}

function station_note(week, result) {
  const gaps = week.dates.filter((_, i) => result.values[i] === null).map(short_day);
  const target = result.target === null ? "missing" : number(result.target) + " " + unit;
  const mean = result.mean === null ? "unavailable" : number(result.mean) + " " + unit;
  const missing = gaps.length ? " Missing on " + gaps.join(", ") + "." : "";
  return `${result.name} (${result.id}, ${result.type.toLowerCase()}) · ${target}. Prior mean ${mean} (${result.count}/6 days).${missing}`;
}

const attribution = "luftdaten.berlin.de - Berliner Luftgütemessnetz / ";
const credit = "SenMVKU · https://daten.berlin.de/datensaetze/luftdaten-berlin\ndl-de/by-2-0 · https://www.govdata.de/dl-de/by-2-0\nChanged by selecting, reformatting and calculating station means and differences.";
let note = "";
let manual = null;

function render({ week, results, retrieved }) {
  const is_manual = Boolean(retrieved);
  const mode = is_manual ? "Manual entry" : "Offline snapshot";
  const date = week.dates[6];
  const access = (retrieved || snapshot.date).split("-").reverse().join(".");
  by_id("error").hidden = true;
  by_id("date").textContent = long_day(date);
  by_id("picker").hidden = is_manual;
  by_id("manual-hour").hidden = !is_manual;
  by_id("manual-hour").textContent = clock(week) + " · Manual";
  by_id("restore").hidden = !is_manual;
  by_id("enter").querySelector("span").textContent = is_manual ? "Edit readings" : "Enter readings";
  const scale = Math.max(1, ...results.flatMap(result => result.values));
  by_id("charts").replaceChildren(...results.map(result => render_card(week, result, scale)));

  const context = `${mode} · Provisional NO₂ · ${long_day(date)} at ${clock(week)} (UTC${week.offset})`;
  const lines = results.map(result => station_note(week, result));
  by_id("note-text").replaceChildren(element("p", context, "context"), ...lines.map(line => element("p", line)));
  by_id("origin").textContent = mode + " · " + attribution + access;
  note = [context, "Same hour on " + week.dates[0] + " through " + week.dates[5] + " for each prior mean.",
    ...lines, "Check the source for revisions before sharing.", attribution + access, credit].join("\n");
  by_id("copy-feedback").textContent = "";
  by_id("evidence").hidden = false;
}

function show_snapshot() {
  try {
    render(compare_snapshot(snapshot, Number(by_id("hour").value)));
  } catch (error) {
    by_id("charts").replaceChildren();
    by_id("evidence").hidden = true;
    by_id("origin").textContent = "";
    by_id("error").hidden = false;
    by_id("error").textContent = "Comparison stopped. " + error.message;
  }
}

by_id("copy-note").onclick = async () => {
  const feedback = by_id("copy-feedback");
  try {
    await navigator.clipboard.writeText(note);
    feedback.textContent = "Copied with dates, provisional status and sources.";
  } catch {
    const field = element("textarea", note);
    field.readOnly = true;
    field.setAttribute("aria-label", "Note with source credit");
    feedback.replaceChildren("Copy the selected note with your device’s copy command.", field);
    field.select();
  }
};

by_id("about").onclick = () => by_id("method").showModal();
document.querySelectorAll(".close").forEach(button => {
  button.onclick = () => button.closest("dialog").close();
});

for (let hour = 0; hour < 24; hour++) {
  if (hour < 23) by_id("hour").add(new Option(hour_label(hour) + " CET", hour));
  by_id("entry-hour").add(new Option(hour_label(hour), hour));
}
by_id("hour").value = "15";
by_id("hour").onchange = show_snapshot;
by_id("restore").onclick = show_snapshot;

// Inputs are keyed by station and full timestamp, so changing the week cannot
// silently move a reading to a different date, hour or station.
let draft_week;
let draft;
function row_key(station, date) {
  return station.id + "/" + date + "T" + hour_label(draft_week.hour) + draft_week.offset;
}

function build_inputs() {
  const grid = by_id("cells");
  grid.replaceChildren(element("b", "Date"), ...stations.map(s => element("b", s.id + " · " + s.name)));
  for (const day of draft_week.dates) {
    grid.append(element("span", short_day(day)));
    for (const station of stations) {
      const key = row_key(station, day);
      const input = document.createElement("input");
      input.inputMode = "decimal";
      input.placeholder = "Missing";
      input.value = draft.get(key) || "";
      input.setAttribute("aria-label", `${station.name} ${day} ${clock(draft_week)} in ${unit}`);
      input.oninput = () => {
        draft.set(key, input.value);
        by_id("confirm").checked = false;
      };
      grid.append(input);
    }
  }
}

by_id("enter").onclick = () => {
  draft = new Map(manual?.values);
  by_id("entry-date").value = manual?.date || snapshot.date;
  by_id("entry-hour").value = manual?.hour ?? by_id("hour").value;
  by_id("retrieved").value = manual?.retrieved || berlin_label(new Date()).slice(0, 10);
  by_id("setup").hidden = false;
  by_id("entries").hidden = true;
  by_id("setup-error").textContent = "";
  by_id("editor").showModal();
};

by_id("setup").onsubmit = event => {
  event.preventDefault();
  try {
    const date = by_id("entry-date").value;
    const retrieved = by_id("retrieved").value;
    draft_week = make_week(date, Number(by_id("entry-hour").value));
    validate_manual_week(draft_week, retrieved, new Date());
    by_id("entry-info").textContent = `${long_day(date)} and six prior days at ${clock(draft_week)} (UTC${draft_week.offset}). Enter provisional NO₂ in ${unit}. Leave gaps blank.`;
    build_inputs();
    by_id("setup").hidden = true;
    by_id("entries").hidden = false;
    by_id("confirm").checked = false;
    by_id("entry-error").textContent = "";
    by_id("cells").querySelector("input").focus();
  } catch (error) {
    by_id("setup-error").textContent = error.message;
  }
};

by_id("back").onclick = () => {
  by_id("entries").hidden = true;
  by_id("setup").hidden = false;
  by_id("setup-error").textContent = "";
  by_id("entry-date").focus();
};

by_id("entries").onsubmit = event => {
  event.preventDefault();
  try {
    validate_manual_week(draft_week, by_id("retrieved").value, new Date());
    const values = new Map();
    const inputs = by_id("cells").querySelectorAll("input");
    const results = stations.map((station, column) => {
      const rows = draft_week.dates.map((day, index) => {
        const key = row_key(station, day);
        const input = inputs[index * stations.length + column];
        let value;
        try {
          value = parse_value(input.value);
        } catch (error) {
          input.focus();
          throw new Error(station.name + ", " + short_day(day) + ". " + error.message);
        }
        values.set(key, input.value);
        return { ...station, timestamp: key.split("/")[1], unit, period: "1h", pollutant: "NO₂", value };
      });
      return compare_station(station, draft_week, rows);
    });
    const retrieved = by_id("retrieved").value;
    manual = { values, retrieved, date: draft_week.dates[6], hour: draft_week.hour };
    render({ week: draft_week, results, retrieved });
    by_id("editor").close();
  } catch (error) {
    by_id("entry-error").textContent = error.message;
  }
};

show_snapshot();
