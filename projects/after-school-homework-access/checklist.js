"use strict";

// Link targets identify the pages reviewed. No source response or directory rows are bundled.
const district = "https://www.berlin.de/ba-lichtenberg/auf-einen-blick/freizeit/sport/jfe/";
const wood_house = "Eingang beim Bezirk nachsehen. Weg zum Haus und Innenräume unbekannt.";
const kids = ["VAV · Kinderclub", "https://vav-lichtenberg.de/jugend-schule/kinderclub-kids-oase/"];
const youth = ["Caritas · Jugendzentrum", "https://www.caritas-berlin.de/beratungundhilfe/berlin/kinderjugendlichefamilien/magdalena"];

const leads = [
  {
    name: "kids-OASE",
    kind: "Kinderclub im HolzHaus",
    note: "Der Club nennt 6–14 Jahre. Die Öffnungszeiten wechseln mit der Jahreszeit und in den Ferien. Die genaue Lernzeit ist unbekannt.",
    access: wood_house,
    sources: [kids, ["Bezirk · Eintrag", district + "index.php/detail/161"]]
  },
  {
    name: "magda",
    kind: "Jugendzentrum im HolzHaus",
    note: "Caritas nennt ab 12, der Nachbarclub über 14 Jahre. Für 12–14 nachfragen. Hilfe nach dem Mittagessen, genaue Zeit unbekannt.",
    access: wood_house,
    sources: [youth, kids, ["Bezirk · Eintrag", district + "index.php/detail/158"]]
  },
  {
    name: "Lichtpunkt",
    kind: "Schülerclub",
    note: "Alter und Lernzeit unbekannt. Die Seiten des Trägers weichen bei Adresse, Etage und Öffnungstagen voneinander ab.",
    access: "Zuerst das richtige Haus klären. Der Hinweis zum Eingang gilt womöglich nur für einen Standort. Weg und Innenräume unbekannt.",
    sources: [
      ["Kiezspinne · Ort", "https://www.kiezspinne-fas.org/unsere-orte/sch%C3%BClerclub-lichtpunkt/"],
      ["Kiezspinne · Projekt", "https://www.kiezspinne-fas.org/unsere-aktivit%C3%A4ten/projekte/sch%C3%BClerclub-lichtpunkt/"],
      ["Bezirk · Eintrag", district + "index.php/detail/197"]
    ]
  },
  {
    name: "Weit.Blick",
    kind: "Familienzentrum",
    note: "Klasse 1–6, Alter unbekannt. Gilt der Donnerstagstermin ab 16:30 Uhr noch? Flyer und Einsatzzeit der Helfenden nennen verschiedene Endzeiten.",
    access: "Das Familienportal nennt einen rollstuhlgerechten Zugang. Weg zum Haus unbekannt. Brandschutztüren können den Weg zum Lernraum erschweren.",
    sources: [
      ["Stadtmission · Veranstaltungsflyer", "https://www.berliner-stadtmission.de/weitblick/veranstaltungen"],
      ["Stadtmission · Ehrenamt", "https://www.berliner-stadtmission.de/ehrenamt/vermittlung/einsatzstelle-hausaufgabenhilfe-familienzentrum-weitblick"],
      ["Familienportal · Zugang und Türen", "https://familienportal.berlin.de/artikel/berliner-familienzentren-in-lichtenberg"],
      ["Bezirk · Eintrag", district + "index.php/detail/218"]
    ]
  }
];

const checks = [
  { id: "help", label: "Hausaufgabenhilfe", hint: "Findet sie aktuell statt?",
    question: "Gibt es zurzeit betreute Hausaufgabenhilfe und noch freie Plätze? Muss man sich anmelden?" },
  { id: "age", label: "Alter oder Klasse", hint: "Passt die Zielgruppe?",
    question: "Für welche Altersgruppen oder Klassen ist die Hilfe offen? Muss man eine bestimmte Schule besuchen?" },
  { id: "time", label: "Termin", hint: "Passen Tag und Uhrzeit der Hilfe?",
    question: "An welchem Datum und von wann bis wann hilft jemand bei den Aufgaben? Gibt es Änderungen in den Ferien?" },
  { id: "approach", label: "Weg zum Haus", hint: "Bis zur Tür stufenlos?",
    question: "Welcher Weg führt vom Gehweg ohne Stufen oder andere Hindernisse bis zur Tür?" },
  { id: "entrance", label: "Eingang", hint: "Tür und Schwelle passierbar?",
    question: "Welcher Eingang ist zur Lernzeit offen, stufenlos und breit genug? Lässt sich die Tür selbst öffnen?" },
  { id: "inside", label: "Innenräume", hint: "Lernraum und WC erreichbar?",
    question: "Sind Lernraum und WC stufenlos nutzbar? Gibt es schwere Türen oder einen nötigen Aufzug, und funktioniert er?" }
];

const choices = { yes: "Ja", no: "Nein", unknown: "Unbekannt" };

/** @param {string} value @returns {"yes"|"no"|"unknown"} */
function answer(value) {
  return value === "yes" || value === "no" ? value : "unknown";
}

/**
 * Evaluate one enquiry. Only explicit answers count, regardless of website hints.
 * @param {Record<string, string>} answers
 * @returns {{ open: typeof checks, blockers: typeof checks, status: string, label: string }}
 */
function assess(answers = {}) {
  const open = checks.filter(check => answer(answers[check.id]) === "unknown");
  const blockers = checks.filter(check => answer(answers[check.id]) === "no");
  if (blockers.length) {
    return { open, blockers, status: "blocked", label: "Passt nicht" };
  }
  if (open.length) {
    return { open, blockers, status: "pending", label: open.length + " offen" };
  }
  return { open, blockers, status: "complete", label: "Passt laut Eingabe" };
}

if (typeof module !== "undefined") module.exports = { answer, assess, checks, leads, choices };
