"use strict";

const area = document.querySelector("#area");
const mode = document.querySelector("#mode");
const swap = document.querySelector("#swap");
const cards = document.querySelector("#cards");
const excluded = document.querySelector("#excluded");
const evidence = document.querySelector("#evidence");
const history_note = document.querySelector("#history");
let synthetic = false;
let choices = [];
let pair = [];

/** @param {string} url @param {string} title @returns {HTMLAnchorElement} */
function link(url, title) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.textContent = title;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}

/** @param {number} index @returns {HTMLElement} */
function card(index) {
  const site = pair[index];
  const article = document.querySelector("#site").content.firstElementChild.cloneNode(true);
  const title = index === 0 ? "Treffpunkt" : "Plan B";
  article.querySelector("span").textContent = index === 0 ? "A" : "B";
  article.querySelector("b").textContent = title;
  const heading = article.querySelector("h3");
  const location = article.querySelector(".location");
  if (!site) {
    article.className = "empty";
    heading.textContent = index ? "Kein zweiter Ort belegt" : "Kein passender Nachweis";
    location.textContent = "Wählt einen anderen Ortsteil oder plant getrennte Spielzeiten.";
    article.querySelector(".facts").remove();
    return article;
  }
  heading.textContent = site.name;
  if (choices.length > 2) {
    const picker = document.createElement("select");
    picker.setAttribute("aria-label", title + " wählen");
    for (const option of choices) {
      picker.add(new Option(option.name, option.id, false, option.id === site.id));
    }
    picker.onchange = () => {
      const chosen = choices[picker.selectedIndex];
      if (pair[1 - index] === chosen) pair.reverse();
      else pair[index] = chosen;
      render_cards();
      cards.querySelectorAll("select")[index].focus();
    };
    const control = document.createElement("div");
    control.className = "choose";
    heading.replaceWith(control);
    control.append(heading, picker);
  }
  location.textContent = (site.hint !== site.name ? site.hint + " · " : "") + site.zip + " " + area.value;
  const count = site.tables + " Platten";
  const quantity = article.querySelector(".quantity");
  if (synthetic) quantity.textContent = count + " · erfunden";
  else quantity.append(link(sources.directory + "#" + area.value, count + " laut Bezirk ↗"));
  const access = article.querySelector(".access");
  access.textContent = site.symbol ? "Rollstuhlsymbol im Datensatz" : "Kein Symbol im Datensatz · Zugang unklar";
  if (!synthetic && site.id === 382) {
    access.append(" · ", link(sources.playgrounds + "#Zehlendorf", "Symbol in der Spielplatzliste ↗"));
  }
  return article;
}

/** @returns {void} */
function render_cards() {
  cards.replaceChildren(card(0));
  if (pair.length) cards.append(card(1));
  swap.hidden = pair.length !== 2;
  document.querySelector("#announce").textContent = pair.map((site, i) =>
    (i ? "Plan B " : "Treffpunkt ") + site.name + ", " + site.tables + " Platten").join(". ");
}

/** @returns {void} */
function update() {
  const players = Number(document.querySelector("input:checked").value);
  const data = mode_data();
  if (!data) return;
  const rows = data[area.value];
  const {minimum, candidates, skipped} = plan(rows, players);
  choices = candidates;
  pair = candidates.slice(0, 2);
  document.querySelector("#formula").textContent = players + " Personen ÷ 4 pro Doppel";
  document.querySelector("#requirement").textContent = "Mindestens " + minimum + " Platten je Ort";
  document.querySelector("#outcome").textContent = (synthetic ? "Demo · " : "") +
    (choices.length === 0 ? "Kein Ort" : choices.length === 1 ? "Ein Ort" : choices.length + " Orte") +
    " in " + area.value;
  render_cards();
  excluded.hidden = !skipped.length;
  excluded.open = false;
  excluded.querySelector("summary").textContent = "Ausgeschlossene Orte (" + skipped.length + ")";
  excluded.querySelector("ul").replaceChildren(...skipped.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
  history_note.hidden = synthetic || area.value !== "Dahlem";
}

/** @returns {void} */
function mode_data() {
  return synthetic ? (typeof demo === "undefined" ? null : demo)
    : (typeof observed === "undefined" ? null : observed);
}

function load_areas() {
  mode.textContent = synthetic ? "Zurück zum Bezirk" : "Demo testen";
  mode.setAttribute("aria-pressed", String(synthetic));
  document.querySelector("#kicker").textContent = synthetic ? "Demo · erfundene Orte" : "Berlin · Steglitz-Zehlendorf";
  const data = mode_data();
  area.disabled = !data;
  area.replaceChildren(...Object.keys(data ?? {}).map(name => new Option(name, name)));
  if (!data) {
    cards.replaceChildren();
    choices = pair = [];
    swap.hidden = excluded.hidden = history_note.hidden = true;
    document.querySelector("#outcome").textContent = "Ortsdaten fehlen";
    document.querySelector("#scope").textContent = "Keine Orte für diesen Modus geladen";
    document.querySelector("#announce").textContent = "";
    evidence.textContent = "Bitte die vollständigen Dateien öffnen oder zum anderen Modus wechseln.";
    return;
  }
  const advice = document.querySelector("#advice");
  advice.textContent = "Allgemeine Spielplätze sind auf Kinder und Jugendliche ausgelegt. Regeln für Erwachsene und Gruppen sowie Spielzeiten sind ungeklärt. Prüft Altershinweise und Sperrungen vor Ort. Im Zweifel nicht spielen.";
  const scope = document.querySelector("#scope");
  if (synthetic) {
    scope.textContent = "Nur Beispieldaten · keine echten Treffpunkte";
    history_note.replaceChildren();
    evidence.textContent = "Offline-Demo mit erfundenen Daten. Keine echten Treffpunkte.";
  } else {
    scope.textContent = "Plattenzahl abgeglichen am 12.12.2026 · Nutzung und Belegung ungeklärt";
    history_note.replaceChildren("Dahlem: Frühere Hinweise zu Arbeiten an der Stewardstraße und am Faradayweg fehlen in der ",
      link(sources.works, "Bauliste vom 11.12.2026 ↗"), ". Das bestätigt keine Wiederöffnung.");
    evidence.replaceChildren("Abgleich am 12.12.2026 · Bezirksamt Steglitz-Zehlendorf · ",
      link(sources.directory, "Plattenliste 06.10.2026"), " · ",
      link(sources.data, "Spielplatz-JSON"), " (", link(sources.catalog, "Datenstand 20.05.2025"), ")",
      document.createElement("br"), "Nur abgeglichene Mengen. Keine Live-Daten. ",
      link(sources.playgrounds + "#anlagenart", "Spielplatzarten"), " · ",
      link(sources.ages, "Alter"), " · ", link(sources.rules, "Nutzungsregeln"), " · ",
      link(sources.signs, "Schilder"), " · ", link(sources.works, "Bauhinweise"));
  }
  update();
}

swap.onclick = () => { pair.reverse(); render_cards(); };
area.onchange = update;
for (const radio of document.querySelectorAll("input")) radio.onchange = update;
mode.onclick = () => { synthetic = !synthetic; load_areas(); };
load_areas();
