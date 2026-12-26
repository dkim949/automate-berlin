"use strict";

// Hand-transcribed WFS fields. Day numbers run from Sunday (0) to Saturday (6).
// Links are for explicit user navigation only. See sources.md for review notes.
const snapshot = {
  retrieved: "2026-12-12",
  updated: "2026-11-27",
  venues: [
    {
      id: 2, name: "Gropius Bau", street: "Niederkirchnerstraße 7",
      district: "friedrichshain-kreuzberg", entry: "yes",
      weekly: { "1345": "12:00–20:00", "06": "10:00–20:00" },
      holiday: "10:00–20:00",
      note: "The operator lists an earlier closing time than the district. Exhibition access and opening times do not establish the route or hours for the cool room.",
      links: {
        "Visitor hours": "https://www.berlinerfestspiele.de/gropius-bau/besuch/informationen",
        "Access guide": "https://www.berlinerfestspiele.de/gropius-bau/besuch/barrierefreiheit"
      }
    },
    {
      id: 3, name: "Passionskirche", street: "Marheinekeplatz 1",
      district: "friedrichshain-kreuzberg", entry: "yes",
      weekly: { "123": "14:00–18:00" },
      note: "The parish described cooling in June–August 2026. Other seasons are unconfirmed. Friday mobile outreach is not room access.",
      links: { "Parish bulletin · p. 48 (PDF)": "https://www.kght.de/uploads/wbYdmGsX/KircheundKiezSommer2026ohneKasualien.pdf" }
    },
    {
      id: 7, name: "Mehrgenerationenhaus Wassertor", street: "Wassertorstraße 48",
      district: "friedrichshain-kreuzberg", entry: "yes",
      weekly: { "1": "13:00–18:00", "2345": "10:00–18:00" },
      closed: [["2026-12-24", "2027-01-03"]],
      note: "Closes at 16:00 during Berlin summer school holidays. Check directly with the house. The district overview did not list this room at review.",
      links: { "House hours": "https://mgh-wassertor.de/kontakt/", "Building": "https://mgh-wassertor.de/das-haus/" }
    },
    {
      id: 9, name: "Dokumentationszentrum Flucht, Vertreibung, Versöhnung", street: "Stresemannstraße 90",
      district: "friedrichshain-kreuzberg", entry: "yes",
      weekly: { "023456": "10:00–19:00" },
      holiday: "10:00–19:00",
      note: "The centre lists holiday opening except Mondays. Its library has separate hours. General building access does not identify a route to the cool room.",
      links: {
        "Centre hours": "https://www.flucht-vertreibung-versoehnung.de/de/home",
        "Visitor FAQ": "https://www.flucht-vertreibung-versoehnung.de/de/haeufige-fragen"
      }
    },
    {
      id: 17, name: "Mark-Twain-Bibliothek", street: "Marzahner Promenade 54/55",
      district: "marzahn-hellersdorf", entry: "yes",
      weekly: { "1245": "10:00–19:30", "3": "14:00–19:30", "6": "10:00–14:00" },
      closed: [
        ["2026-04-03", "2026-04-06"], ["2026-05-01", "2026-05-02"], ["2026-05-14", "2026-05-16"],
        ["2026-10-03", "2026-10-03"], ["2026-12-24", "2027-01-02"], ["2027-05-01", "2027-05-01"]
      ],
      note: "Check whether cooling is active during an official heat warning and which part of the library is in use.",
      links: { "Library closures": "https://www.berlin.de/bibliotheken-mh/service/oeffnungszeiten-1567286.php" }
    },
    {
      id: 18, name: "Bibliothek Kaulsdorf", street: "Neue Grottkauer Straße 5",
      district: "marzahn-hellersdorf", entry: "yes",
      weekly: { "124": "12:00–19:00", "35": "09:00–13:00" },
      closed: [
        ["2026-09-28", "2026-09-29"], ["2026-10-27", "2026-10-30"],
        ["2026-12-24", "2027-01-01"], ["2027-12-24", "2027-12-31"]
      ],
      note: "Check heat-warning conditions and the route inside Forum Kienberg. The listing names Kaulsdorf-Nord at this address.",
      links: {
        "Library closures": "https://www.berlin.de/bibliotheken-mh/service/oeffnungszeiten-1567286.php",
        "Branch": "https://www.berlin.de/bibliotheken-mh/bibliotheken/bibliothek-kaulsdorf/"
      }
    },
    {
      id: 10, name: "AGNES · Margaretentreff", street: "Zachertstraße 52",
      district: "lichtenberg", entry: "limited",
      weekly: { "124": "10:00–15:00" },
      note: "Wheelchair access is limited. An accessible toilet does not establish a barrier-free route. Additional visits by appointment are excluded."
    },
    {
      id: 1, name: "Lindenkirche", street: "Homburger Straße 48",
      district: "charlottenburg-wilmersdorf", entry: "no",
      weekly: { "0123456": "10:00–16:00" },
      note: "The district specifies a heat-warning condition and narrower weekend hours. The city data marks wheelchair access as unavailable."
    }
  ]
};

if (typeof module !== "undefined") module.exports = snapshot;
