"use strict";

const element = id => document.getElementById(id);
const letters = ["A", "B", "C"];
const format_area = value => value.toLocaleString("de-DE", {minimumFractionDigits: 1}) + " m²";
const samples = typeof buildings === "undefined" ? [] : buildings;
const public_rows = new Map(samples.map(row => [row.id, row]));
element("sample").disabled = !samples.length;
let manual = false;

function make_row(id, index) {
  const view = element("candidate").content.firstElementChild.cloneNode(true);
  const title = "Gebäude " + letters[index];
  view.setAttribute("aria-label", title);
  view.querySelector(".letter").textContent = letters[index];
  const select = view.querySelector("select");
  select.setAttribute("aria-label", title + " auswählen");
  for (const building of samples) {
    select.add(new Option("ID " + building.id, building.id));
  }
  select.value = String(id);
  const fields = ["ID", "Fläche in m²", "Standardmodule", "Selten in %", "Häufig in %", "Meist in %"];
  view.querySelectorAll("input").forEach((input, i) => {
    input.setAttribute("aria-label", title + " · " + fields[i]);
  });
  element("rows").append(view);
  return view;
}

const views = [33617, 33555, 32313].map(make_row);

function current_row(view, index) {
  if (!manual) return public_rows.get(Number(view.querySelector("select").value));
  try {
    return read_row(Array.from(view.querySelectorAll("input"), input => input.value));
  } catch (error) {
    throw new Error(letters[index] + " · " + error.message);
  }
}

function show_rows(rows, ranks) {
  const maxima = ["area", "modules"].map(key => Math.max(...rows.map(row => row[key])));
  views.forEach((view, index) => {
    const row = rows[index];
    view.querySelector(".printed-id").textContent = "ID " + row.id;
    view.querySelectorAll(".metric").forEach((cell, j) => {
      const key = j ? "modules" : "area";
      const rank = ranks[index][key];
      cell.querySelector("strong").textContent = j ? row.modules.toLocaleString("de-DE") : format_area(row.area);
      const badge = cell.querySelector(".rank");
      badge.textContent = "Rang " + rank;
      badge.classList.toggle("first", rank === 1);
      cell.querySelector(".track div").style.width = (maxima[j] ? row[key] / maxima[j] * 100 : 0) + "%";
    });
    view.querySelectorAll(".shade .track div").forEach((part, i) => {
      const percent = row.shade ? Math.round(row.shade[i] * 100) : 0;
      part.style.width = percent + "%";
      view.querySelectorAll(".shares b")[i].textContent = row.shade ? percent + " %" : "k. A.";
    });
  });
}

function describe_pair({a, b, area, modules}) {
  const difference = Math.abs(modules);
  const count = difference === 1 ? "1 Modul" : difference.toLocaleString("de-DE") + " Module";
  if (!area && !modules) return letters[a] + " und " + letters[b] + " sind in beiden Werten gleich.";
  const space = area ? format_area(area) + " mehr geeignete Fläche als " : "gleich viel geeignete Fläche wie ";
  const change = modules ? count + (modules > 0 ? " mehr" : " weniger") : "gleich viele Module";
  return letters[a] + " hat im Modell " + space + letters[b] +
    (modules < 0 && area ? ", aber " : " und ") + change + ".";
}

function show_result(pairs) {
  const conflicts = pairs.filter(pair => pair.reversal);
  const ties = pairs.filter(pair => !pair.area || !pair.modules);
  const focus = conflicts.length ? conflicts : ties.length ? ties :
    [pairs.reduce((x, y) => x.area >= y.area ? x : y)];
  element("finding").textContent = conflicts.length ? "Mehr Fläche, weniger Module" :
    ties.length ? "Gleichstand im Vergleich" : "Gleiche Reihenfolge bei Fläche und Modulen";
  element("differences").replaceChildren(...focus.map(pair => {
    const p = document.createElement("p");
    p.textContent = describe_pair(pair);
    return p;
  }));
}

function show_handoff(rows) {
  element("handoff-note").textContent = manual
    ? "Übernehmen Sie den Link aus dem jeweiligen WFS-Feld solarrechner_link oder prüfen Sie die Auswahl auf solarrechner.berlin.de. Die eingegebenen IDs wurden nicht verifiziert."
    : "Bei bestehender Internetverbindung die passende Webadresse in einen neuen Tab kopieren. Die IDs gelten für diesen Auszug. Sie belegen keine gemeinsame Eigentümerschaft.";
  if (manual) return;
  for (const [i, row] of rows.entries()) {
    const line = document.createElement("p");
    const address = document.createElement("code");
    address.textContent = "https://solarrechner.berlin.de/solarrechner?g=" + row.point.replace(" ", "%20");
    line.append(letters[i] + " · ID " + row.id + "  ", address);
    element("links").append(line);
  }
}

function update() {
  element("links").replaceChildren();
  let rows, result;
  try {
    rows = views.map(current_row);
    result = compare(rows);
  } catch (error) {
    document.body.classList.add("invalid");
    element("print").disabled = true;
    element("handoff").hidden = true;
    element("finding").textContent = "Vergleich noch offen";
    element("differences").textContent = error.message;
    return;
  }
  document.body.classList.remove("invalid");
  element("print").disabled = false;
  element("handoff").hidden = false;
  show_rows(rows, result.ranks);
  show_result(result.pairs);
  show_handoff(rows);
}

function set_mode(is_manual) {
  manual = is_manual;
  document.body.classList.toggle("editing", manual);
  element("sample").setAttribute("aria-pressed", String(!manual));
  element("manual").setAttribute("aria-pressed", String(manual));
  element("instructions").hidden = !manual;
  element("source").textContent = manual
    ? (samples.length ? "Eigene Eingabe · IDs und Datenstand ungeprüft" : "Beispieldaten fehlen · eigene Werte eingeben")
    : "24 öffentliche Gebäude-IDs · Modell 17.09.2025 · Abruf 12.12.2026";
  element("handoff").open = false;
  update();
}

element("manual").addEventListener("click", () => set_mode(true));
element("sample").addEventListener("click", () => set_mode(false));
element("rows").addEventListener("input", update);
element("print").addEventListener("click", () => window.print());
set_mode(!samples.length);
