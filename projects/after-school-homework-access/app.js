"use strict";

const by_id = id => document.getElementById(id);
const checked_on = document.querySelector("time").textContent;
const answers = leads.map(() => ({}));
let current = 0;

/** @param {string} tag @param {string} text @param {string} css @returns {HTMLElement} */
function make(tag, text = "", css = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = css;
  return node;
}

const lead_buttons = leads.map((lead, index) => {
  const button = make("button", "", "lead");
  const info = make("span");
  info.append(make("strong", lead.name), make("small", lead.kind));
  button.append(info, make("span", assess().label, "badge"));
  button.setAttribute("aria-controls", "worksheet");
  button.onclick = () => select_lead(index);
  by_id("leads").append(button);
  return button;
});
by_id("count").textContent = leads.length;

for (const check of checks) {
  const group = make("div", "", "check");
  group.setAttribute("role", "radiogroup");
  const prompt = make("div");
  prompt.id = check.id;
  prompt.append(make("strong", check.label), make("small", check.hint));
  group.setAttribute("aria-labelledby", prompt.id);
  const options = make("div", "", "options");
  for (const [value, label] of Object.entries(choices)) {
    const option = make("label");
    const radio = make("input");
    radio.type = "radio";
    radio.name = check.id;
    radio.value = value;
    radio.autocomplete = "off";
    radio.onchange = () => {
      answers[current][check.id] = value;
      update_summary();
    };
    option.append(radio, make("span", label));
    options.append(option);
  }
  group.append(prompt, options);
  by_id("checks").append(group);
}

/** @param {number} index @returns {void} */
function select_lead(index) {
  current = index;
  by_id("name").textContent = leads[current].name;
  by_id("eligibility").textContent = leads[current].note;
  by_id("access").textContent = leads[current].access;
  lead_buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  for (const radio of document.querySelectorAll("input")) {
    radio.checked = radio.value === answer(answers[index][radio.name]);
  }
  update_summary();
}

/** @returns {void} */
function update_summary() {
  const { status, label, open, blockers } = assess(answers[current]);
  const badge = lead_buttons[current].querySelector(".badge");
  badge.textContent = label;
  badge.dataset.status = status;
  by_id("progress").textContent = (blockers.length ? label + " · " : "") + open.length + " von " + checks.length + " offen";
  by_id("next").textContent = blockers.length ? "Hindernis · " + blockers[0].label
    : open.length ? "Frag vor dem Besuch nach." : "Passt laut Eingabe. Platz bestätigen lassen.";
  by_id("action-label").textContent = open.length || blockers.length ? "Fragen anzeigen" : "Besuch planen";
}

const dialog = by_id("content").parentElement;
by_id("close-dialog").onclick = () => dialog.close();

/** @param {string} title @param {string} intro @returns {HTMLElement} */
function show_dialog(title, intro) {
  by_id("dialog-title").textContent = title;
  const content = by_id("content");
  content.replaceChildren(make("p", intro));
  dialog.showModal();
  dialog.scrollTop = 0;
  by_id("close-dialog").focus({preventScroll: true});
  return content;
}

/** @param {number[]} indexes @returns {void} */
function show_sources(indexes) {
  const content = show_dialog("Quellen & Stand", "Am " + checked_on +
    " geprüft. Die Anbieter erwähnen Hausaufgabenhilfe. Ein passender Termin und der gesamte Weg bis zum Lernraum sind bei keiner Stelle durchgehend belegt.");
  content.append(make("p", "Öffnungszeiten des Hauses sind keine Lernzeiten. Ein Hinweis zum Eingang sagt nichts über den Weg davor oder die Räume dahinter aus. Nur deine Antworten zählen im Vergleich."));
  content.append(make("p", "Externe Links öffnen sich nur auf Klick und benötigen Internet.", "muted"));
  for (const index of indexes) {
    const lead = leads[index];
    content.append(make("h3", lead.name), make("p", lead.note), make("p", lead.access));
    const links = make("div", "", "links");
    for (const [label, url] of lead.sources) {
      const link = make("a", label + " ↗");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      links.append(link);
    }
    content.append(links);
  }
  content.append(make("p", "Bezirksverzeichnis des Jugendamts Lichtenberg · Stand 12.08.2026. Keine Prüfung vor Ort.", "muted"));
}

by_id("sources").onclick = () => show_sources(leads.map((_, i) => i));
by_id("source-link").onclick = () => show_sources([current]);

by_id("questions").onclick = () => {
  const { open, blockers } = assess(answers[current]);
  const lead = leads[current];
  const content = show_dialog(lead.name + " · Vor dem Besuch", lead.note);
  content.append(make("p", lead.access));
  if (blockers.length) {
    content.append(make("h3", "Passt bisher nicht"),
      make("p", "Gibt es eine Alternative für diese Punkte? " + blockers.map(check => check.label).join(", ")));
  }
  if (open.length) {
    const questions = make("ol");
    for (const check of open) questions.append(make("li", check.question));
    content.append(make("h3", "Noch zu klären"), questions);
  }
  content.append(make("h3", "Vor dem Losgehen"),
    make("p", "Lass dir Ort, Termin, freien Platz, Kosten und Anmeldung bestätigen. Die Checkliste ist keine Buchung."));
  const contact = make("button", "Zu den Kontaktseiten", "secondary");
  contact.onclick = () => show_sources([current]);
  content.append(contact);
};

by_id("compare-all").onclick = () => {
  const content = show_dialog("Dein Vergleich", "Nur deine Eingaben zählen. Unbekannte Punkte bleiben offen. Ein Nein schließt die Stelle für diesen Bedarf aus.");
  for (const [i, lead] of leads.entries()) {
    const { label, status, open, blockers } = assess(answers[i]);
    const button = make("button", "", "result");
    const row = make("span", "", "row");
    const badge = make("span", label, "badge");
    badge.dataset.status = status;
    row.append(make("strong", lead.name), badge);
    button.append(row);
    if (blockers.length) button.append(make("small", "Nein · " + blockers.map(item => item.label).join(", ")));
    if (open.length === checks.length) {
      button.append(make("small", lead.note), make("small", lead.access));
    } else if (open.length) {
      button.append(make("small", "Offen · " + open.map(item => item.label).join(", ")));
    }
    if (status === "complete") button.append(make("small", "Alle Punkte mit Ja beantwortet. Platz bestätigen lassen."));
    button.onclick = () => {
      dialog.close();
      select_lead(i);
      const heading = by_id("worksheet").querySelector("h2, h3") ?? by_id("worksheet");
      heading.tabIndex = -1;
      heading.focus();
      heading.scrollIntoView({ block: "nearest" });
    };
    content.append(button);
  }
  content.append(make("p", "Wähle eine Stelle, um die Antworten zu prüfen.", "muted"));
};

select_lead(0);
