// Berlin OSZ directory, CC0. Only pairs with a numbered second entry.
// Roles describe the directory entries. They never assign a course.
const directory = {
  checked: "2026-12-12",
  url: "https://www.berlin.de/osz/osz-karte/",
  courses: {
    BFS: "Berufsfachschule",
    "FS-SP": "Fachschule für Sozialpädagogik (Erzieherausbildung)",
    FS: "Fachschule (ohne Fachrichtung)",
    BS: "Berufsschule",
    "FOS 1": "Einjährige Fachoberschule",
    "FOS 2": "Zweijährige Fachoberschule",
    "FOS 13": "Fachoberschule nach FOS 2",
    bGym: "Berufliches Gymnasium",
    BOS: "Berufsoberschule",
    IBA: "Integrierte Berufsausbildungsvorbereitung",
    BAM: "Berliner Ausbildungsmodell",
    DQ: "Doppelt qualifizierender Bildungsgang",
  },
  schools: [
    {
      id: "04B05", name: "Anna-Freud-Schule", url: "https://www.anna-freud-osz.de/",
      sites: [
        { id: "04B05", role: "Hauptstandort", street: "Halemweg 22", zip: "13627",
          codes: ["BFS", "FOS 2", "FOS 13", "bGym", "FOS 1", "BOS", "FS"] },
        { id: "04B05 (1)", role: "Filiale", street: "Klixstraße 7", zip: "10823",
          codes: ["FOS 1", "FOS 2", "FOS 13", "bGym", "BOS", "FS"] },
      ],
      // Manual readings of the two location blocks on the school homepage.
      evidence: [
        {
          course: "BFS", code: "BFS", site: "04B05", address: "Halemweg 22, 13627 Berlin",
          checked: "2026-12-12", source: "https://www.anna-freud-osz.de/",
          note: "Im ersten Standortblock der Schulwebsite steht die BFS beim Halemweg.",
        },
        {
          course: "FS-SP", code: "FS", site: "04B05 (1)", address: "Klixstraße 7, 10823 Berlin",
          checked: "2026-12-12", source: "https://www.anna-freud-osz.de/",
          note: "Der zweite Standortblock der Schule nennt die Erzieherausbildung an der Klixstraße.",
          entrance: "Eingang über Grunewaldstraße 77",
        },
      ],
    },
    {
      id: "02B01", name: "August-Sander-Schule", url: "https://www.august-sander-schule.de/",
      sites: [
        { id: "02B01", role: "Hauptstandort", street: "Naglerstraße 1-3", zip: "10245",
          codes: ["IBA", "BS", "BFS", "BAM", "FOS 1"] },
        { id: "02B01 (1)", role: "Filiale", street: "Alt-Stralau 40-41", zip: "10245",
          codes: ["IBA", "BS", "BFS", "BAM", "FOS 1"] },
      ],
    },
    {
      id: "03B04", name: "Brillat-Savarin-Schule", url: "https://www.osz-gastgewerbe.de/",
      sites: [
        { id: "03B04", role: "Hauptstandort", street: "Buschallee 23a", zip: "13088",
          codes: ["IBA", "BS", "BAM", "BFS", "bGym", "FOS 1", "BOS", "DQ"] },
        { id: "03B04 (1)", role: "Filiale", street: "Darßer Straße 97", zip: "13051",
          codes: ["IBA", "BS", "BAM", "BFS", "bGym", "FOS 1", "BOS", "DQ"] },
      ],
    },
    {
      id: "06B03", name: "OSZ Bürowirtschaft 1", url: "https://osz-buerowirtschaft.de/",
      sites: [
        { id: "06B03", role: "Hauptstandort", street: "Ostpreussendamm 40", zip: "12207",
          codes: ["IBA", "BS", "BFS", "FOS 2", "FOS 1"] },
        { id: "06B03 (1)", role: "Zweiter Standort", street: "Florastraße 13", zip: "12163",
          codes: ["IBA"] },
      ],
    },
  ],
};

if (typeof module !== "undefined") module.exports = directory;
