const sport = "https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/";
const sources = {
  catalog: "https://datenregister.berlin.de/api/3/action/package_show?id=simple_search_wwwberlindebasteglitzzehle_a57042167a9f08db2530f48a5faf4e1c_lesearchspielplaetze",
  data: sport + "simple-search-spielplaetze/index.php/index/all.json?q=",
  directory: sport + "artikel.92680.php",
  playgrounds: sport + "artikel.92681.php",
  works: sport + "artikel.1641381.php",
  rules: "https://www.berlin.de/sen/uvk/natur-und-gruen/stadtgruen/oeffentliche-gruen-und-erholungsanlagen/besondere-nutzungen/",
  ages: "https://www.berlin.de/sen/uvk/natur-und-gruen/stadtgruen/kinderspielplaetze/oeffentliche-und-private-spielplaetze/",
  signs: "https://www.berlin.de/sen/uvk/natur-und-gruen/stadtgruen/oeffentliche-gruen-und-erholungsanlagen/gruenanlagengesetz/",
};

if (typeof module !== "undefined") module.exports = sources;
