"use strict";

// Fictional places and distances. Deliberately old so the warning can be tried offline.
const demo = {
  revision: "2024-01-01",
  retrieved: "2024-01-02",
  sites: [
    { fid: 1, standort: "Beispielplatz A", bezirk: "Mitte", barrierefrei: "ja",
      barrierearm: "ja", wickeltisch: "ja", x: 0, y: 0,
      oeffnungszeiten: "Mo–Fr 9–18 Uhr", nutzungsentgelt: 0.5, zahlungsart: "Karte" },
    { fid: 2, standort: "Musterbogen B", bezirk: "Mitte", barrierefrei: "ja",
      barrierearm: null, wickeltisch: "ja", x: 240, y: 180,
      oeffnungszeiten: null, nutzungsentgelt: null, zahlungsart: null },
    { fid: 3, standort: "Testufer C", bezirk: "Mitte", barrierefrei: "ja",
      barrierearm: null, wickeltisch: "ja", x: 1100, y: 0,
      oeffnungszeiten: "24h", nutzungsentgelt: 0, zahlungsart: null },
    { fid: 4, standort: "Fiktivpark D", bezirk: "Mitte", barrierefrei: "zum Teil",
      barrierearm: "ja", wickeltisch: "ja", x: 1090, y: 0,
      oeffnungszeiten: null, nutzungsentgelt: 0, zahlungsart: null },
    { fid: 5, standort: "Probehof E", bezirk: "Mitte", barrierefrei: null,
      barrierearm: null, wickeltisch: "ja", x: 1102, y: 0,
      oeffnungszeiten: null, nutzungsentgelt: null, zahlungsart: null },
  ],
};

if (typeof module !== "undefined") module.exports = demo;
