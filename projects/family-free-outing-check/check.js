"use strict";

/**
 * Return the Berlin calendar date, independently of the browser's time zone.
 * @param {Date} instant
 * @returns {string}
 */
function berlin_day(instant) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(instant);
}

/**
 * @typedef {object} Offer
 * @property {string} activity
 * @property {string} source
 * @property {string} checked_day
 * @property {string} price
 * @property {string} scope
 * @property {string} coverage
 * @property {string} fees
 */

/**
 * Check one admission route for the entire party. Unknown values never qualify.
 * @param {Partial<Offer>} offer Public tariff selections, without personal data.
 * @param {string} today Berlin calendar date in YYYY-MM-DD format.
 * @returns {{state: string, title: string, reason: string, action: string}}
 */
function check_offer(offer, today) {
  const { activity, price, fees, scope, coverage, source, checked_day } = offer;
  if (activity === "outside" || activity === "other") {
    return {
      state: "excluded", title: "Außerhalb des Checks",
      reason: activity === "outside" ? "Das Angebot liegt außerhalb Berlins."
        : "Eine kostenlose Leistung wie ein Bibliotheksausweis sagt nichts über den Eintritt aus.",
      action: "Wähle eine konkrete Freizeitaktivität für Familien in Berlin."
    };
  }
  if (source === "conflict" || source === "expired") {
    return {
      state: "unknown", title: source === "expired" ? "Tarif abgelaufen" : "Widerspruch",
      reason: source === "expired" ? "Die Bedingungen gelten nicht für den geplanten Besuch."
        : "Die Angaben zum selben Angebot passen nicht zusammen.",
      action: "Kläre beim Anbieter den gültigen Tarif für den Termin und den Buchungsweg."
    };
  }
  if (fees === "person" || fees === "order") {
    return {
      state: "paid", title: "Gebühr fällt an",
      reason: fees === "order" ? "Eine Pflichtgebühr pro Buchung macht auch Gratis-Tickets kostenpflichtig."
        : "Eine Pflichtgebühr pro Person kommt zum Eintritt hinzu.",
      action: "Gibt es einen gebührenfreien Weg? Prüfe ihn als eigenes Angebot, etwa den Kauf vor Ort."
    };
  }
  if (price === "paid" || price === "discount") {
    return {
      state: price === "paid" ? "paid" : "discount",
      title: price === "paid" ? "Eintritt kostet" : "Nur Rabatt",
      reason: price === "paid" ? "Mindestens eine Person zahlt Eintritt."
        : "Eine Ermäßigung allein belegt keinen Endpreis von 0 €.",
      action: "Prüfe, ob es für den Besuch einen eigenen Gratistarif für alle gibt."
    };
  }
  if (scope === "children" || coverage === "partial") {
    return {
      state: "partial", title: "Nicht für alle",
      reason: scope === "children" ? "Der Tarif gilt nur für Kinder. Die Begleitung ist nicht abgedeckt."
        : "Der Tarif deckt nicht die ganze Gruppe ab.",
      action: "Kläre den Eintritt für alle übrigen Personen. Ihr Preis bleibt offen."
    };
  }


  const pending = (reason, action) => ({ state: "unknown", title: "Noch offen", reason, action });
  if (activity !== "berlin") {
    return pending("Der Ort oder die Art des Angebots fehlt.",
      "Prüfe zuerst, ob es um eine Freizeitaktivität für Familien in Berlin geht.");
  }
  if (price !== "zero") {
    return pending("Der Eintrittspreis ist unklar.",
      "Suche in der Preisliste nach dem genauen Angebot. Ist der Eintritt ausdrücklich frei?");
  }
  if (!["person", "household", "everyone"].includes(scope) || (scope === "everyone" && coverage)) {
    return pending("Es ist unklar, für wen der Tarif gilt.",
      "Prüfe den Preis für Kinder, Erwachsene und weitere Begleitpersonen getrennt.");
  }
  if (scope === "person" && coverage !== "each") {
    return pending("Ein einzelner Nachweis gilt nicht automatisch für die ganze Gruppe.",
      "Kläre die Bedingungen und nötigen Nachweise für jede Person einzeln.");
  }
  if (scope === "household" && coverage !== "whole") {
    return pending("Die Haushaltsregel ist noch ungeklärt.",
      "Prüfe, wer zum Haushalt zählt, wie viele Personen mitdürfen und welche Nachweise nötig sind.");
  }
  if (fees !== "none") {
    return pending("Der Eintritt ist mit 0 € angegeben. Pflichtgebühren sind noch offen.",
      "Prüfe den Endpreis für den gewählten Buchungsweg, auch pro Bestellung.");
  }
  if (source !== "confirmed") {
    return pending("Die aktuellen Bedingungen sind noch offen.",
      "Vergleiche das Angebot heute mit der Preisseite des Anbieters für den Termin und den Buchungsweg.");
  }
  if (!today || checked_day !== today) {
    return { state: "unknown", title: "Erneut prüfen", reason: "Die Bestätigung stammt nicht von heute.",
      action: "Prüfe den Tarif heute erneut beim Anbieter." };
  }
  const terms = {
    everyone: "Der Tarif gilt für alle ohne Nachweis.",
    person: "Nur wenn jede Person die Bedingungen einzeln erfüllt und den erforderlichen Nachweis vorlegt.",
    household: "Nur wenn die Haushaltsregel ausdrücklich alle Mitkommenden einschließt und die Nachweise passen."
  };
  return {
    state: "zero", title: "0 € laut Tarif", reason: terms[scope] + " Keine Pflichtgebühren angegeben.",
    action: "Prüfe vor dem Losgehen Öffnungszeiten, freie Plätze und nötige Tickets."
  };
}

/**
 * Keep only zero-price slots, excluding examples even after an edit.
 * @param {Record<string, Partial<Offer>>} offers
 * @param {string} today
 * @returns {string[]}
 */
function shortlist(offers, today) {
  return ["A", "B", "C"].filter(key => offers[key] && check_offer(offers[key], today).state === "zero");
}

if (typeof module !== "undefined") module.exports = { berlin_day, check_offer, shortlist };
