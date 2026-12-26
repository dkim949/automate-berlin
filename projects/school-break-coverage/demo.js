"use strict";

// Entirely invented. These are not Berlin school closures.
const demo = {
  windows: [
    {name: "Beispielwoche 1", start: "2027-04-12", end: "2027-04-17"},
    {name: "Einzeltag", start: "2027-04-21", end: "2027-04-21"},
    {name: "Beispielwoche 2", start: "2027-04-26", end: "2027-04-30"},
  ],
  a: "12.04.2027 – 14.04.2027\n26.04.2027",
  b: "14.04.2027, 16.04.2027\n27.04.2027 – 29.04.2027",
};

if (typeof module !== "undefined") module.exports = demo;
