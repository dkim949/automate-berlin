// Invented places and evidence states. No district data or citations.
const demo = {
  Musterhain: [
    [1, "Federballwiese", "Am gelben Netz", 99999, 2, true, "match", "general"],
    [2, "Satzpark", "An der Balluhr", 99999, 3, false, "match", "general"],
    [3, "Kantenplatz", "Am Rundlauf", 99999, 1, false, "match", "general"],
  ],
  Beispielau: [
    [4, "Schlägerfeld", "Südseite", 99999, null, false, "missing", "general"],
    [5, "Topspineck", "Unter den Bögen", 99999, 2, false, "conflict", "general"],
    [6, "Miniwiese", "Am Stern", 99999, 2, false, "match", "toddler"],
  ],
};

if (typeof module !== "undefined") module.exports = demo;
