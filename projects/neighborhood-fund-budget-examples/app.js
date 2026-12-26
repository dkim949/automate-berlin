"use strict";

if (typeof examples !== "undefined" && typeof comparison !== "undefined") {
  const themes = document.querySelectorAll("#themes button");
  const area = document.querySelector("#area");
  const year = document.querySelector("#year");
  const results = document.querySelector("#results");
  const total = document.querySelector("#total");
  const request = document.querySelector("#request");
  const balance = document.querySelector("#balance");
  const template = document.querySelector("#example");
  let current_theme;
  let visible_rows;

  /** @returns {void} */
  function update_plan() {
    const { field, error, requested, remaining } = comparison.plan(total.value, request.value);
    for (const input of [total, request]) {
      input.setAttribute("aria-invalid", String(field === input.id));
    }
    balance.classList.toggle("error", !!error);
    document.querySelector("#back").hidden = requested === undefined || !visible_rows.length;
    if (error === "excess") {
      balance.textContent = "Der Förderwunsch übersteigt eure Gesamtkosten.";
    } else if (error) {
      balance.textContent = `${error} bitte zwischen 0,01 und 99.999.999,99 € eingeben, z. B. 1.500,50.`;
    } else if (remaining !== undefined) {
      balance.textContent = `Bei Förderung in Wunschhöhe anderweitig zu finanzieren: ${comparison.money(remaining)}`;
    } else if (requested !== undefined) {
      balance.textContent = visible_rows.length ? "Für den Restbetrag die Gesamtkosten ergänzen." : "Kein Vergleich für diese Filter.";
    } else {
      balance.textContent = "Für den Vergleich zuerst den Förderwunsch eintragen.";
    }

    results.querySelectorAll(".difference").forEach((line, index) => {
      line.hidden = requested === undefined;
      line.textContent = line.hidden ? "" : comparison.difference(requested, visible_rows[index].award_cents);
    });
  }

  /** @returns {void} */
  function show_examples() {
    visible_rows = comparison.select(examples, current_theme, area.value, year.value);
    document.querySelector("#count").textContent = `${visible_rows.length} von ${examples.length} Projekten`;
    document.querySelector("#empty").hidden = visible_rows.length > 0;
    results.replaceChildren();
    for (const row of visible_rows) {
      const card = template.content.firstElementChild.cloneNode(true);
      card.querySelector(".stamp use").setAttribute("href", "#" + row.icon);
      card.querySelector(".year").textContent = row.year;
      card.querySelector("h3").textContent = row.title;
      card.querySelector(".area span").textContent = row.areas.join(" · ");
      card.querySelector(".purpose").textContent = row.purpose;
      card.querySelector(".award strong").textContent = comparison.money(row.award_cents);
      card.querySelector("details p").textContent = `CSV Nr. ${row.record} (ohne Kopfzeile) · „${row.original}“`;
      results.append(card);
    }
    update_plan();
  }

  /** @param {HTMLSelectElement} select @param {string[]} values @returns {void} */
  function fill_options(select, values) {
    select.replaceChildren(select.options[0], ...values.map(value => new Option(value, value)));
    select.value = "";
  }

  /** @param {HTMLButtonElement} button @returns {void} */
  function change_theme(button) {
    current_theme = button.value;
    for (const item of themes) item.setAttribute("aria-pressed", String(item === button));
    const rows = comparison.select(examples, current_theme);
    fill_options(area, [...new Set(rows.flatMap(row => row.areas))].sort());
    fill_options(year, [...new Set(rows.map(row => String(row.year)))].sort().reverse());
    show_examples();
  }

  for (const button of themes) button.addEventListener("click", () => change_theme(button));
  for (const select of [area, year]) select.addEventListener("change", show_examples);
  for (const input of [total, request]) input.addEventListener("input", update_plan);
  document.querySelector("#print-page").addEventListener("click", () => window.print());
  document.querySelector("#reset").addEventListener("click", () => {
    area.value = "";
    year.value = "";
    show_examples();
    area.focus();
  });
  change_theme(themes[0]);
} else {
  const notice = document.createElement("p");
  notice.setAttribute("role", "alert");
  notice.textContent = "Die Daten konnten nicht geladen werden. Öffne die vollständigen Projektdateien erneut.";
  document.body.prepend(notice);
}
