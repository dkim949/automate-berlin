"use strict";

// Berlin WFS • strassenbaeume • Fritz-Reuter-Allee • EPSG:25833, metres.
// Columns and the few presentation edits are documented in README.md.
const inventory = {
  checked: "2026-12-12",
  updated: "2026-04-09",
  sections: [
    { label: "Nr. 105–117", sites: ["89", "93", "96a", "90", "94"] },
    { label: "Nr. 99–105", sites: ["86d", "88b", "89", "87", "88a"] },
    { label: "Blaschkoallee", sites: ["1a", "1d", "145", "1b", "1e"] },
  ],
  trees: [
    // Standort, GIS ID, house reference, German name, botanical name, year, east, north
    ["89", "00008100_000bbaff", "gü.105", "Berg-Ahorn, Weiss-Ahorn", "Acer pseudoplatanus", 1935, 394556.66, 5811495.51],
    ["93", "00008100_000bbafb", "gü.111/113", "Pyramiden-Hainbuche", "Carpinus betulus 'Fastigiata'", 1975, 394532.26, 5811460.99],
    ["96a", "00008100_002cf9e5", "gü.117", "Eschen-Ahorn", "Acer negundo", 2001, 394508.23, 5811433.66],
    ["90", "00008100_000bbafe", "gü.109", "Berg-Ahorn, Weiss-Ahorn", "Acer pseudoplatanus", 1980, 394548.06, 5811479.35],
    ["94", "00008100_000be028", "gü.113", "Hainbuche", "Carpinus betulus", 1975, 394521.84, 5811448.86],
    ["86d", "00008100_002cf910", "gü.99", "Götterbaum", "Ailanthus altissima", 2001, 394583.10, 5811540.28],
    ["88b", "00008100_002cf914", "gü.103", "Spitz-Ahorn", "Acer platanoides", 2006, 394566.46, 5811509.59],
    ["87", "00008100_000bbb01", "gü.101", "Berg-Ahorn, Weiss-Ahorn", "Acer pseudoplatanus", 1985, 394576.39, 5811527.10],
    ["88a", "00008100_002cf912", "gü. 103", "Spitz-Ahorn", "Acer platanoides", 2006, 394574.37, 5811525.18],
    ["1a", "00008100_002aa110", "Blaschkoa.", "Feld-Ahorn", "Acer campestre", 1992, 394616.51, 5812457.17],
    ["1d", "00008100_002aa115", "Blaschkoa.", "Robinie", "Robinia pseudoacacia", 2001, 394620.64, 5812431.30],
    ["145", "00008100_00376415", "Ecke Blaschkoallee", "Silberblaue Spanien-Tanne", "Abies pinsapo 'Glauca'", 1990, 394617.92, 5812421.30],
    ["1b", "00008100_002aa10f", "Blaschkoa.", "Hainbuche", "Carpinus betulus", 1980, 394616.44, 5812446.40],
    ["1e", "00008100_002aa111", "Blaschkoa.", "Robinie", "Robinia pseudoacacia", 2007, 394621.30, 5812414.27],
  ].map(([site, id, house, name, botanical, year, east, north]) =>
    ({ site, id, house, name, botanical, year, east, north })),
};

if (typeof module !== "undefined") module.exports = inventory;
