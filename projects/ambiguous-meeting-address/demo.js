"use strict";

// Fictional places and combinations, authored for this demo. No WFS records.
const demo_addresses = [
  ["Wolkenbrückstraße", 36, "", "10218", "Nordbogen", "Birkenkai"],
  ["Wolkenbrückstraße", 36, "", "12472", "Flussviertel", "Sonnenwerder"],
  ["Wolkenbrückstraße", 36, "", "13584", "Westhöhe", "Kleiner Forst"],
  ["Wolkenbrückstraße", 36, "A", "10218", "Nordbogen", "Birkenkai"],
  ["Wolkenbrückstraße", 36, "A", "12472", "Flussviertel", "Sonnenwerder"],
  ["Wolkenbrückstraße", 36, "B", "12472", "Flussviertel", "Sonnenwerder"],
  ["Wolkenbrückstraße", 37, "A", "10218", "Nordbogen", "Birkenkai"],
  ["Am Möwenbogen", 8, "", "13584", "Westhöhe", "Kleiner Forst"],
  ["Am Möwenbogen", 8, "", "13584", "Westhöhe", "Wiesenblick"]
].map(([street, number, suffix, postcode, district, locality]) =>
  ({ street, number, suffix, postcode, district, locality }));

if (typeof module !== "undefined") module.exports = demo_addresses;
