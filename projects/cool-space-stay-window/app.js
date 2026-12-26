"use strict";

const element = id => document.getElementById(id);
const { berlin_day, calendar, minutes, evaluate, valid_hours } = comparison;
const checks = new Map();
const manual = element("manual");
const fields = manual.elements;
const review = element("review");
const filters = document.querySelectorAll("[data-filter]");
const access_labels = { unknown: "Unknown", yes: "Yes", limited: "Limited", no: "No" };
const day_notes = {
  regular: "",
  summer: "Berlin summer break · Wassertor closes at 16:00 on listed opening days.",
  holiday: "Berlin public holiday · Only explicit holiday hours are shown.",
  eve: "Year-end exceptions · Regular hours are withheld.",
  unknown: "Outside the 2026–27 calendar · Check holidays and special hours manually."
};
const fit_labels = { full: "Full span", partial: "Partial", none: "No overlap", unknown: "Unknown" };
let filter = "all";
let active_venue;
let active_plan;

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
}

function pretty_date(date, weekday = "short") {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC", weekday: weekday || undefined, day: "numeric", month: "short", year: "numeric"
  });
}

function plan_values() {
  return { date: element("date").value, start: element("start").value, end: element("end").value };
}

function check_key(venue, plan) {
  return venue.id + "/" + plan.date;
}

function access_status(value, kind) {
  const symbol = { yes: "check", no: "close", limited: "limited", unknown: "unknown" }[value];
  return `<div class="status ${value}"><span class="mobile">${kind}</span>
    ${icon(symbol)}${access_labels[value]}</div>`;
}

function time_scale(plan, rows) {
  const times = [plan.start, plan.end, ...rows.flatMap(row => row.result.hours.flat())].map(minutes);
  const first = Math.floor(Math.min(480, ...times) / 60);
  const last = Math.ceil(Math.max(1200, ...times) / 60);
  const step = Math.ceil((last - first) / 4);
  const position = value => (value / 60 - first) * 100 / (last - first);
  const ticks = [];
  for (let hour = first; hour <= last - 2; hour += step) {
    ticks.push(`<span style="left:${position(hour * 60)}%">${String(hour).padStart(2, "0")}:00</span>`);
  }
  element("scale").innerHTML = ticks.join("") + `<span style="left:100%">${last}:00</span>`;
  return (pair, type) => {
    const left = Math.max(0, position(minutes(pair[0])));
    const right = Math.min(100, position(minutes(pair[1])));
    if (right <= left) return "";
    return `<i class="${type}" style="left:${left}%;width:${right - left}%"></i>`;
  };
}

function format_hours(hours) {
  return hours.map(pair => pair.join("–")).join(" / ");
}

function row_html({ venue, result }, plan, bar) {
  const { manual, hours, entry, route, fit, ref, match, reason } = result;
  const label = manual ? reason : ref.note || fit_labels[fit];
  const extra = !manual && ref.note && fit !== "unknown" ? " · " + fit_labels[fit] : "";
  const style = match ? "match" : manual || ref.conflict ? "warn" : fit;
  return `<article id="room_${venue.id}" class="row${match ? " matched" : ""}">
    <div><h3>${venue.name}</h3><span class="address">${venue.street}</span></div>
    <div class="hours">
      <div class="track" aria-hidden="true">
        ${hours.map(pair => bar(pair, ref.conflict && !manual ? "disputed" : "period")).join("")}
        ${bar([plan.start, plan.end], "stay")}
      </div>
      <div class="caption">
        <span>${manual ? "Yours · " : ""}${format_hours(hours)}</span>
        <strong class="${style}">${label}${extra}</strong>
      </div>
    </div>
    ${access_status(entry, "Wheelchair entry")}
    ${access_status(route, "Indoor route")}
    <button class="review" data-id="${venue.id}" aria-label="Review ${venue.name}" aria-haspopup="dialog">
      Review ${icon("arrow")}
    </button>
  </article>`;
}

function render() {
  const plan = plan_values();
  const length = minutes(plan.end) - minutes(plan.start);
  const error = !plan.date || plan.date.length !== 10 || !Number.isFinite(length)
    ? "Enter a date and both times." : length <= 0
    ? "Departure must be after arrival on the same day." : "";
  const duration = [length >= 60 && Math.floor(length / 60) + "h", length % 60 && length % 60 + "m"];
  element("duration").textContent = error ? "—" : duration.filter(Boolean).join(" ");
  element("error").textContent = error;
  element("error").hidden = !error;
  element("results").hidden = Boolean(error);
  if (error) return;

  const today = berlin_day(new Date());
  const notice = [plan.date < today ? "Past date · Reference only." : "", day_notes[calendar(plan.date)]].filter(Boolean).join(" ");
  element("day_notice").textContent = notice;
  element("day_notice").hidden = !notice;
  const rows = snapshot.venues.map(venue => ({
    venue, result: evaluate(venue, plan, today, checks.get(check_key(venue, plan)))
  }));
  function rank({ result }) {
    return result.match ? -1 : { full: 0, partial: 1, none: 2, unknown: 3 }[result.fit];
  }
  rows.sort((a, b) => rank(a) - rank(b));
  const groups = {
    all: rows,
    full: rows.filter(row => row.result.fit === "full"),
    checked: rows.filter(row => row.result.manual)
  };
  for (const button of filters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
    button.querySelector("span").textContent = groups[button.dataset.filter].length;
  }
  const matches = rows.filter(row => row.result.match).length;
  element("summary").textContent = pretty_date(plan.date) + " · " + plan.start + "–" + plan.end +
    " · " + matches + (matches === 1 ? " room fits" : " rooms fit") + " your checks";
  const bar = time_scale(plan, rows);
  const empty = filter === "checked" ? "No checks yet for this date. Select All rooms, then Review." :
    rows.some(row => row.result.fit === "unknown")
      ? "No room is confirmed for the full stay. Some hours are still unverified; select All rooms and check with the venue."
      : "No single room spans the requested times. Try a shorter stay or select All rooms to review the listings.";
  element("rooms").innerHTML = groups[filter].map(row => row_html(row, plan, bar)).join("") ||
    `<p class="empty">${empty}</p>`;
}

function toggle_second() {
  const split = fields.split.checked;
  element("second").hidden = !split;
  fields.reopen.required = fields.reclose.required = split;
}

function open_review(venue) {
  active_venue = venue;
  active_plan = plan_values();
  const date = active_plan.date;
  const ref = comparison.reference(venue, date);
  const previous = checks.get(check_key(venue, active_plan));
  element("venue_title").textContent = venue.name;
  element("address").textContent = venue.street + ", Berlin";
  element("reference").textContent = ["Reference", format_hours(ref.hours), ref.note].filter(Boolean).join(" · ");
  element("access").textContent = "Listed wheelchair entry · " + access_labels[venue.entry] + " / Indoor route · Unknown";
  element("note").textContent = venue.note;
  const links = {
    "District overview": "https://www.berlin.de/hitzeschutz/bezirksaktivitaeten/" + venue.district + "/",
    ...venue.links
  };
  element("links").replaceChildren(...Object.entries(links).map(([label, url]) => {
    const link = document.createElement("a");
    link.textContent = label + " ↗";
    link.href = url;
    link.target = "_blank";
    link.rel = "noreferrer";
    return link;
  }));
  element("visit").textContent = pretty_date(date);
  manual.reset();
  fields.reviewed.max = berlin_day(new Date());
  fields.reviewed.value = previous?.reviewed || fields.reviewed.max;
  fields.source.value = previous?.source || "";
  fields.entry.value = previous?.entry || "unknown";
  fields.route.value = previous?.route || "unknown";
  fields.confirmed.checked = Boolean(previous?.confirmed);
  fields.split.checked = previous?.hours.length === 2;
  if (previous) {
    [fields.open.value, fields.close.value] = previous.hours[0];
    if (fields.split.checked) [fields.reopen.value, fields.reclose.value] = previous.hours[1];
  }
  toggle_second();
  element("clear").hidden = !previous;
  element("manual_error").hidden = true;
  review.showModal();
  review.scrollTop = 0;
}

function finish_review() {
  review.close();
  filter = "all";
  render();
  document.querySelector(`[data-id="${active_venue.id}"]`).focus();
}

manual.addEventListener("submit", event => {
  event.preventDefault();
  const hours = [[fields.open.value, fields.close.value]];
  if (fields.split.checked) hours.push([fields.reopen.value, fields.reclose.value]);
  if (!valid_hours(hours) || (hours.length === 2 && hours[1][0] < hours[0][1])) {
    element("manual_error").textContent = "Each closing must follow opening. Put the two periods in order without overlap.";
    element("manual_error").hidden = false;
    return;
  }
  checks.set(check_key(active_venue, active_plan), {
    date: active_plan.date, reviewed: fields.reviewed.value, source: fields.source.value,
    entry: fields.entry.value, route: fields.route.value, confirmed: fields.confirmed.checked, hours
  });
  finish_review();
});

for (const select of [fields.entry, fields.route]) {
  for (const [value, label] of Object.entries(access_labels)) select.add(new Option(label, value));
}
fields.split.addEventListener("change", toggle_second);
element("clear").addEventListener("click", () => {
  checks.delete(check_key(active_venue, active_plan));
  finish_review();
});
element("about").addEventListener("click", () => element("sources").showModal());
for (const button of document.querySelectorAll(".dismiss")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}
for (const button of filters) {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    render();
  });
}
element("rooms").addEventListener("click", event => {
  const button = event.target.closest("[data-id]");
  if (button) open_review(snapshot.venues.find(venue => venue.id === Number(button.dataset.id)));
});
element("planner").addEventListener("input", render);
element("updated").textContent = pretty_date(snapshot.updated, null);
element("source_dates").textContent = "Updated " + pretty_date(snapshot.updated, null) +
  ", retrieved " + pretty_date(snapshot.retrieved, null) + ".";
const next_day = new Date(berlin_day(new Date()) + "T00:00:00Z");
do {
  next_day.setUTCDate(next_day.getUTCDate() + 1);
} while ([0, 6].includes(next_day.getUTCDay()));
element("date").value = next_day.toISOString().slice(0, 10);
render();
let last_day = berlin_day(new Date());
function refresh_day() {
  if (berlin_day(new Date()) !== last_day) {
    last_day = berlin_day(new Date());
    render();
  }
}
window.addEventListener("focus", refresh_day);
window.setInterval(refresh_day, 60000);
