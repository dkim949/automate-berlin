// CC0 playground facts with local review results. See sources.md.
// id, name, location hint, postcode, tables, wheelchair symbol, directory comparison, review
const observed = {
  Dahlem: [
    [28, "Stewardstraße", "Ecke am Waldfriedhof", 14169, 2, true, "match", "general"],
    [34, "Thielpark und Triestpark", "Faradayweg", 14195, 2, false, "match", "general"],
  ],
  Lankwitz: [
    [64, "Gemeindepark Lankwitz", "Mühlenstraße", 12249, 2, false, "match", "general"],
  ],
  Lichterfelde: [
    [121, "Curtiusstraße 14", "Hans-Sachs-Str. 4a", 12205, 2, false, "match", "general"],
    [163, "Platz der US-Berlin-Brigade", "Platz der US-Berlin-Brigade", 14167, 2, true, "match", "general"],
    [97, "Ahlener Weg", "Lippstädter Straße", 12207, 2, false, "match", "general"],
    [130, "Johann-Baptist-Gradl-Grünanlage", "Blochmannstraße nördlich", 12209, 2, false, "match", "general"],
    [145, "Kolonie Schweizerland", "Osteweg", 14167, 2, false, "match", "general"],
    [190, "Teltowkanalpromenade", "An der Wiesenbaude / Königsberger Straße", 12207, 2, false, "match", "general"],
    [187, "Stubenrauchstraße 14b", "Stubenrauchstraße", 12203, 2, false, "address", "general"],
  ],
  Steglitz: [
    [268, "Külzer Straße 3", "Jeverstraße / Külzer Straße", 12169, 2, false, "match", "general"],
    [274, "Lenbachstraße 10", "Lenbachstraße", 12157, 2, false, "match", "general"],
    [244, "Breite Straße 6", "Mittelstraße / Breite Straße", 12167, 2, false, "match", "general"],
    [241, "Bäkepark", "Dalandweg, Klingsorstraße 93d", 12167, 2, false, "match", "general"],
    [292, "Peschkestraße 11", "Fregestraße", 12161, 2, false, "match", "general"],
    [238, "Bäkepark", "Rosengarten, Klingsorstraße 96a", 12203, 1, false, "conflict", "general"],
    [259, "Georg-von-Siemens-Park", "Kelchstraße", 12169, 2, false, "conflict", "general"],
    [265, "Harry-Bresslau-Park", "Lepsiusstraße", 12163, 2, false, "match", "works"],
    [295, "Ruth-Andreas-Friedrich-Park", "Am Fichtenberg", 12165, 2, false, "match", "toddler"],
    [310, "Stadtpark Steglitz", "Spielgarten", 12167, 2, false, "conflict", "general"],
  ],
  Zehlendorf: [
    [340, "Breitensteinweg", "Breitensteinweg", 14165, 3, false, "match", "general"],
    [394, "Nieritzweg", "Nieritzweg", 14165, 2, false, "match", "general"],
    [409, "Werner-Sylten-Weg", "Plaßstraße", 14165, 2, false, "match", "general"],
    [337, "Bolchener Straße", "Sundgauer Straße", 14167, 2, false, "match", "general"],
    [358, "Grünzug am Buschgraben", "Ludwigsf. / Neuruppiner Str.", 14165, 2, false, "match", "general"],
    [382, "Krumme Lanke", "Argentinische Allee ggü. Nr. 89", 14163, 2, false, "match", "general"],
    [400, "Ramsteinweg", "Ramsteinweg", 14165, null, false, "missing", "unknown"],
  ],
};

if (typeof module !== "undefined") module.exports = observed;
