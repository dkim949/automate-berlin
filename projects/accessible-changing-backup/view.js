"use strict";

const by_id = id => document.getElementById(id);
const choice = by_id("choice");
const print_button = by_id("print");
const example = by_id("example");
const currency = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
let data;

/** @param {object} site @returns {string} */
function details(site) {
  const hours = site.oeffnungszeiten?.trim() || "unbekannt";
  const price = site.nutzungsentgelt;
  const payment = price > 0 ? " · " + (site.zahlungsart?.trim() || "Zahlungsart unbekannt") : "";
  // These two official WFS records were confirmed as Wall Berliner Toiletten.
  const key_access = !example.checked && [101, 941].includes(site.fid)
    ? "\nFür Menschen mit Behinderung, die auf barrierefreie WCs angewiesen sind: mit Euro-Toilettenschlüssel kostenlos."
    : "";
  return `Zeiten: ${hours}\nPreis: ${price == null ? "unbekannt" : currency.format(price)}${payment}${key_access}`;
}

/** @returns {void} */
function render() {
  const selected = plan(data.sites, choice.value === "" ? null : Number(choice.value));
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());
  const warning = freshness(data, today);
  by_id("warning").textContent = warning;
  by_id("warning").hidden = !warning;
  by_id("result").hidden = !selected;
  by_id("notice").hidden = Boolean(selected);
  by_id("notice").textContent = choice.disabled
    ? "Keine passenden Einträge in diesem Datensatz."
    : "Kein Stopp gewählt. Wähle zuerst ein WC für deine Karte.";
  print_button.disabled = !selected;
  print_button.querySelector("span").textContent = selected && !selected.backup
    ? "Einzelstopp drucken" : "Karte drucken";
  if (!selected) return;

  const { first, backup, distance } = selected;
  by_id("first").textContent = first.standort;
  by_id("first_info").textContent = details(first);
  by_id("metres").textContent = backup
    ? `ca. ${Math.round(distance)} m Luftlinie · keine Wegstrecke`
    : `Suchradius ${radius_m} m Luftlinie`;
  by_id("second").textContent = backup ? backup.standort : "Kein Ersatz im Umkreis";
  by_id("second_info").textContent = backup
    ? details(backup)
    : "In Mitte ist kein weiteres passendes WC bis 500 m Luftlinie eingetragen. Bitte vorab eine Alternative klären.";
}

/** @returns {void} */
function load_sites() {
  const sample = typeof demo === "undefined" ? null : demo;
  const official = typeof mitte === "undefined" ? null : mitte;
  data = example.checked ? sample : official;
  by_id("demo_label").hidden = !example.checked;
  by_id("excluded").replaceChildren();
  choice.replaceChildren(new Option("Kein Stopp gewählt", ""));
  if (!data) {
    choice.disabled = print_button.disabled = true;
    by_id("result").hidden = by_id("warning").hidden = true;
    by_id("notice").hidden = false;
    by_id("notice").textContent = example.checked
      ? "Demodaten fehlen. Lokale Dateien prüfen."
      : "Stadtdaten fehlen. Lokale Dateien prüfen oder Demo wählen.";
    by_id("count").textContent = by_id("source").textContent = "";
    return;
  }
  const origin = example.checked ? "Fiktive Daten" : "Berlin WFS · Öffentliche Toiletten";
  const review = review_date(data);
  by_id("source").textContent = `${origin}\nDatenstand ${data.revision} · Abruf ${data.retrieved}` +
    (review ? `\nNach dem ${review} Daten neu prüfen.` : "");
  const sites = [...data.sites].sort((a, b) => a.standort.localeCompare(b.standort, "de"));
  const paired = document.createElement("optgroup");
  const single = document.createElement("optgroup");
  for (const site of sites) {
    const selection = plan(sites, site.fid);
    if (!selection) {
      const item = document.createElement("li");
      const reason = site.barrierearm === "ja" ? " · barrierearm" : "";
      item.textContent = `${site.standort} — barrierefrei: ${site.barrierefrei ?? "unbekannt"}${reason}`;
      by_id("excluded").append(item);
      continue;
    }
    const group = selection.backup ? paired : single;
    group.append(new Option(site.standort, site.fid));
  }
  paired.label = "Mit Ersatz bis 500 m";
  single.label = "Ohne Ersatz bis 500 m";
  if (paired.childElementCount) choice.append(paired);
  if (single.childElementCount) choice.append(single);
  choice.disabled = choice.options.length === 1;
  choice.selectedIndex = choice.disabled ? 0 : 1;
  by_id("count").textContent = `${paired.childElementCount} mit Ersatz · ${single.childElementCount} ohne Ersatz`;
  render();
}

choice.addEventListener("change", render);
example.addEventListener("change", load_sites);
print_button.addEventListener("click", () => window.print());
window.addEventListener("beforeprint", () => { if (data) render(); });
load_sites();
