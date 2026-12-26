"use strict";

const by_id = id => document.getElementById(id);
const value = id => by_id(id).value.trim();
const format = date => date.split("-").reverse().join(".");
const range = row => format(row.start) + " – " + format(row.end);
const listing = by_id("listing");
const guide = by_id("guide");
const sample = by_id("sample");
const manual = by_id("manual");
const fields = ["title", "provider", "audience", "start", "end", "group"];

function berlin_today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());
}

function current_entry() {
  if (manual.hidden) {
    return { ...snapshot.listings.find(row => String(row.id) === listing.value), checked: snapshot.checked };
  }
  return {
    id: value("ref-id"), checked: value("ref-checked"),
    title: value("manual-title"), provider: value("manual-provider"),
    audience: value("manual-audience"), group: value("entry-group"),
    start: value("ref-start"), end: value("ref-end"), dates: value("ref-dates")
  };
}

function item(list, text, state = "") {
  const li = document.createElement("li");
  li.textContent = text;
  li.className = state;
  list.append(li);
}

function show_entry(entry, result, today) {
  for (const key of ["title", "provider", "audience"]) by_id("ref-" + key).textContent = entry[key];
  by_id("period").textContent = range(entry);
  const sessions = by_id("sessions");
  sessions.replaceChildren();
  for (const session of result.sessions) {
    const notes = [];
    if (session.past || session.end < today) notes.push("vorbei");
    if (session.start < entry.start || session.end > entry.end) notes.push("außerhalb des Zeitraums");
    item(sessions, [range(session), ...notes].join(" · "));
  }
  const until = result.possible_until;
  by_id("more").textContent = until ? "Weitere Termine bis " + format(until) + " möglich, hier ohne Datum." : "";
  by_id("more").hidden = !until;
  const source = by_id("source");
  source.href = "https://www.berlin.de/sen/arbeit/weiterbildung/bildungszeit/suche/index.php/detail/" + entry.id;
  source.textContent = "Eintrag #" + entry.id + " auf Berlin.de ↗";
}

const messages = {
  invalid: ["Eingaben prüfen", "Prüfe die markierten Angaben anhand von Angebot und Berliner Detailseite."],
  incomplete: ["Angaben fehlen", "Ergänze die fehlenden Angaben, soweit veröffentlicht. Frage sonst beim Veranstalter nach."],
  conflict: ["Eintrag nicht eindeutig", "Lass dir die Zuordnung zu diesem Kurs vom Veranstalter bestätigen."],
  outside: ["Außerhalb des Listenzeitraums", "Prüfe, ob es einen anderen Eintrag für diesen Kurs gibt."],
  unlisted: ["Termin nicht aufgeführt", "Frage den Veranstalter nach einem Nachweis für genau diesen Termin."],
  no_sessions: ["Kein konkreter Termin im Eintrag", "Bitte den Veranstalter um den Eintrag mit den genauen Kurstagen."],
  past: ["Termin bereits vorbei", "Suche einen aktuellen Eintrag für deinen nächsten Kurs."],
  different: ["Kursangaben weichen ab", "Kläre die Unterschiede mit dem Veranstalter, auch bei gleichem Termin."],
  same: ["Angaben stimmen im Eintrag überein", "Prüfe die aktuelle Liste und lass dir die genaue Kursgruppe vor der Buchung bestätigen."]
};

function show_result(offer, entry, result, today) {
  const { fields, errors, ready, exact, inside, status, past } = result;
  const [title, next] = messages[status];
  const tone = status === "same" ? "check" : status === "incomplete" ? "info" : "warning";
  by_id("result").dataset.tone = tone;
  by_id("status-icon").setAttribute("href", "#" + tone);
  by_id("verdict").textContent = title;
  let reason = "";
  if (errors.length) reason = errors.join(" ");
  else if (!ready) reason = "Gib Beginn und Ende des beworbenen Kurses an.";
  else if (exact > 1) reason = range(offer) + " steht mehrfach in der Terminliste.";
  else if (exact && !inside) reason = range(offer) + " steht in der Terminliste, liegt aber außerhalb des Listenzeitraums.";
  else if (exact) reason = range(offer) + " steht als eigener Zeitraum in der Terminliste.";
  else if (inside) reason = range(offer) + " liegt im Listenzeitraum, fehlt aber als genauer Termin in der Terminliste.";
  else reason = range(offer) + " liegt nicht vollständig im Listenzeitraum und fehlt in der Terminliste.";
  if (past && status !== "past") reason += " Der Termin liegt in der Vergangenheit.";
  if (status === "same" && !fields.group) reason += " Keine separate Gruppenkennung verglichen.";
  by_id("reason").textContent = reason;

  const checks = by_id("checks");
  checks.replaceChildren();
  const labels = { title: "Titel", provider: "Veranstalter", audience: "Zielgruppe", group: "Kursgruppe" };
  const labels_state = { same: "gleich", missing: "fehlt", different: "abweichend" };
  for (const [key, state] of Object.entries(fields)) {
    item(checks, labels[key] + " " + labels_state[state], state);
  }
  if (errors.length || !ready) item(checks, "Termin offen", "missing");
  else if (!exact) item(checks, "Termin fehlt", "different");
  else item(checks, "Termin aufgeführt", inside && !past && exact === 1 ? "same" : "different");
  by_id("next").textContent = next;
  const stamp = [];
  if (!by_id("example").hidden) stamp.push("Beispielangebot");
  if (sample.hidden) stamp.push("Manuelle Eingabe");
  if (/^[1-9]\d*$/.test(entry.id)) stamp.push("Eintrag #" + entry.id);
  if (valid_date(entry.checked) && entry.checked <= today) stamp.push("Abruf " + format(entry.checked));
  by_id("stamp").textContent = stamp.join(" · ");
}

function update() {
  const offer = Object.fromEntries(fields.map(key => [key, value("ad-" + key)]));
  const entry = current_entry();
  const today = berlin_today();
  const result = compare(offer, entry, today);
  if (!sample.hidden) show_entry(entry, result, today);
  show_result(offer, entry, result, today);
}

function select_mode(is_manual) {
  manual.hidden = !is_manual;
  sample.hidden = is_manual;
  by_id("custom").textContent = is_manual ? "Zur Auswahl" : "Selbst eintragen";
  update();
}

function load_demo() {
  listing.value = "14669";
  const entry = snapshot.listings.find(row => row.id === 14669);
  const example = { ...entry, start: "2027-05-03", end: "2027-05-07", group: "" };
  for (const key of fields) by_id("ad-" + key).value = example[key];
  by_id("example").hidden = false;
  by_id("group").open = false;
  select_mode(false);
}

for (const row of snapshot.listings) listing.add(new Option("#" + row.id + " · " + row.title, row.id));
by_id("as-of").textContent = "· Stand " + format(snapshot.checked);
by_id("date-help").textContent = format(snapshot.checked);
by_id("ref-checked").max = berlin_today();
by_id("custom").onclick = () => select_mode(manual.hidden);
by_id("demo").onclick = load_demo;
by_id("reset-offer").onclick = () => {
  for (const key of fields) by_id("ad-" + key).value = "";
  by_id("example").hidden = true;
  by_id("ad-title").focus();
  update();
};
by_id("help").onclick = () => guide.showModal();
by_id("close").onclick = () => guide.close();
document.addEventListener("input", update);
window.addEventListener("pageshow", update);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) update();
});
load_demo();

let rendered_day = berlin_today();
function refresh_day() {
  setTimeout(() => {
    const current_day = berlin_today();
    if (current_day !== rendered_day) {
      rendered_day = current_day;
      by_id("ref-checked").max = current_day;
      update();
    }
    refresh_day();
  }, 60000 - Date.now() % 60000);
}
refresh_day();
