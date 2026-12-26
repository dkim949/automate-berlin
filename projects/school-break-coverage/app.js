"use strict";

const by_id = id => document.getElementById(id);
const german_date = date => date.split("-").reverse().join(".");
const long_day = new Intl.DateTimeFormat("de-DE", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});
const describe = day => long_day.format(new Date(day.date)) + " · " + day.names.join(" / ");
const title = by_id("source_title");
const input_a = by_id("a");
const input_b = by_id("b");
const file = by_id("file");
const paper = by_id("paper");
const sample = typeof demo === "undefined" ? null : demo;
let windows = sample?.windows ?? null;
let revision = 0;

/** @param {string} tag @param {string} text @param {string} [style] @returns {HTMLElement} */
function make(tag, text, style = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = style;
  return node;
}

function show_windows() {
  by_id("periods").textContent = "Ferienzeiten ansehen (" + windows.length + ")";
  by_id("windows").replaceChildren(...windows.map(row => {
    const end = row.start === row.end ? "" : " – " + german_date(row.end);
    return make("li", row.name + " · " + german_date(row.start) + end);
  }));
}

function read_person(person) {
  const input = by_id(person);
  const error = by_id("error_" + person);
  try {
    const days = coverage.parse_cover(input.value);
    error.textContent = "";
    input.removeAttribute("aria-invalid");
    return days;
  } catch (problem) {
    input.setAttribute("aria-invalid", "true");
    error.textContent = problem.message;
    return null;
  }
}

function gap_row(day) {
  const row = make("li", "");
  const text = make("div", "");
  text.append(make("strong", long_day.format(new Date(day.date))),
    make("span", day.names.join(" / "), "small"));
  const actions = make("div", "", "actions");
  for (const person of ["a", "b"]) {
    const name = person.toUpperCase();
    const button = make("button", "+ " + name, person);
    button.setAttribute("aria-label", german_date(day.date) + " Person " + name + " zuweisen");
    button.addEventListener("click", () => {
      const field = by_id(person);
      const old = field.value.trim().replace(/[,;]$/, "");
      field.value = (old ? old + "\n" : "") + german_date(day.date);
      const index = [...by_id("gaps").children].indexOf(row);
      render();
      const list = by_id("gaps").children;
      const next = list[Math.min(index, list.length - 1)];
      (next?.querySelector("." + person) ?? by_id("copy_button")).focus({preventScroll: true});
    });
    actions.append(button);
  }
  row.append(text, actions);
  return row;
}

function render() {
  revision++;
  by_id("copy_status").textContent = "";
  by_id("fallback").hidden = true;
  by_id("fallback").value = "";
  if (!windows) {
    by_id("result").hidden = true;
    by_id("copy_button").disabled = by_id("print_button").disabled = true;
    by_id("count").textContent = "Ferienkalender fehlt";
    paper.textContent = "Keine Auswertung ohne Ferienkalender.";
    return;
  }
  const a = read_person("a");
  const b = read_person("b");
  const invalid = !a || !b;
  by_id("result").hidden = invalid;
  by_id("copy_button").disabled = by_id("print_button").disabled = invalid;
  if (invalid) {
    by_id("count").textContent = "Eingaben prüfen";
    paper.textContent = "Keine Auswertung möglich. Bitte Eingaben prüfen.";
    return;
  }
  const {days, weekends, ignored_a, ignored_b} = coverage.plan(windows, a, b);
  const gaps = days.filter(day => day.state === "open");
  const count = gaps.length + (gaps.length === 1 ? " Tag offen" : " Tage offen");
  const explanation = (days.length - gaps.length) + " von " + days.length +
    " Tagen (Mo–Fr) sind abgedeckt.";
  by_id("count").textContent = count;
  by_id("explanation").textContent = explanation;
  by_id("progress").replaceChildren(...days.map(day => {
    const part = make("span", "", day.state);
    part.title = describe(day) + " · " + {a:"A", b:"B", both:"Beide", open:"Offen"}[day.state];
    return part;
  }));
  const legend = {a:"Nur A", b:"Nur B", both:"Beide", open:"Offen"};
  by_id("legend").replaceChildren(...Object.entries(legend).map(([state, name]) =>
    make("span", name + " " + days.filter(day => day.state === state).length, state)));
  by_id("overlap").textContent = "Wenn beide zusagen, zählt der Tag nur einmal.";
  const ignored = ignored_a || ignored_b
    ? "Außerhalb der Ferien oder am Wochenende, daher ignoriert (A: " + ignored_a + ", B: " + ignored_b + ")."
    : "";
  by_id("ignored").textContent = ignored;
  const list = by_id("gaps");
  const offset = list.scrollTop;
  list.replaceChildren(...gaps.map(gap_row));
  list.scrollTop = offset;
  document.querySelector(".list_heading").hidden = !gaps.length;
  by_id("complete").hidden = gaps.length > 0;
  const rules = "Offen heißt, dass weder A noch B zugesagt hat. " +
    weekends + (weekends === 1 ? " Wochenendtag bleibt" : " Wochenendtage bleiben") + " außen vor.";
  by_id("rules").textContent = rules;
  paper.textContent = [
    "Ferienplan Berlin 2026/27 · " + title.textContent,
    count + " · " + explanation, rules, ignored, "",
    ...gaps.map(describe), "",
    "Nur Mo–Fr inkl. Feiertagen in den Ferien. Keine schulischen oder religiösen Ausnahmen berücksichtigt.",
    "Bitte mit der Schule abgleichen. Keine Buchung.",
    ...(windows === sample?.windows ? [] : [
      "Berechnet aus dem Schulferienkalender · Senatsverwaltung für Bildung, Jugend und Familie",
      "Berlin.de · CC BY (Version offen) · Datumsabgleich 12.12.2026",
      document.querySelector(".source a").href,
    ]),
  ].join("\n");
}

by_id("import").onclick = () => file.click();
file.onchange = async () => {
  const selected = file.files[0];
  if (!selected) return;
  file.value = "";
  const error = by_id("file_error");
  error.textContent = "";
  by_id("import").disabled = true;
  try {
    if (selected.size > 128 * 1024) throw Error("Die Datei ist größer als 128 KiB.");
    const csv = new TextDecoder("windows-1252").decode(await selected.arrayBuffer());
    const next = await coverage.checked_year(coverage.read_csv(csv));
    if (!windows || windows === sample?.windows) {
      input_a.value = input_b.value = "";
      input_a.placeholder = "TT.MM.JJJJ – TT.MM.JJJJ";
      input_b.placeholder = "TT.MM.JJJJ, TT.MM.JJJJ";
    }
    windows = next;
    title.textContent = "Berlin-CSV · Allgemeine Ferien 2026/27";
    by_id("source_help").textContent = "7 Zeiträume · Daten mit dem Stand vom 12.12.2026 abgeglichen.";
    document.querySelector(".source").classList.add("loaded");
    show_windows();
    render();
  } catch (problem) {
    error.textContent = "Import fehlgeschlagen. " + problem.message + " Der bisherige Plan bleibt angezeigt.";
  } finally {
    by_id("import").disabled = false;
  }
};

by_id("print_button").onclick = () => window.print();
by_id("copy_button").onclick = async () => {
  const current = revision;
  const status = by_id("copy_status");
  try {
    await navigator.clipboard.writeText(paper.textContent);
    if (current === revision) status.textContent = "Liste kopiert.";
  } catch {
    if (current !== revision) return;
    const field = by_id("fallback");
    status.textContent = "Bitte die markierte Liste mit ⌘C oder Strg+C kopieren.";
    field.value = paper.textContent;
    field.hidden = false;
    field.select();
  }
};

input_a.value = sample?.a ?? "";
input_b.value = sample?.b ?? "";
if (!sample) {
  title.textContent = "Beispieldaten fehlen";
  by_id("source_help").textContent = "Du kannst die offizielle Berlin-CSV trotzdem einlesen.";
}
input_a.oninput = input_b.oninput = render;
if (windows) show_windows();
render();
