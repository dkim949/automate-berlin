// Bezirksamt Reinickendorf (OE Sozialraumorientierte Planungskoordination)
// https://datawrapper.dwcdn.net/qLtzS/28/dataset.csv · https://creativecommons.org/licenses/by/4.0/
// Selection, short labels, summaries, grouping, areas split and awards converted to cents.
// Records counted from 1 after the header. The source has no total budget field.
const examples = [
  {
    record: 1, theme: "play", icon: "knight",
    title: "Schach auf dem Schulhof",
    original: "Großes Schachspiel für unseren Schulhof",
    purpose: "Ein großes Schachspiel für den Schulhof kaufen und aufbauen.",
    areas: ["Tegel Süd"], year: 2025, award_cents: 156000,
  },
  {
    record: 26, theme: "play", icon: "dice",
    title: "Rechenspiele für die 1. Klasse",
    original: "25 Mathepaten für die 1. Klasse",
    purpose: "Spiele zum Zahlenlernen und Rechnen kaufen und selbst herstellen.",
    areas: ["Reinickendorf West", "Reinickendorf Ost", "Märkisches Viertel"], year: 2024, award_cents: 180000,
  },
  {
    record: 35, theme: "play", icon: "slide",
    title: "Winterspielplatz mit Elterncafé",
    original: "Winterspielplatz mit Elterncafé",
    purpose: "Spielgeräte für einen überdachten Winterspielplatz anschaffen.",
    areas: ["Reinickendorf Ost"], year: 2024, award_cents: 184437,
  },
  {
    record: 2, theme: "nature", icon: "leaf",
    title: "Pflanzen und Nisthilfen",
    original: "Naturschutz-im-Kiez",
    purpose: "Mit der Nachbarschaft pflanzen und Nistplätze für Insekten schaffen.",
    areas: ["Waidmannslust"], year: 2025, award_cents: 18240,
  },
  {
    record: 34, theme: "nature", icon: "drop",
    title: "Straßenbäume gießen",
    original: "Baumgieß-Aktion",
    purpose: "Einen Bollerwagen für das Gießen der Straßenbäume anschaffen.",
    areas: ["Reinickendorf West"], year: 2024, award_cents: 9980,
  },
  {
    record: 36, theme: "nature", icon: "sprout",
    title: "Naturschutz im Kiez",
    original: "Naturschutz-im-Kiez",
    purpose: "Im Viertel Müll beseitigen und gemeinsam pflanzen.",
    areas: ["Reinickendorf Ost"], year: 2024, award_cents: 110043,
  },
  {
    record: 5, theme: "sport", icon: "boat",
    title: "Paddelangebote für Familien und Schulen",
    original: "Neue Paddel-Angebote für Schulklassen sowie geflüchtete Familien und Kinder in Tegel",
    purpose: "Stechpaddel und Schwimmwesten für neue Paddelgruppen kaufen.",
    areas: ["Tegel"], year: 2025, award_cents: 195200,
  },
  {
    record: 31, theme: "sport", icon: "bike",
    title: "Radtouren für Jugendliche",
    original: "Fahr Rad",
    purpose: "Fahrräder für gemeinsame Touren und Ausflüge anschaffen.",
    areas: ["Märkisches Viertel"], year: 2024, award_cents: 200000,
  },
  {
    record: 33, theme: "sport", icon: "mat",
    title: "Ringen mit Kindern und Jugendlichen",
    original: "Ringen und Raufen nach Regeln",
    purpose: "Matten für den Unterricht im Ringen kaufen.",
    areas: ["Reinickendorf Ost"], year: 2024, award_cents: 200000,
  },
  {
    record: 14, theme: "events", icon: "stage",
    title: "Kulturfest im Strandbad",
    original: "Kulturfest Strandbad Tegelsee",
    purpose: "Bühne und Technik mieten und eine Konstruktion für den Vorhang bauen.",
    areas: ["Konradshöhe/Tegelort"], year: 2025, award_cents: 200000,
  },
  {
    record: 8, theme: "events", icon: "table",
    title: "Festzeltgarnituren für die Feuerwehr",
    original: "16 Festzeltgarnituren für die Jugendfeuerwehr und Freiwillige Feuerwehr Tegelort",
    purpose: "16 Tisch- und Bankgarnituren für Feste und Veranstaltungen kaufen.",
    areas: ["Konradshöhe/Tegelort"], year: 2025, award_cents: 190400,
  },
  {
    record: 39, theme: "events", icon: "flag",
    title: "Treffen im Sportverein",
    original: "Begegnungstreffen von ehrenamtlichen Helfern und Mitgliedern des TSV Berlin-Wittenau",
    purpose: "Bierzeltgarnituren für Treffen von Ehrenamtlichen und Mitgliedern kaufen.",
    areas: ["Märkisches Viertel"], year: 2024, award_cents: 193700,
  },
];

if (typeof module !== "undefined") module.exports = examples;
