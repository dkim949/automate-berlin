"use strict";

const by_id = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog");
by_id("sources").onclick = () => dialog.showModal();
by_id("dismiss").onclick = () => dialog.close();

const search = by_id("search");
const matches = by_id("matches");
const options = by_id("options");
const results = by_id("results");
const toggle = by_id("toggle");
const copy_button = by_id("copy-button");
const question_text = by_id("question");
const feedback = by_id("feedback");

/** @param {string} tag @param {string} text @returns {HTMLElement} */
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

/** @param {object} group @param {string} part @returns {void} */
function set_question(group, part) {
  question_text.textContent = question(group, part);
  for (const row of by_id("parts").rows) {
    row.classList.toggle("selected", Boolean(part) && row.dataset.part === part);
  }
  copy_button.querySelector("span").textContent = "Frage kopieren";
  feedback.textContent = "";
}

copy_button.onclick = async () => {
  const text = question_text.textContent;
  try {
    await navigator.clipboard.writeText(text);
    if (text !== question_text.textContent) return;
    copy_button.querySelector("span").textContent = "Kopiert";
    feedback.textContent = "Frage kopiert. Nichts gesendet.";
  } catch {
    // file:// or browser permissions can prevent clipboard writes.
    if (text !== question_text.textContent) return;
    window.getSelection().selectAllChildren(question_text);
    feedback.textContent = "Bitte den markierten Text manuell kopieren.";
  }
};

/** @param {object} group @returns {void} */
function show_group(group) {
  by_id("name").textContent = group.names.length === 1 ? group.title : "Mehrere Bezeichnungen";
  by_id("number").textContent = "KEP " + group.id;
  by_id("district").textContent = group.district;
  by_id("summary").textContent = summary(group);
  by_id("aliases").hidden = group.names.length === 1;
  by_id("local-note").hidden = group.id !== "04083";
  const rows = group.parts.map(({name, part, code}) => {
    const row = document.createElement("tr");
    row.dataset.part = part || "";
    const area = element("th", is_letter(part) ? "Teil " + part : "Ohne Angabe");
    area.scope = "row";
    const cell = document.createElement("td");
    const badge = element("span", code === "B" ? "ohne Nr." : "Kat. " + code);
    badge.className = "category cat-" + code;
    cell.append(badge);
    const description = element("td", categories[code]);
    if (group.names.length > 1) description.prepend(element("strong", name));
    row.append(area, cell, description);
    return row;
  });
  by_id("parts").replaceChildren(...rows);

  const letters = group.parts.map(row => row.part).filter(is_letter);
  by_id("choose").hidden = letters.length === 0;
  by_id("choices").replaceChildren(...["", ...letters].map(part => {
    const label = element("label", part || "Unbekannt");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "part";
    radio.value = part;
    radio.checked = !part;
    radio.setAttribute("aria-label", part ? "Teil " + part : "Unbekannt");
    radio.onchange = () => set_question(group, part);
    label.prepend(radio);
    return label;
  }));
  set_question(group, "");
}

/** @param {Map<string,object>} groups @returns {void} */
function start(groups) {
  const examples = ["04093", "04083", "04096", "09110", "03078"];
  const sorted = [...groups.values()].sort((a, b) => a.title.localeCompare(b.title, "de"));
  const initial = [...examples.map(id => groups.get(id)), ...sorted.filter(g => !examples.includes(g.id))];
  let active = -1;

  function close_list() {
    options.hidden = true;
    search.setAttribute("aria-expanded", "false");
    search.removeAttribute("aria-activedescendant");
    toggle.setAttribute("aria-label", "Anlagen anzeigen");
    toggle.querySelector("use").setAttribute("href", "#down");
    active = -1;
  }

  function reset() {
    search.value = "";
    close_list();
    by_id("pending").hidden = true;
    results.hidden = false;
  }

  function show_list() {
    const query = search.value.trim();
    const found = query ? search_plan(sorted, query) : initial;
    active = -1;
    search.removeAttribute("aria-activedescendant");
    matches.replaceChildren(...found.map(group => {
      const item = document.createElement("div");
      item.id = "id-" + group.id;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", "false");
      const title = element("strong", group.title);
      const n = group.parts.length;
      const subtitle = group.district + (n > 1 ? " · " + n + " Teilflächen" : " · 1 Eintrag");
      item.append(title, element("span", subtitle), element("small", group.id));
      item.onclick = () => {
        show_group(group);
        reset();
        search.blur();
        by_id("name").focus({preventScroll: true});
      };
      return item;
    }));
    by_id("count").textContent = found.length
      ? (query ? found.length + " Treffer" : "877 Anlagen · Beispiele zuerst") + " · Bezirk und Nummer prüfen"
      : "Kein Treffer im Auszug von 2020. Prüfe den Namen oder die fünfstellige KEP-Nummer.";
    by_id("pending").hidden = !query;
    results.hidden = Boolean(query);
    options.hidden = false;
    matches.scrollTop = 0;
    search.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Suche schließen");
    toggle.querySelector("use").setAttribute("href", "#close");
  }

  search.onfocus = show_list;
  by_id("cancel").onclick = () => {
    reset();
    by_id("name").focus();
  };
  search.onclick = () => { if (options.hidden) show_list(); };
  search.oninput = show_list;
  toggle.onclick = () => {
    if (!options.hidden) reset();
    else {
      search.focus();
      if (options.hidden) show_list();
    }
  };
  search.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === "Escape") reset();
    if (event.key === "Enter" && !options.hidden) {
      if (active >= 0) matches.children[active].click();
      else if (matches.children.length === 1) matches.firstChild.click();
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    if (options.hidden) show_list();
    const items = matches.children;
    if (!items.length) return;
    if (active >= 0) items[active].setAttribute("aria-selected", "false");
    const step = event.key === "ArrowDown" ? 1 : -1;
    active = active < 0 && step < 0 ? items.length - 1 : (active + step + items.length) % items.length;
    items[active].setAttribute("aria-selected", "true");
    search.setAttribute("aria-activedescendant", items[active].id);
    items[active].scrollIntoView({block: "nearest"});
  };

  function outside(event) {
    if (!options.hidden && !event.target.closest(".finder")) close_list();
  }
  document.addEventListener("pointerdown", outside);
  document.addEventListener("focusin", outside);
  by_id("name").tabIndex = -1;
  show_group(groups.get(examples[0]));
  by_id("error").hidden = true;
  reset();
}

if (typeof kep_rows !== "undefined" && kep_rows.length === 1051) {
  start(index_plan(kep_rows));
}
