"use strict";

if (typeof in_review_window === "function") {
  const by_id = id => document.getElementById(id);
  const example = { schiller: 2, luisenbad: 1, hansa: 1, schaeffer: 0 };
  const owners = Object.keys(branches);
  const destination = by_id("destination");
  const exception = by_id("exception");
  const confirmed = by_id("confirmed");
  const fields = {};
  const locations = {};
  const money = cents => (cents / 100).toLocaleString("de-DE") + " €";
  const books = n => n === 1 ? "1 Buch" : n + " Bücher";

  const messages = {
    exception: "Kosten und Automatenannahme unklar. Kläre vor der Rückgabe mit der Bibliothek, wohin die betroffenen Medien gehören. Für einen Vergleich zähle nur eindeutig zugeordnete, normale Bücher.",
    unknown: "Die Bibliothek ist nicht im Vergleich. Bitte prüfe die Rückgabe direkt bei deiner Bibliothek.",
    empty: "Wie viele Bücher gibst du zurück? Trage die Anzahl für jede Bibliothek ein.",
    invalid: "Gib pro Bibliothek eine ganze Zahl ab 0 ein. Setze leere Felder auf 0.",
    limit: "Dieser Vergleich ist auf " + policy.max_books + " Bücher insgesamt begrenzt.",
    stale: "Aktuelle Kosten unbekannt. Prüfe zuerst die Angaben oben.",
  };

  function add_branch(owner) {
    const name = branches[owner];
    const row = by_id("row").content.firstElementChild.cloneNode(true);
    const input = row.querySelector("input");
    fields[owner] = input;
    input.id = owner;
    row.querySelector("label").htmlFor = owner;
    row.querySelector(".name").textContent = name;
    row.querySelector(".book").classList.add(owner);
    input.addEventListener("input", edit_counts);
    for (const button of row.querySelectorAll("button")) {
      const delta = Number(button.dataset.step);
      button.setAttribute("aria-label", name + (delta === 1 ? " – ein Buch mehr" : " – ein Buch weniger"));
      button.addEventListener("click", () => {
        input.value = String(Number(input.value) + delta);
        edit_counts();
      });
    }
    by_id("rows").append(row);
    destination.add(new Option(name, owner));

    const link = document.createElement("a");
    link.href = "https://www.berlin.de/stadtbibliothek-mitte/bibliotheken-und-besuch/" +
      name.toLowerCase().replaceAll(" ", "-") + "/";
    locations[owner] = link.href;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = name + " ↗";
    const item = document.createElement("li");
    item.append(link);
    by_id("branch-links").append(item);
  }

  function edit_counts() {
    by_id("example-tag").hidden = true;
    render();
  }

  function reset(with_example) {
    for (const owner of owners) fields[owner].value = with_example ? example[owner] : 0;
    if (with_example) destination.value = "schiller";
    exception.checked = false;
    by_id("example-tag").hidden = !with_example;
    render();
  }

  function render() {
    const now = new Date();
    const current = in_review_window(now);
    by_id("review").hidden = current;
    by_id("location").href = locations[destination.value];
    by_id("location").setAttribute("aria-label", "Standort " + branches[destination.value]);
    const counts = {};
    for (const owner of owners) {
      const input = fields[owner];
      const value = input.value;
      counts[owner] = value;
      const valid = /^[0-9]+$/.test(value);
      input.setAttribute("aria-invalid", !valid || Number(value) > policy.max_books);
      input.previousElementSibling.disabled = !valid || Number(value) <= 0 || !Number.isSafeInteger(Number(value));
      input.nextElementSibling.disabled = !valid || Number(value) >= policy.max_books;
    }
    const result = compare(counts, destination.value, !exception.checked, now, confirmed.checked);
    by_id("load-example").hidden = result.status !== "empty";
    by_id("clear").hidden = result.status === "empty";
    const ok = result.status === "ok";
    by_id("quote").hidden = !ok;
    by_id("total").hidden = !ok;
    by_id("message").hidden = ok;
    by_id("cheaper").hidden = true;
    by_id("message").textContent = messages[result.status] || "";
    if (!ok) return;

    const { total, stops, cost_cents, split_cents, transported, prices } = result;
    by_id("total").textContent = books(total);
    by_id("cost").textContent = money(cost_cents);
    by_id("split-cost").textContent = money(split_cents);
    by_id("stops").textContent = stops === 1 ? "1 Stopp" : stops + " Stopps";
    const saved = stops - 1;
    by_id("tradeoff").textContent = saved > 0
      ? "Für " + money(cost_cents) + " sparst du " + (saved === 1 ? "einen Stopp." : saved + " Stopps.")
      : transported ? "Gleiche Anzahl Stopps, aber " + money(cost_cents) + " mehr."
                    : "Beide Wege führen zur selben Bibliothek.";
    by_id("breakdown").textContent = transported === 0
      ? "Alle Bücher gehören dieser Bibliothek."
      : books(transported) + " × " + money(policy.transport_cents) + " für den Rücktransport.";
    const lowest = Math.min(...Object.values(prices));
    if (lowest < cost_cents) {
      const best = owners.find(owner => prices[owner] === lowest);
      const cheaper = by_id("cheaper");
      cheaper.hidden = false;
      cheaper.textContent = "Günstiger bei " + branches[best] + " (" + money(lowest) + ") →";
      cheaper.onclick = () => {
        destination.value = best;
        destination.focus();
        render();
      };
    }
  }

  for (const owner of owners) add_branch(owner);
  by_id("rate").textContent = money(policy.transport_cents);
  by_id("checked").dateTime = policy.checked_on;
  by_id("checked").textContent = policy.checked_on.split("-").reverse().join(".");
  by_id("source-link").addEventListener("click", () => { by_id("sources").open = true; });
  by_id("clear").addEventListener("click", () => {
    reset(false);
    fields.schiller.focus();
    fields.schiller.select();
  });
  by_id("load-example").addEventListener("click", () => {
    reset(true);
    destination.focus();
  });
  destination.addEventListener("change", render);
  exception.addEventListener("change", render);
  confirmed.addEventListener("change", render);
  window.addEventListener("pageshow", render);
  document.addEventListener("visibilitychange", render);
  reset(true);

  // Repaint on the next minute, including the Berlin midnight review boundary.
  function refresh_quote() {
    setTimeout(() => {
      render();
      refresh_quote();
    }, 60000 - Date.now() % 60000);
  }
  refresh_quote();
  window.addEventListener("beforeprint", render);
} else {
  const notice = document.createElement("p");
  notice.setAttribute("role", "alert");
  notice.textContent = "Die Daten konnten nicht geladen werden. Öffne die vollständigen Projektdateien erneut.";
  document.body.prepend(notice);
}
