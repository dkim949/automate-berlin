"use strict";

if (typeof contact_plan === "function") {
  const by_id = (id) => document.getElementById(id);
  const choices = [...by_id("places").querySelectorAll("input")];
  const languages = document.querySelectorAll(".languages button");
  let language = document.documentElement.lang;

  function office_link(id) {
    const link = document.createElement("a");
    link.textContent = offices[id][language].link;
    link.href = offices[id].url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function render_plan() {
    const selected = choices.filter((input) => input.checked).map((input) => input.value);
    const { ids, notes } = contact_plan(selected, language);
    const empty = ids.length === 0;
    by_id("blank").hidden = !empty;
    for (const id of ["result", "reset", "jump"]) by_id(id).hidden = empty;

    by_id("notes").replaceChildren(...notes.map((note) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = note;
      return paragraph;
    }));
    by_id("list").replaceChildren(...ids.map((id) => {
      const row = document.createElement("li");
      const title = document.createElement("h3");
      title.textContent = offices[id].name;
      const action = document.createElement("p");
      action.textContent = offices[id][language].action;
      row.append(title, action, office_link(id));
      return row;
    }));
    by_id("follow-up").hidden = !ids.includes("street");
    by_id("follow-up").querySelector("p").textContent = offices.street[language].follow_up;
    by_id("status").textContent = empty ? copy[language].empty :
      [copy[language].count(ids.length), ...ids.map((id) => offices[id].name)].join(", ");
  }

  function render_language() {
    document.documentElement.lang = language;
    document.title = copy[language].title + " · Automate Berlin";
    for (const button of languages) button.setAttribute("aria-pressed", button.lang === language);
    for (const node of document.querySelectorAll("[data-text]")) {
      node.textContent = copy[language][node.dataset.text];
    }
    const date = document.querySelector("time");
    date.dateTime = checked_on;
    date.textContent = new Date(checked_on).toLocaleDateString(language === "de" ? "de-DE" : "en-GB",
      { dateStyle: "medium", timeZone: "UTC" });
    for (const input of choices) {
      const place = offices[input.value][language];
      input.closest("label").querySelector("b").textContent = place.place;
      input.closest("label").querySelector("small").textContent = place.hint;
    }
    by_id("sources").replaceChildren(...choices.map((input) => office_link(input.value)));
    render_plan();
  }

  for (const button of languages) {
    button.addEventListener("click", () => {
      language = button.lang;
      render_language();
    });
  }
  by_id("places").addEventListener("change", render_plan);
  by_id("reset").addEventListener("click", () => {
    for (const input of choices) input.checked = false;
    render_plan();
    choices[0].focus();
  });
  by_id("example").addEventListener("click", () => {
    for (const input of choices) input.checked = ["street", "sbahn"].includes(input.value);
    render_plan();
    by_id("contacts").focus();
  });
  function show_review() {
    by_id("stale").hidden = !needs_review(Date.now());
  }
  window.addEventListener("pageshow", show_review);
  document.addEventListener("visibilitychange", show_review);
  window.setInterval(show_review, 60000);
  show_review();
  render_language();
  by_id("workspace").hidden = false;
} else {
  const notice = document.createElement("p");
  notice.setAttribute("role", "alert");
  notice.textContent = "Die Daten konnten nicht geladen werden. Öffne die vollständigen Projektdateien erneut.";
  document.body.prepend(notice);
}
