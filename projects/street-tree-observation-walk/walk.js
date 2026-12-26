"use strict";

const by_id = id => document.getElementById(id);
const notes = new Map();
const missing = new Set();
const letters = ["A", "B", "C"];
let current = inventory.sections[0];
let answers = false;

/** @param {string} house @returns {string} */
function location_label(house) {
  if (house === "Blaschkoa.") return "An der Blaschkoallee";
  return house.replace(/^gü\.\s*/, "Gegenüber Nr. ");
}

/** @param {Array<typeof inventory.trees[number]>} trees @returns {void} */
function draw_sketch(trees) {
  const east = trees.map(t => t.east);
  const north = trees.map(t => t.north);
  const left = Math.min(...east);
  const top = Math.max(...north);
  const width = Math.max(...east) - left;
  const height = top - Math.min(...north);
  const zoom = Math.min(228 / width, 220 / height);
  const points = by_id("points");
  points.replaceChildren();
  const description = [];
  let span = 0;
  for (const [i, tree] of trees.entries()) {
    const x = 200 + (tree.east - left - width / 2) * zoom;
    const y = 160 + (top - tree.north - height / 2) * zoom;
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("transform", `translate(${x} ${y})`);
    group.setAttribute("class", `point marker-${i}`);
    const side = x < 200 ? 1 : -1;
    group.innerHTML = `<use href="#crown"/>
      <text y="6" text-anchor="middle" fill="white">${letters[i]}</text>
      <text x="${side * 42}" y="5" text-anchor="${side === 1 ? "start" : "end"}" class="map-site"></text>`;
    group.lastElementChild.textContent = tree.site;
    points.append(group);
    for (const other of trees.slice(i + 1)) {
      const gap = distance(tree, other);
      span = Math.max(span, gap);
      description.push(`${tree.site} bis ${other.site} ca. ${Math.round(gap)} m`);
    }
  }
  const metres = zoom > 8 ? 5 : 10;
  by_id("scale").querySelector("path").setAttribute("d", `M0 -5V0h-${metres * zoom}v-5`);
  by_id("scale").querySelector("text").textContent = metres + " m";
  by_id("map-desc").textContent = "Von Norden nach Süden. Luftlinie: " + description.join(", ");
  by_id("gaps").textContent = "A–B ca. " + Math.round(distance(trees[0], trees[1])) +
    " m · B–C ca. " + Math.round(distance(trees[1], trees[2])) + " m";
  by_id("span").textContent = `Bis ca. ${Math.round(span)} m Luftlinie`;
}

/** @param {typeof inventory.trees[number]} tree @param {number} i @returns {HTMLLIElement} */
function make_stop(tree, i) {
  const row = by_id("stop").content.firstElementChild.cloneNode(true);
  row.className = "marker-" + i;
  row.querySelector(".letter").textContent = letters[i];
  row.querySelector("h2").textContent = location_label(tree.house);
  row.querySelector(".site").textContent = "Standort " + tree.site;
  const omit = row.querySelector(".omit");
  omit.setAttribute("aria-label", `Standort ${tree.site} auslassen`);
  omit.addEventListener("click", () => {
    missing.add(tree.site);
    render();
    by_id("undo").focus();
  });
  const note = row.querySelector(".note");
  const writing = row.querySelector(".writing");
  if (answers) {
    note.remove();
    writing.remove();
    omit.remove();
    const solution = row.querySelector(".solution");
    solution.hidden = false;
    solution.querySelector("strong").textContent = tree.name.split(",")[0] + " · " + tree.year;
    solution.querySelector("i").textContent = tree.botanical;
  } else {
    const input = note.querySelector("input");
    input.setAttribute("aria-label", "Notiz für Standort " + tree.site);
    input.placeholder = "Merkmale und Vermutung …";
    input.value = notes.get(tree.site) || "";
    writing.textContent = input.value;
    input.addEventListener("input", () => {
      notes.set(tree.site, input.value);
      writing.textContent = input.value;
    });
  }
  return row;
}

/** @returns {void} */
function render() {
  const trees = select_three(inventory, current.sites, missing);
  const excluded = [...missing].filter(site => current.sites.includes(site));
  for (const [i, button] of [...by_id("sections").children].entries()) {
    button.setAttribute("aria-pressed", inventory.sections[i] === current);
  }
  by_id("exercise").setAttribute("aria-pressed", !answers);
  by_id("answers").setAttribute("aria-pressed", answers);
  by_id("omissions").hidden = !excluded.length;
  by_id("omissions").querySelector("span").textContent = "Ausgelassen: " + excluded.join(", ");
  by_id("sheet").hidden = !trees.length;
  by_id("stops").replaceChildren(...trees.map(make_stop));
  const status = by_id("status");
  status.classList.toggle("sr-only", !!trees.length);
  if (!trees.length) {
    const reason = excluded.length >= 2 ? "Zwei von fünf Standorten fallen aus." :
      "Es bleiben keine drei geeigneten Bäume.";
    status.textContent = reason + " Bitte wähle einen anderen Abschnitt.";
    return;
  }
  status.textContent = current.label + " · Standorte " + trees.map(t => t.site).join(", ");
  by_id("task").textContent = answers
    ? "Baumart und Pflanzjahr laut Kataster. Vergleiche die Einträge mit deinen Beobachtungen."
    : "Vergleiche Rinde, Krone und Blätter oder Knospen. Welcher Baum wurde zuerst gepflanzt?";
  draw_sketch(trees);
}

for (const section of inventory.sections) {
  const button = document.createElement("button");
  button.textContent = section.label;
  button.addEventListener("click", () => {
    current = section;
    render();
  });
  by_id("sections").append(button);
}
for (const name of ["updated", "checked"]) {
  by_id(name).dateTime = inventory[name];
  by_id(name).textContent = inventory[name].split("-").reverse().join(".");
}
by_id("undo").addEventListener("click", () => {
  const last = [...missing].filter(site => current.sites.includes(site)).pop();
  missing.delete(last);
  render();
  if (by_id("omissions").hidden) by_id("sections").querySelector('[aria-pressed="true"]').focus();
});
by_id("about").addEventListener("click", () => document.querySelector("dialog").showModal());
by_id("print").addEventListener("click", () => window.print());
by_id("exercise").addEventListener("click", () => { answers = false; render(); });
by_id("answers").addEventListener("click", () => { answers = true; render(); });
render();
