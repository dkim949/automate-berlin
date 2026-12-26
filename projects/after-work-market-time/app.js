"use strict";

const by_id = id => document.getElementById(id);
const input_date = by_id("date");
const duration = by_id("duration");
const editor = by_id("editor");
const status_field = by_id("status");
const own_markets = [];
let example = true;
let editing = null;

// Use the civil day in Berlin, including on devices in another time zone.
input_date.value = new Intl.DateTimeFormat("sv-SE", {timeZone: "Europe/Berlin"}).format(new Date());

function read_plan() {
  return {date: input_date.value, arrival: by_id("arrival").value, duration: duration.valueAsNumber};
}

function examples(date) {
  return [
    {name: "Lindenmarkt", opens: "12:00", closes: "18:30", status: "regular", date},
    {name: "Markt am Kanal", opens: "10:00", closes: "18:00", status: "regular", date},
    {name: "Kleiner Hofmarkt", opens: "09:00", closes: "17:30", status: "regular", date}
  ];
}

const instructions = {
  holiday: "Berliner Feiertag.",
  special: "Am 24. und 31. Dezember sind Sonderzeiten möglich.",
  uncovered: "Für dieses Jahr wurden Feiertage nicht geprüft."
};

function render_card(result) {
  const {market, state, available, spare, latest, wait} = result;
  const card = by_id("result").content.firstElementChild.cloneNode(true);
  card.className = state;
  card.querySelector("h3").textContent = market.name;
  const badge = card.querySelector(".badge");
  const hours = card.querySelector(".hours");
  const hint = card.querySelector(".latest");

  if (state === "cancelled") {
    badge.textContent = "Fällt aus";
    hours.textContent = "Für diesen Tag abgesagt";
  } else if (state === "unknown" || state === "invalid") {
    badge.textContent = "Ungeprüft";
    hours.textContent = example ? "Keine Sonderzeiten im Beispiel" : "Zeiten für diesen Tag prüfen";
  } else {
    hours.textContent = market.opens + "–" + market.closes + " Uhr · " + available + " Min. Zeit";
    if (wait) hours.textContent += " · " + wait + " Min. warten";
    if (state === "ended") badge.textContent = "Bei Ankunft vorbei";
    else if (spare < 0) badge.textContent = -spare + " Min. zu wenig";
    else badge.textContent = "✓ " + spare + " Min. Puffer";
    hint.textContent = latest === undefined ? "Marktdauer zu kurz" : "Ankunft bis " + clock(latest) + " Uhr";
  }

  if (!example) {
    const button = card.querySelector("button");
    button.hidden = false;
    button.setAttribute("aria-label", market.name + " bearbeiten");
    button.onclick = () => open_editor(market);
  }
  return card;
}

function next_step(results) {
  const fits = results.filter(result => result.state === "fits");
  const unverified = results.some(result => ["unknown", "invalid"].includes(result.state));
  if (fits.length) {
    const best = fits[0].market.name;
    return best + " passt." + (fits[1] ? " Auch " + fits[1].market.name + " ist eine Alternative." :
      unverified ? " Für weitere Märkte fehlen bestätigte Zeiten." : " Kein weiterer Markt passt.");
  }
  if (unverified)
    return example ? "Wechsle zu „Eigene Märkte“ und prüfe die Sonderzeiten." :
      "Noch kein passender Markt. Prüfe offene Angaben beim Veranstalter.";
  const earlier = results.filter(result => result.latest !== undefined)
    .sort((a, b) => b.latest - a.latest)[0];
  if (earlier) return "Zu spät. Für " + earlier.market.name + " bis " + clock(earlier.latest) + " Uhr ankommen.";
  return "Kein passendes Zeitfenster. Vergleiche einen anderen Markt oder Tag.";
}

function render() {
  const plan = read_plan();
  const kind = day_kind(plan.date);
  const error = plan_error(plan);
  by_id("weekday").textContent = kind === "invalid" ? "" :
    new Date(plan.date).toLocaleDateString("de-DE", {weekday: "long", timeZone: "UTC"});
  const finish = minutes(plan.arrival) + plan.duration;
  by_id("finish").textContent = error ? "–" : finish >= 1440 ? "Folgetag" : clock(finish) + " Uhr";
  by_id("less").disabled = plan.duration <= 1;
  by_id("more").disabled = plan.duration >= 1440;
  by_id("demo").setAttribute("aria-pressed", String(example));
  by_id("manual").setAttribute("aria-pressed", String(!example));
  by_id("demo-note").hidden = !example;
  by_id("actions").hidden = example;
  by_id("empty").hidden = own_markets.length > 0;
  by_id("add").disabled = kind === "invalid";

  const warning = by_id("warning");
  warning.hidden = !error && !instructions[kind];
  warning.textContent = error || (instructions[kind] || "") +
    " Nur ausdrücklich für dieses Datum bestätigte Zeiten zählen.";

  const results = error ? [] : compare_markets(plan, example ? examples(plan.date) : own_markets);
  by_id("results").replaceChildren(...results.map(render_card));
  by_id("advice").parentElement.hidden = !results.length;
  by_id("advice").textContent = results.length ? next_step(results) : "";
}

function open_editor(market) {
  editing = market;
  by_id("editor-title").textContent = market ? "Markt bearbeiten" : "Markt eintragen";
  const date = input_date.value;
  by_id("for-date").textContent = new Date(date).toLocaleDateString("de-DE",
    {dateStyle: "full", timeZone: "UTC"});
  for (const field of ["name", "opens", "closes"]) by_id(field).value = market?.[field] || "";
  const regular = day_kind(date) === "ordinary";
  const regular_option = status_field.querySelector('[value="regular"]');
  regular_option.disabled = !regular;
  regular_option.textContent = by_id("weekday").textContent + " · reguläre Zeiten geprüft";
  status_field.value = market?.status || "unknown";
  by_id("check-note").textContent = regular ?
    "Prüfe Wochentag, Feiertage und Ausnahmen beim Veranstalter. Bei Sonderzeiten nur die für diesen Tag veröffentlichten Zeiten eintragen." :
    instructions[day_kind(date)] + " Reguläre Wochenzeiten reichen nicht aus. Prüfe den Termin beim Veranstalter.";
  by_id("form-error").textContent = "";
  editor.showModal();
}

by_id("market-form").onsubmit = event => {
  event.preventDefault();
  const market = {
    date: input_date.value, name: by_id("name").value.trim(),
    opens: by_id("opens").value, closes: by_id("closes").value, status: status_field.value
  };
  if (!market.name) {
    by_id("form-error").textContent = "Bitte den Markt benennen.";
    return;
  }
  if (own_markets.some(other => other !== editing && other.name.toLowerCase() === market.name.toLowerCase())) {
    by_id("form-error").textContent = "Name bereits vergeben. Ergänze den Veranstalter oder bearbeite den Eintrag.";
    return;
  }
  if (["regular", "dated"].includes(market.status) && !valid_hours(market)) {
    by_id("form-error").textContent = "Beginn und Ende eintragen. Das Ende muss am selben Tag nach dem Beginn liegen.";
    return;
  }
  if (editing) Object.assign(editing, market);
  else own_markets.push(market);
  editor.close();
  render();
};

for (const field of ["name", "opens", "closes"]) {
  by_id(field).oninput = () => {
    status_field.value = "unknown";
    by_id("form-error").textContent = "";
  };
}
status_field.onchange = () => { by_id("form-error").textContent = ""; };
input_date.oninput = () => {
  for (const market of own_markets) market.status = "unknown";
  render();
};
by_id("arrival").oninput = duration.oninput = render;
for (const [id, delta] of [["less", -5], ["more", 5]]) {
  by_id(id).onclick = () => {
    duration.value = Math.max(1, Math.min(1440, (duration.valueAsNumber || 0) + delta));
    render();
  };
}
by_id("sources").onclick = () => by_id("guide").showModal();
by_id("add").onclick = () => open_editor(null);
by_id("cancel").onclick = () => editor.close();
by_id("manual").onclick = () => { example = false; render(); };
by_id("demo").onclick = () => { example = true; render(); };
render();
