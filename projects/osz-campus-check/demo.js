// Fictional data. No Berlin records or real school links.
const demo = {
  demo: true,
  courses: { LUX: "Lichtwerkstatt", TON: "Klangwerkstatt", WEB: "Webatelier" },
  schools: [{
    id: "X01", name: "Beispielschule Morgenstern",
    sites: [
      { id: "X01", role: "Hauptstandort", street: "Papiermond 3", zip: "00000", codes: ["LUX", "TON", "WEB"] },
      { id: "X01 (1)", role: "Filiale", street: "Wolkenbogen 8", zip: "00000", codes: ["LUX", "TON"] },
    ],
    evidence: [{
      course: "LUX", code: "LUX", site: "X01 (1)", address: "Wolkenbogen 8, 00000 Musterstadt",
      checked: "2000-01-01", source: "https://schule.example/",
      note: "Der erfundene Stundenplan ordnet die Lichtwerkstatt der Filiale zu.",
    }],
  }],
};

if (typeof module !== "undefined") module.exports = demo;
