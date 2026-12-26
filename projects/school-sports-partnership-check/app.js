"use strict";

if (typeof partnerships === "undefined") {
  document.querySelector("#data-error").hidden = false;
} else {
const { sports, compare, request_for, snapshot } = partnerships;
const by_id = id => document.getElementById(id);
const selectors = [...document.querySelectorAll("select")];
const rows = by_id("rows");
const choices = sports.slice(0, 2);
let draft;

document.querySelectorAll(".provider").forEach(el => el.textContent = snapshot.provider);
document.querySelectorAll(".checked").forEach(el => el.textContent = snapshot.checked);

function element(tag, class_name, text = "") {
  const node = document.createElement(tag);
  node.className = class_name;
  node.textContent = text;
  return node;
}

function render_cell(cell) {
  const result = element("span", "cell");
  const badge = element("span", "badge " + cell.kind);
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const symbol = document.createElementNS(icon.namespaceURI, "use");
  icon.setAttribute("class", "icon");
  icon.setAttribute("aria-hidden", "true");
  symbol.setAttribute("href", "#" + cell.kind);
  icon.append(symbol);
  badge.append(icon, cell.label);
  result.append(element("span", "sport", cell.sport), badge);
  if (cell.partner) result.append(element("span", "partner", cell.partner));
  return result;
}

function show_school(school) {
  draft = request_for(school);
  by_id("feedback").textContent = "";
  for (const key of ["subject", "intro", "closing"]) by_id(key).textContent = draft[key];
  by_id("basis").textContent = draft.context;
  by_id("questions").replaceChildren(...draft.questions.map(q => element("li", "", q)));
  by_id("profile").textContent = school.name + " · " + school.profile;
  const notes = by_id("notes");
  notes.replaceChildren();
  for (const cell of school.cells) {
    const line = element("p", "");
    line.append(element("strong", "", cell.sport + " "), cell.note);
    notes.append(line);
  }
  if (school.context && choices.includes("Basketball")) {
    notes.append(element("p", "", school.context));
  }
  by_id("announcement").textContent = `${draft.subject}. Fragen zu ${choices.join(" und ")} aktualisiert.`;
}

function render() {
  const selected = rows.querySelector(":checked")?.value;
  selectors.forEach((select, index) => {
    select.replaceChildren(...sports
      .filter(sport => sport !== choices[1 - index])
      .map(sport => new Option(sport, sport)));
    select.value = choices[index];
    select.parentElement.querySelector("use").setAttribute("href", "#" + select.value);
  });

  rows.replaceChildren();
  for (const school of compare(choices)) {
    const row = element("label", "school-row");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "school";
    radio.value = school.bsn;
    radio.checked = selected ? selected === school.bsn : !rows.childElementCount;
    radio.addEventListener("change", () => show_school(school));
    const name = element("span", "school-name", school.name);
    name.append(element("span", "number", school.bsn));
    const school_choice = element("span", "school-choice");
    school_choice.append(radio, name);
    row.append(school_choice, ...school.cells.map(render_cell));
    rows.append(row);
    if (radio.checked) show_school(school);
  }
}

selectors.forEach((select, index) => select.addEventListener("change", () => {
  choices[index] = select.value;
  render();
}));

const dialog = document.querySelector("dialog");
by_id("sources").addEventListener("click", () => dialog.showModal());
by_id("close").addEventListener("click", () => dialog.close());
by_id("print").addEventListener("click", () => window.print());
by_id("copy").addEventListener("click", async () => {
  const current = draft;
  try {
    await navigator.clipboard.writeText(current.text);
    if (draft === current) by_id("feedback").textContent = "Anfrage kopiert.";
  } catch {
    // Some browsers restrict the clipboard on file URLs.
    if (draft !== current) return;
    window.getSelection().selectAllChildren(by_id("draft"));
    by_id("feedback").textContent = "Text markiert. Bitte mit Strg+C oder ⌘C kopieren.";
  }
});

render();
document.querySelector(".workspace").hidden = false;
}
