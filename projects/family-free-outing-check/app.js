"use strict";

(() => {
  const by_id = id => document.getElementById(id);
  const form = by_id("tariff");
  const fields = ["activity", "scope", "fees", "coverage", "source"];
  const slots = document.querySelectorAll("[data-slot]");
  const offers = { A: {}, B: {}, C: {} };
  const labels = { everyone: "Alle ohne Nachweis", person: "Pro Person", household: "Pro Haushalt" };
  const examples = {
    open: {},
    discount: { price: "discount" },
    child: { scope: "children" },
    individual: { scope: "person" },
    home: { scope: "household", coverage: "whole" },
    booking: { fees: "order" },
    conflict: { source: "conflict" }
  };
  let active = "A";
  let today = berlin_day(new Date());

  function update_coverage() {
    const { scope } = offers[active];
    by_id("conditional").hidden = !["person", "household"].includes(scope);
    by_id("coverage_label").textContent = scope === "person"
      ? "Sind alle Bedingungen pro Person erfüllt, einschließlich der Nachweise?"
      : "Deckt der Haushaltstarif alle ab, auch mit Personengrenze und Nachweispflicht?";
    for (const option of by_id("coverage").options) {
      option.disabled = option.hidden = (option.value === "each" && scope !== "person")
        || (option.value === "whole" && scope !== "household");
    }
  }

  function render() {
    const offer = offers[active];
    const result = check_offer(offer, today);
    const is_demo = active === "demo";
    by_id("day").textContent = "Heute in Berlin · " + today.split("-").reverse().join(".")
      + (offer.source === "confirmed" ? " · Bei Änderungen erneut prüfen." : "");
    by_id("ticket_id").textContent = is_demo ? "Fiktives Beispiel" : "Ergebnis · Angebot " + active;
    by_id("result").dataset.state = result.state;
    by_id("verdict").textContent = result.title;
    by_id("reason").textContent = result.reason;
    by_id("action").textContent = result.action;
    by_id("symbol").setAttribute("d", result.state === "zero" ? "M12 20l5 5 11-11"
      : result.state === "unknown" ? "M15 15a5 5 0 1 1 7 5q-2 1-2 4M20 29h.1" : "M20 11v11M20 28h.1");
    const keys = shortlist(offers, today);
    by_id("count").textContent = keys.length + " / 3";
    by_id("empty").hidden = keys.length > 0;
    by_id("shortlist").replaceChildren(...keys.map(key => {
      const row = document.createElement("li");
      row.textContent = "Angebot " + key + " · " + labels[offers[key].scope];
      return row;
    }));
  }

  function load_slot(key) {
    active = key;
    today = berlin_day(new Date());
    const offer = offers[key];
    by_id("demo").hidden = key !== "demo";
    if (key !== "demo") by_id("example").value = "";
    by_id("clear").textContent = key === "demo" ? "Beispiel verlassen" : "Angebot " + key + " zurücksetzen";
    for (const button of slots) {
      const slot = button.dataset.slot;
      button.setAttribute("aria-label", "Angebot " + slot);
      button.setAttribute("aria-pressed", slot === key);
      button.textContent = slot === key ? "Angebot " + slot : slot;
    }
    for (const id of fields) by_id(id).value = offer[id] || "";
    if (offer.source === "confirmed" && offer.checked_day !== today) by_id("source").value = "";
    for (const radio of form.elements.price) radio.checked = radio.value === (offer.price || "");
    update_coverage();
    render();
  }

  // A confirmation belongs only to that day's exact tariff and booking route.
  function refresh_day() {
    if (berlin_day(new Date()) !== today) load_slot(active);
  }

  form.addEventListener("change", event => {
    const offer = offers[active];
    const field = event.target.id || event.target.name;
    offer[field] = event.target.value;
    if (field === "scope") {
      offer.coverage = by_id("coverage").value = "";
      update_coverage();
    }
    if (field === "source") {
      today = berlin_day(new Date());
      offer.checked_day = offer.source === "confirmed" ? today : "";
    } else if (offer.source === "confirmed") {
      offer.source = by_id("source").value = "";
      offer.checked_day = "";
    }
    render();
  });
  for (const button of slots) button.addEventListener("click", () => load_slot(button.dataset.slot));
  by_id("example").addEventListener("change", event => {
    const name = event.target.value;
    if (!name) return load_slot("A");
    today = berlin_day(new Date());
    offers.demo = {
      activity: "berlin", price: "zero", fees: "none", scope: "everyone",
      source: "confirmed", checked_day: today, ...examples[name]
    };
    load_slot("demo");
  });
  by_id("clear").addEventListener("click", () => {
    if (active === "demo") return load_slot("A");
    offers[active] = {};
    load_slot(active);
  });
  window.addEventListener("pageshow", () => load_slot(active));
  document.addEventListener("visibilitychange", refresh_day);
  window.setInterval(refresh_day, 15000);
  load_slot("A");
  by_id("workspace").hidden = false;
})();
