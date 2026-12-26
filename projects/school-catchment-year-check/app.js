"use strict";

const by_id = id => document.getElementById(id);
const selector = by_id("code");
const messages = {
  separate: [
    "Gleiche Nummer, anderes Gebiet",
    "Die beiden Flächen liegen auf der Karte getrennt. Übernimm die alte Nummer nicht für 2027/28."
  ],
  uncertain: [
    "Gleiche Nummer, Grenzen unklar",
    "Der Code kommt in beiden Jahren vor. Ob die Grenzen übereinstimmen, ist unklar."
  ],
  earlier: [
    "Nur 2026/27 verzeichnet",
    "Der Code fehlt im Plan für 2027/28. Daraus lässt sich keine Nachfolgenummer ableiten."
  ],
  plan: [
    "Nur im Plan für 2027/28",
    "Für 2026/27 gibt es unter diesem Code keine Vergleichsfläche."
  ],
  unknown: [
    "Keine Zuordnung möglich",
    "Der Vergleich umfasst nur die ESB-Nummern dieser beiden Ausgaben für Mitte. Prüfe Bezirk und Schuljahr."
  ]
};

function show_selection() {
  const code = selector.value;
  const [title, detail] = messages[compare(editions, code)];
  by_id("verdict").textContent = title;
  by_id("explanation").textContent = detail;
  by_id("map-title").textContent = code ? `Mitte · ESB ${code.slice(2)}` : "Bezirk Mitte";
  by_id("years").hidden = !code;
  for (const [year, path_id, status_id] of [[2026, "old-zone", "earlier"], [2027, "new-zone", "plan"]]) {
    const path = editions[year][code];
    const status = by_id(status_id);
    const drawable = valid_shape(path);
    status.textContent = drawable ? code : Object.hasOwn(editions[year], code) ? "Fläche nicht prüfbar" : "nicht enthalten";
    status.parentElement.classList.toggle("absent", !drawable);
    by_id(path_id).setAttribute("d", drawable ? path : "");
  }
  by_id("map-desc").textContent = (code ? "Grundkarte 2026/27" : "Ohne Auswahl · 2026/27") +
    " · Grenzen zur Orientierung";
  by_id("prev").disabled = selector.selectedIndex <= 0;
  by_id("next").disabled = selector.selectedIndex === selector.length - 1;
}

function build_overview(codes) {
  const groups = [
    ["In beiden Ausgaben", codes.filter(code => Object.hasOwn(editions[2026], code) && Object.hasOwn(editions[2027], code))],
    ["Nur 2026/27", codes.filter(code => !Object.hasOwn(editions[2027], code))],
    ["Nur im Plan 2027/28", codes.filter(code => !Object.hasOwn(editions[2026], code))]
  ];
  for (const [label, members] of groups) {
    const section = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = `${label} (${members.length})`;
    section.append(heading);
    for (const code of members) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = code.slice(2);
      button.setAttribute("aria-label", `ESB ${code.slice(2)} vergleichen`);
      button.addEventListener("click", () => {
        selector.value = code;
        show_selection();
        selector.focus({ preventScroll: true });
        selector.scrollIntoView({ block: "start" });
      });
      section.append(button);
    }
    by_id("groups").append(section);
  }
  by_id("overview").hidden = false;
}

function start() {
  const codes = [...new Set([...Object.keys(editions[2026]), ...Object.keys(editions[2027])])].sort();
  for (const path of Object.values(editions[2026]).filter(valid_shape)) {
    const region = document.createElementNS("http://www.w3.org/2000/svg", "path");
    region.setAttribute("d", path);
    by_id("base").append(region);
  }
  selector.replaceChildren();
  for (const code of codes) {
    selector.add(new Option(`ESB ${code.slice(2)}  ·  ${code}`, code));
  }
  selector.add(new Option("Nummer fehlt", ""));
  selector.addEventListener("change", show_selection);
  for (const [id, delta] of [["prev", -1], ["next", 1]]) {
    by_id(id).addEventListener("click", () => {
      selector.selectedIndex += delta;
      show_selection();
    });
  }
  show_selection();
  document.querySelector("figure").hidden = false;
  selector.disabled = false;
  build_overview(codes);
}

by_id("stale").hidden = new Date() < new Date(2027, 7, 1);
if (typeof editions !== "undefined" && typeof compare === "function" &&
    [2026, 2027].every(year => Object.keys(editions[year] || {}).length === 36)) {
  start();
}
