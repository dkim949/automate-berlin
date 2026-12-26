"use strict";

const by_id = id => document.getElementById(id);
const berlin_date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" });
const label_date = (iso, style = "long") => new Date(iso + "T12:00Z").toLocaleDateString("de-DE", {
  weekday: style, day: "numeric", month: style, year: "numeric", timeZone: "Europe/Berlin"
});
const hours = slot => slot.start + "–" + slot.end;
const source_name = by_id("course-name").textContent;
const source_provider = by_id("provider").textContent;
const rows = by_id("rows");
const plans = {
  example: [
    {date: "2027-01-25", start: "13:00", end: "21:00"},
    {date: "2027-01-26", start: "06:00", end: "10:30"},
    {date: "2027-02-03", start: "11:00", end: "19:00"}
  ],
  personal: [{}]
};
let plan = "example";

function read_shifts() {
  return Array.from(rows.children, row => {
    const [date, start, end, overnight] = row.querySelectorAll("input");
    return {date: date.value, start: start.value, end: end.value, overnight: overnight.checked};
  });
}

function label_rows() {
  Array.from(rows.children).forEach((row, i) => {
    const names = ["Datum", "Von", "Bis", "Ende am Folgetag (+1)", "Entfernen"];
    row.querySelectorAll("input,button").forEach((control, j) => {
      control.setAttribute("aria-label", names[j] + " · Schicht " + (i + 1));
    });
  });
}

function add_row(slot) {
  const row = by_id("row").content.firstElementChild.cloneNode(true);
  const [date, start, end, overnight] = row.querySelectorAll("input");
  date.value = slot.date || "";
  start.value = slot.start || "";
  end.value = slot.end || "";
  overnight.checked = Boolean(slot.overnight);
  row.querySelector("button").onclick = () => {
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    label_rows();
    (next?.querySelector("input") || by_id("add")).focus();
    render();
  };
  rows.append(row);
  return date;
}

function select_plan(key) {
  if (key !== plan) plans[plan] = read_shifts();
  plan = key;
  for (const id of Object.keys(plans)) by_id(id).setAttribute("aria-pressed", id === plan);
  by_id("shift-hint").textContent = key === "example"
    ? "Fiktive Schichten zum Ausprobieren. Für eigene Zeiten wähle „Mein Plan“."
    : "Trage jede Schicht einzeln ein. Der Vergleich aktualisiert sich automatisch.";
  rows.replaceChildren();
  plans[key].forEach(add_row);
  label_rows();
  render();
}

function minutes(time) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

// Draw the portion of a night shift that falls on the meeting date.
function draw_hit({session, shift, start, end}) {
  const course_start = minutes(session.start);
  const course_end = minutes(session.end);
  const work_start = shift.date === session.date ? minutes(shift.start) : 0;
  const work_end = shift.overnight && shift.date === session.date ? 1440 : minutes(shift.end);
  const left = Math.floor(Math.min(course_start, work_start) / 60) * 60;
  const right = Math.ceil(Math.max(course_end, work_end) / 60) * 60;
  const percent = value => value / (right - left) * 100 + "%";
  function bar(node, from, to) {
    node.style.left = percent(from - left);
    node.style.width = percent(to - from);
  }
  bar(by_id("course-bar"), course_start, course_end);
  bar(by_id("work-bar"), work_start, work_end);
  document.querySelectorAll(".rail i").forEach(node => bar(node, minutes(start), minutes(end)));
  by_id("course-hours").textContent = hours(session);
  const shift_date = shift.overnight ? shift.date.slice(8) + "." + shift.date.slice(5, 7) + ". " : "";
  by_id("work-hours").textContent = shift_date + hours(shift) + (shift.overnight ? " (+1)" : "");
  const axis = by_id("axis");
  axis.replaceChildren();
  for (const value of [left, (left + right) / 2, right]) {
    const tick = document.createElement("span");
    tick.textContent = value === 1440 ? "24:00" : hhmm(value);
    axis.append(tick);
  }
}

function show_schedule({sessions, hits, status}) {
  const affected = new Set(hits.map(hit => hit.session)).size;
  by_id("totals").textContent = sessions.length + (sessions.length === 1 ? " Kurstermin" : " Kurstermine");
  by_id("hits").textContent = (status === "unknown" ? "Unklar" : "") +
    (affected ? (status === "unknown" ? " · " : "") + affected + " mit Konflikt" : "");
  const list = by_id("appointments");
  list.replaceChildren();
  for (const session of sessions) {
    const overlaps = hits.filter(hit => hit.session === session);
    const line = document.createElement("div");
    const date = document.createElement("b");
    const description = document.createElement("span");
    date.textContent = label_date(session.date, "short") + " · " + hours(session);
    description.textContent = overlaps.length
      ? "Konflikt " + overlaps.map(hours).join(", ")
      : status === "unknown" ? "Unklar" : "Keine Überschneidung";
    if (overlaps.length) line.className = "affected";
    line.append(date, description);
    list.append(line);
  }
}

function render() {
  const course = by_id("custom").hidden ? snapshot : {
    sessions: parse_sessions(by_id("meetings").value),
    expected: by_id("expected").valueAsNumber
  };
  const today = berlin_date.format(new Date());
  const result = check(course, read_shifts(), today);
  const {status, hits, issues} = result;
  const hit = hits.find(row => row.session.date >= today);
  const past = hits.some(row => row.session.date < today);
  const unknown = status === "unknown";
  by_id("scope").textContent = plan === "example" ? "Beispiel" : "Mein Plan";
  by_id("status").textContent = unknown ? "Ergebnis unklar" : hit ? "Nächster Konflikt" : "Abgleich";
  by_id("status").dataset.state = status;
  by_id("issues").hidden = !issues.length;
  by_id("issues").textContent = issues.slice(0, 3).join(" ") + (issues.length > 3 ? " Weitere Eingaben prüfen." : "");
  by_id("graphic").hidden = !hit;
  if (hit) {
    by_id("headline").textContent = label_date(hit.session.date);
    by_id("overlap").textContent = (unknown ? "Bekannte Überschneidung · " : "Überschneidung · ") + hours(hit) + " Uhr";
    draw_hit(hit);
  } else {
    by_id("headline").textContent = unknown ? "Angaben prüfen" : past ? "Nur vergangene Überschneidungen" : "Keine Überschneidung";
    by_id("overlap").textContent = unknown ? "Der Vergleich ist unvollständig." : past ? "Vergangene Konflikte stehen in der Terminliste." : "Für die eingegebenen Schichten und gelisteten Termine.";
  }
  by_id("action").textContent = unknown
    ? (hit ? "Ein früherer Konflikt ist möglich. Prüfe die Angaben vor der Anmeldung." : "Fehlende Angaben bedeuten keine freie Zeit.")
    : hit ? "Prüfe vor der Anmeldung, ob du die Schicht tauschen kannst."
      : "Prüfe vor der Anmeldung den aktuellen Kursplan, weitere Schichten und die Wegezeit.";
  show_schedule(result);
}

by_id("change-course").onclick = () => {
  const custom = by_id("custom");
  const own = custom.hidden;
  custom.hidden = !own;
  by_id("source-line").hidden = own;
  by_id("course-info").hidden = own;
  by_id("provider").textContent = own ? "Eigene Eingabe · ungeprüft" : source_provider;
  by_id("course-name").textContent = own ? "Meine VHS-Termine" : source_name;
  by_id("change-course").textContent = own ? "Zurück zu Spandau" : "Eigene Termine einfügen";
  by_id("change-course").setAttribute("aria-expanded", own);
  if (own) by_id("meetings").focus();
  render();
};
by_id("checked").textContent = snapshot.checked.split("-").reverse().join(".");
by_id("example").onclick = () => { if (plan !== "example") select_plan("example"); };
by_id("personal").onclick = () => { if (plan !== "personal") select_plan("personal"); };
by_id("add").onclick = () => {
  const field = add_row({});
  label_rows();
  field.focus();
  render();
};
rows.addEventListener("input", render);
by_id("custom").addEventListener("input", render);
window.addEventListener("pageshow", render);
document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
select_plan("example");
