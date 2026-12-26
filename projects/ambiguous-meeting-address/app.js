"use strict";

const form = document.querySelector("form");
const street = document.querySelector("#street");
const house = document.querySelector("#house");
const postcode = document.querySelector("#postcode");
const demo = document.querySelector("#demo");
const live = document.querySelector("#live");
const result = document.querySelector("#result");
const rows = document.querySelector("#rows");
const suffixes = document.querySelector("#suffixes");
const source = document.querySelector("#source");
const submit = document.querySelector(".submit");
let online = false;
let revision = 0;
let cache = null;

function clear_result() {
  revision++;
  result.hidden = true;
  rows.replaceChildren();
  suffixes.hidden = true;
  source.replaceChildren();
  submit.disabled = false;
}

/** @param {boolean} use_wfs */
function set_mode(use_wfs) {
  clear_result();
  online = use_wfs;
  cache = null;
  demo.setAttribute("aria-pressed", String(!online));
  live.setAttribute("aria-pressed", String(online));
  document.querySelector("#notice").textContent = online
    ? "Nur öffentliche Treffpunkte. „Prüfen“ fragt bei Berlin die letzten zwei Ziffern der Hausnummer als Gruppe ab. Straße, Zusatz und PLZ bleiben hier."
    : "Frei erfundene Adressen, komplett offline. Für echte Treffpunkte wähle „Berlin · WFS“.";
  street.value = house.value = postcode.value = "";
  if (!online) fill_example();
}

/** Populate the public example without initiating a request. */
function fill_example() {
  clear_result();
  street.value = online ? "Hauptstraße" : demo_addresses[0].street;
  house.value = "36";
  postcode.value = "";
  if (!online) check();
}

/** @param {string} kind @param {string} title @param {string} advice */
function message(kind, title, advice) {
  result.hidden = false;
  result.dataset.kind = kind;
  document.querySelector("#icon").textContent = { many: "!", one: "1", none: "?", error: "!", loading: "…" }[kind];
  document.querySelector("#heading").textContent = title;
  document.querySelector("#advice").textContent = advice;
}

function show_source() {
  if (!online) {
    source.textContent = "Quelle · Erfundene Beispieldaten · Keine echten Treffpunkte";
    return;
  }
  const link = document.createElement("a");
  link.href = "https://daten.berlin.de/datensaetze/adressen-berlin-wfs-634ab8ba";
  link.rel = "noreferrer";
  link.target = "_blank";
  link.textContent = "Adressen Berlin (WFS)";
  source.append("Quelle · ", link, " · Amt für Statistik Berlin-Brandenburg · Abruf ", cache.time.toLocaleString("de-DE"));
}

/** @param {Address} address @param {boolean} allow_filter */
function add_row(address, allow_filter) {
  const item = document.createElement("div");
  item.className = "address";
  const code = document.createElement("strong");
  code.textContent = address.postcode;
  const place = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = address.street + " " + address.number + address.suffix;
  const area = document.createElement("span");
  area.textContent = address.locality + " · Bezirk " + address.district;
  place.append(name, area);
  item.append(code, place);
  if (allow_filter) {
    const filter = document.createElement("button");
    filter.className = "link";
    filter.textContent = "Mit PLZ prüfen";
    filter.setAttribute("aria-label", "Mit PLZ " + address.postcode + " prüfen, " + address.locality);
    filter.onclick = () => {
      postcode.value = address.postcode;
      check();
      postcode.focus();
    };
    item.append(filter);
  }
  rows.append(item);
}

/** @param {Address[]} addresses @param {Query} query */
function render(addresses, query) {
  const { matches, alternatives, before_postcode } = compare(addresses, query);
  const count = matches.length;
  const different_codes = new Set(matches.map(row => row.postcode)).size > 1;
  if (count > 1) {
    message("many", count + " passende Adressen", different_codes
      ? "Welche PLZ hat der Treffpunkt? Frag vor dem Einladen nach und gleiche den Ortsteil ab."
      : "Auch die PLZ ist gleich. Frag nach Ortsteil und genauem Treffpunkt.");
  } else if (count === 1) {
    message("one", "Eine passende Adresse",
      "Vergleiche Schreibweise, PLZ, Ortsteil und Hausnummer mit den Angaben des Veranstaltungsorts.");
  } else if (before_postcode) {
    message("none", "Die PLZ passt nicht", "Bitte prüfe die PLZ oder suche noch einmal ohne PLZ.");
  } else if (online && !addresses.length) {
    message("none", "Keine Daten für diese Hausnummer", "Der WFS lieferte dafür keine Einträge. Bitte separat nachfragen.");
  } else {
    message("none", "Kein genauer Treffer", online
      ? "Prüfe Straße, Nummer und Zusatz. Eine fehlende Adresse schließt den Treffpunkt nicht aus."
      : "Nur erfundene Beispiele sind verfügbar. Probiere Wolkenbrückstraße 36, 36A oder 36B.");
  }

  matches.forEach(address => add_row(address, different_codes));
  if (alternatives.length) {
    suffixes.hidden = false;
    suffixes.textContent = "Separat verzeichnet und nicht mitgezählt: " + alternatives.join(", ") +
      ". Bitte den Hausnummernzusatz prüfen.";
  }
  show_source();
}

async function check() {
  clear_result();
  const current = revision;
  let query;
  try {
    query = parse_query(street.value, house.value, postcode.value);
  } catch (error) {
    message("error", "Eingabe prüfen", error.message);
    return;
  }
  if (!online) return render(demo_addresses, query);

  // Reuse a single short-lived response while refining the PLZ or suffix.
  if (cache?.number !== query.number || Date.now() - cache.time.getTime() >= 300000) {
    message("loading", "Adressen werden abgerufen …", "Der Abgleich erfolgt lokal.");
    submit.disabled = true;
    try {
      const addresses = await load_addresses(query.number);
      if (current !== revision) return;
      cache = { number: query.number, addresses, time: new Date() };
    } catch (error) {
      if (current !== revision) return;
      message("error", "WFS-Prüfung nicht möglich", error.message);
      return;
    } finally {
      if (current === revision) {
        submit.disabled = false;
        if (document.activeElement === document.body) submit.focus();
      }
    }
  }
  render(cache.addresses, query);
}

form.oninput = clear_result;
form.onsubmit = event => {
  event.preventDefault();
  check();
};
demo.onclick = () => { if (online) set_mode(false); };
live.onclick = () => { if (!online) set_mode(true); };
document.querySelector("#example").onclick = fill_example;
set_mode(false);
