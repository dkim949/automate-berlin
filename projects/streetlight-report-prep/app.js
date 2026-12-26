"use strict";

const by_id = id => document.getElementById(id);
const fields = document.querySelector(".fields");
const sources = document.querySelectorAll('input[name="source"]');
const number_input = by_id("number");
const confirmed = by_id("confirmed");
const select_button = by_id("select_text");
const status_line = by_id("status");

const guidance = {
  start: "Der Lichtmast trägt die Leuchte. Eine Nummer am Kasten daneben gehört nicht in die Meldung.",
  cabinet: "Das ist eine Kastennummer. Melde hier nur eine defekte Laterne und lass die Nummer weg.",
  unsure: "Du kannst die Laterne auch ohne Nummer beschreiben. Bitte nicht raten.",
  empty: "Lies nur die Nummer direkt am betroffenen Mast ab. Falls das nicht möglich ist, wähle „Keine oder unklar“.",
  invalid: "Erwartet werden eine bis vier Ziffern. Kürze keine Kennung. Lass die Nummer im Zweifel weg.",
  location: "Ergänze Straße und Ortsteil für den Vergleich.",
  missing: "Kein Treffer im kleinen Auszug. Das sagt nichts darüber aus, ob die Laterne existiert. Die Nummer entfällt.",
  ambiguous: "Mehrere Einträge passen. Die Nummer entfällt.",
  unsupported: "Der Eintrag lässt sich keinem unterstützten Lichtmast zuordnen. Die Nummer entfällt.",
};

function preview(id, value, placeholder) {
  const element = by_id(id);
  element.textContent = value || placeholder;
  element.classList.toggle("empty", !value);
}

function render() {
  const source = document.querySelector('input[name="source"]:checked')?.value;
  by_id("number_entry").hidden = source !== "pole";
  const draft = prepare({
    street: by_id("street").value,
    district: by_id("district").value,
    detail: by_id("detail").value,
    source,
    number: number_input.value,
    confirmed: confirmed.checked,
    fault: by_id("fault").value,
  });
  const { check, pending } = draft;
  const match = by_id("match");
  const candidate = check.state === "candidate";
  match.classList.toggle("notice", draft.can_confirm);
  if (candidate) {
    const row = check.record;
    match.textContent = [
      `Möglicher Treffer · Kurznummer ${row.kurznummer}`,
      `${row.strasse}, ${row.ortsteil} · ${row.leuchtentyp}`,
      `Verzeichnis-ID ${row.leuchtstelle} (nicht übernehmen)`,
      "Die Beschriftung vor Ort ist ungeprüft. Bei Zweifeln wähle „Keine oder unklar“.",
    ].join("\n");
  } else {
    match.textContent = guidance[check.state];
  }
  by_id("confirmation").hidden = !draft.can_confirm;
  by_id("confirm_text").textContent = candidate
    ? `Ich habe ${check.number} direkt am betroffenen Lichtmast an diesem Standort abgelesen.`
    : "Es geht um eine Straßenlaterne. Ich erstelle den Entwurf ohne Nummer.";

  preview("place", draft.location, "Noch offen");
  by_id("number_line").hidden = draft.confirmed && !draft.number;
  preview("reference", draft.number, "Noch ungeprüft");
  preview("problem", draft.fault, "Noch offen");
  select_button.disabled = pending.length > 0;
  status_line.textContent = pending.length
    ? `Noch offen · ${pending.join(", ")}`
    : "Entwurf bereit. Prüfe alle Angaben vor dem Übertragen.";
}

fields.addEventListener("input", event => {
  // A prior observation must never certify a different address, source or number.
  if (event.target !== confirmed && event.target.id !== "fault") confirmed.checked = false;
  if (event.target.name === "source") number_input.value = "";
  window.getSelection().removeAllRanges();
  render();
});

function reset() {
  for (const radio of sources) radio.checked = false;
  for (const id of ["street", "district", "detail", "number", "fault"]) by_id(id).value = "";
  confirmed.checked = false;
  window.getSelection().removeAllRanges();
  render();
}

by_id("reset").addEventListener("click", () => {
  reset();
  by_id("street").focus();
});
by_id("jump").addEventListener("click", () => {
  by_id("draft_title").focus();
  document.querySelector(".draft").scrollIntoView();
});

select_button.addEventListener("click", () => {
  const range = document.createRange();
  range.selectNodeContents(by_id("paper"));
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  status_line.textContent = "Text markiert. Du kannst ihn jetzt selbst kopieren.";
});

window.addEventListener("pageshow", reset);
