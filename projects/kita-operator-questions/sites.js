"use strict";

// Berlin Kita WFS, 2025-12-31. Keep e_nr and t_nr as strings, including leading zeroes.
const providers = {
  "1224": {
    name: "GFJ",
    policy_url: "https://www.gfj-berlin.de/ueber-uns/",
    symbol: "flower",
  },
  "1227": {
    name: "Fröbel",
    policy_url: "https://www.froebel-gruppe.de/paedagogik/paedagogik",
    symbol: "blocks",
  },
  "0120": {
    name: "Kindergärten City",
    policy_url: "https://www.kindergaertencity.de/wir-ueber-uns/paedagogische-leitlinien",
    symbol: "sun",
  },
};

const sites = [
  {
    e_nr: "01010010", t_nr: "1224", name: "F.A.I.R.play",
    address: "Albrechtstr. 20 · 10117",
    url: "https://www.gfj-berlin.de/kita-fairplay/",
  },
  {
    e_nr: "01010170", t_nr: "1224", name: "Kinderakademie",
    address: "Habersaathstr. 13 · 10115",
    url: "https://www.gfj-berlin.de/kita-kinderakademie/",
  },
  {
    e_nr: "01010460", t_nr: "1224", name: "Pusteblume",
    address: "Sebastianstr. 23 · 10179",
    url: "https://www.gfj-berlin.de/kita-pusteblume/",
  },
  {
    e_nr: "01010450", t_nr: "1224", name: "Villa Murkelmaier",
    address: "Sebastianstr. 22 · 10179",
    url: "https://www.gfj-berlin.de/kita-villa-murkelmaier/",
  },
  {
    e_nr: "01010030", t_nr: "1227", name: "Casa Fantasia",
    address: "Anklamer Str. 38 · 10115",
    url: "https://casafantasia.froebel.info/fuer-familien/anmeldung",
  },
  {
    e_nr: "01010280", t_nr: "1227", name: "Traumzauberbaum",
    address: "Mollstr. 7A · 10178",
    url: "https://traumzauberbaum.froebel.info/fuer-familien/anmeldung",
  },
  {
    e_nr: "01010150", t_nr: "0120", name: "Kita Gartenstraße",
    address: "Gartenstr. 107 · 10115",
    url: "https://www.kindergaertencity.de/gartenstr-107",
  },
  {
    e_nr: "01010200", t_nr: "0120", name: "Kita Jerusalemer Straße",
    address: "Jerusalemer Str. 10/12 · 10117",
    url: "https://www.kindergaertencity.de/jerusalemer-str-10-12",
  },
  {
    e_nr: "01010250", t_nr: "0120", name: "Kita Max-Beer-Straße",
    address: "Max-Beer-Str. 24–26 · 10119",
    url: "https://www.kindergaertencity.de/max-beer-str-24-26",
  },
];

if (typeof module !== "undefined") module.exports = { providers, sites };
