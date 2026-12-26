// Reviewed together. Advance only after checking every service and boundary.
const checked_on = "2026-12-12";

const offices = {
  sbahn: {
    name: "S-Bahn Berlin",
    url: "https://sbahn.berlin/fahren/hilfe-fuer-unterwegs/fundservice/",
    en: {
      place: "S-Bahn Berlin",
      hint: "S-Bahn train or platform",
      action: "Use the S-Bahn loss report for an S-Bahn train or platform. Its online form covers the past four weeks.",
      link: "S-Bahn Fundservice",
    },
    de: {
      place: "S-Bahn Berlin",
      hint: "S-Bahn-Zug oder S-Bahnsteig",
      action: "Melde den Verlust im Zug oder am S-Bahnsteig bei der S-Bahn. Online geht das bis zu vier Wochen rückwirkend.",
      link: "S-Bahn-Fundservice",
    },
  },
  bvg: {
    name: "BVG",
    url: "https://www.bvg.de/de/service-und-kontakt/fundbuero",
    en: {
      place: "BVG",
      hint: "U-Bahn, BVG bus or tram",
      action: "Report online with BVG. For umbrellas, gloves, hats or scarves, ask in person at the BVG counter. These items aren’t listed online.",
      link: "BVG Fundbüro",
    },
    de: {
      place: "BVG",
      hint: "U-Bahn, BVG-Bus oder Straßenbahn",
      action: "Melde den Verlust online bei der BVG. Nach Schirmen, Handschuhen, Mützen oder Schals kannst du nur vor Ort am BVG-Schalter fragen.",
      link: "BVG-Fundbüro",
    },
  },
  db: {
    name: "Deutsche Bahn",
    url: "https://www.bahn.de/service/ueber-uns/fundservice",
    en: {
      place: "Deutsche Bahn (DB)",
      hint: "DB train or shared hall at a major rail station",
      action: "For trains, check DB’s operator list first. File one DB report online for items worth over €15 or of sentimental value. Otherwise ask the station lost property desk for help. For an international train, also file a report with the relevant partner railway (see the DB FAQ).",
      link: "DB Fundservice",
    },
    de: {
      place: "Deutsche Bahn (DB)",
      hint: "DB-Zug oder gemeinsame Halle im Fernbahnhof",
      action: "Prüfe bei Zügen die Betreiberliste der DB. Bei einem Wert über 15 € oder ideellem Wert kannst du einmal online bei der DB melden. Frag sonst bei der Fundstelle im Bahnhof nach. Bei einem internationalen Zug melde den Verlust zusätzlich bei der zuständigen Partnerbahn (siehe DB-FAQ).",
      link: "DB-Fundservice",
    },
  },
  street: {
    name: "Zentrales Fundbüro Berlin",
    url: "https://www.berlin.de/ba-tempelhof-schoeneberg/politik-und-verwaltung/aemter/amt-fuer-buergerdienste/fundbuero/",
    en: {
      place: "Street or public square",
      hint: "Outside the transport network",
      action: "Report online to the city now. This report only covers the city office.",
      link: "Berlin lost property office",
      follow_up: "The city asks you to skip general status checks by phone, email or in person during the first week. Transfers from collection points take at least three working days. You can still report now.",
    },
    de: {
      place: "Straße oder öffentlicher Platz",
      hint: "Außerhalb der Verkehrsmittel und Bahnhöfe",
      action: "Melde den Verlust jetzt online bei der Stadt. Die Meldung gilt nur für das Zentrale Fundbüro.",
      link: "Zentrales Fundbüro",
      follow_up: "Die Stadt bittet in der ersten Woche um Verzicht auf allgemeine Nachfragen vor Ort, per Telefon oder E-Mail. Die Weiterleitung von Annahmestellen dauert mindestens drei Werktage. Melden kannst du den Verlust sofort.",
    },
  },
};

const copy = {
  en: {
    title: "Lost something in Berlin?",
    intro: "Find the right lost property offices in one step.",
    scope: "Everyday items only. For IDs, cards, suspected theft or urgent risks, get official help immediately.",
    question: "Where might you have lost it?",
    instruction: "Unsure? Select all the places it could be.",
    help: "Not sure which to choose?",
    transfer: "Changing between U-Bahn and S-Bahn? Select BVG and S-Bahn. If you also walked outside, include the street.",
    station: "At a station with long-distance, regional and S-Bahn services, choose DB for the shared hall and S-Bahn for its platform. Unsure which? Select both.",
    other: "For another train, venue or operator, check with its staff directly. Don’t assume DB covers every train.",
    heading: "Who to contact",
    clear: "Reset",
    empty: "Select a place to see your list",
    example: "Try an example",
    sample: "Street + S-Bahn",
    local: "Nothing is saved or sent. Official links open online.",
    today: "You can report now. Take urgent action immediately.",
    multiple: "Check each possible office now. You don’t need to wait for a reply before checking another.",
    counters: "BVG and S-Bahn have separate counters at the same address. In person, try S-Bahn first, then BVG if needed.",
    boundary: "At a station with long-distance, regional and S-Bahn services, check with S-Bahn for its platform and DB for the shared hall.",
    follow_heading: "City follow-up only",
    sources: "Official sources",
    checked: "Checked",
    stale: "This guide may be out of date. Confirm the instructions on each official site.",
    note: "Independent guide. The order is a suggestion. Official sites have their own rules and privacy policies.",
    count: (size) => size === 1 ? "1 office to check" : size + " offices to check",
    jump: "View list",
  },
  de: {
    title: "Etwas in Berlin verloren?",
    intro: "Finde in einem Schritt die passenden Fundbüros.",
    scope: "Nur für Alltagsgegenstände. Bei Ausweisen, Karten, Diebstahlverdacht oder akuter Gefahr sofort offizielle Hilfe holen.",
    question: "Wo könnte es passiert sein?",
    instruction: "Unsicher? Wähle alle möglichen Orte aus.",
    help: "Unsicher bei der Auswahl?",
    transfer: "Zwischen U-Bahn und S-Bahn umgestiegen? Wähle BVG und S-Bahn. Warst du auch draußen unterwegs, nimm die Straße dazu.",
    station: "Am Bahnhof mit Fern-, Regional- und S-Bahn-Verkehr ist die DB für die gemeinsame Halle zuständig, die S-Bahn für den S-Bahnsteig. Bei Unsicherheit wähle beide.",
    other: "Bei anderen Zügen, Orten oder Betreibern frag direkt beim Personal nach. Die DB ist nicht für jeden Zug zuständig.",
    heading: "An wen wenden?",
    clear: "Zurücksetzen",
    empty: "Wähle einen Ort für deine Liste",
    example: "Beispiel ausprobieren",
    sample: "Straße + S-Bahn",
    local: "Keine Speicherung oder Meldung. Offizielle Links führen ins Netz.",
    today: "Du kannst den Verlust jetzt melden. Handle in dringenden Fällen sofort.",
    multiple: "Prüfe jetzt alle infrage kommenden Stellen. Du musst nicht erst auf eine Antwort warten.",
    counters: "S-Bahn und BVG haben getrennte Schalter an derselben Adresse. Frag vor Ort zuerst bei der S-Bahn, dann bei Bedarf bei der BVG.",
    boundary: "Frage für den S-Bahnsteig bei der S-Bahn und für die gemeinsame Bahnhofshalle bei der DB nach.",
    follow_heading: "Nur für Nachfragen bei der Stadt",
    sources: "Offizielle Quellen",
    checked: "Geprüft am",
    stale: "Diese Hinweise könnten veraltet sein. Prüfe die Angaben auf den offiziellen Seiten.",
    note: "Unabhängige Orientierungshilfe. Die Reihenfolge ist ein Vorschlag. Auf den verlinkten Seiten gelten eigene Regeln und Datenschutzhinweise.",
    count: (size) => size === 1 ? "1 Anlaufstelle" : size + " Anlaufstellen",
    jump: "Zur Liste",
  },
};

/**
 * Build a checklist for plausible places. Order is independent of click order.
 * @param {string[]} places
 * @param {"de"|"en"} language
 * @returns {{ids: string[], notes: string[]}}
 */
function contact_plan(places, language) {
  const ids = Object.keys(offices).filter((id) => places.includes(id));
  const words = copy[language];
  const notes = [];
  if (ids.length) notes.push(ids.length === 1 ? words.today : words.multiple);
  if (ids.includes("sbahn") && ids.includes("bvg")) notes.push(words.counters);
  if (ids.includes("sbahn") && ids.includes("db")) notes.push(words.boundary);
  return { ids, notes };
}

/**
 * Flag a missed monthly review as well as an implausibly early device clock.
 * @param {number} now_ms
 * @returns {boolean}
 */
function needs_review(now_ms) {
  const age_days = (now_ms - Date.parse(checked_on)) / 86400000;
  return !(age_days >= 0 && age_days < 31);
}

if (typeof module !== "undefined") {
  module.exports = { checked_on, offices, copy, contact_plan, needs_review };
}
