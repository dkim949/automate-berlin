// Reviewed extract of Berlin's PKUPF and PSP layers. See README for the field mapping.
const call_plan = (() => {
  const checked = '2026-12-12';
  const review_due = '2027-03-12';
  const facilities = [
    {
      id: '01K02', type: 'PKUPF', name: 'Goldenherz Kurzzeitpflege',
      location: 'Maxstraße · 13347 Berlin',
      url: 'https://goldenherz.de/de/meta/kontakt/',
    },
    {
      id: '01K01', type: 'PKUPF', name: 'Residenz Schwyzer Straße',
      location: 'Schwyzer Straße · 13349 Berlin',
      url: 'https://www.alloheim.de/pflege-berlin-schwyzer-strasse/kontakt',
    },
  ];
  const offices = [
    {
      id: '01PSP01', type: 'PSP', name: 'Pflegestützpunkt Brückenstraße',
      location: 'Brückenstraße · 10179 Berlin',
      url: 'https://www.pflegestuetzpunkteberlin.de/standort/brueckenstrasse/',
    },
    {
      id: '01PSP02', type: 'PSP', name: 'Pflegestützpunkt Kirchstraße',
      location: 'Kirchstraße · 10557 Berlin',
      url: 'https://www.pflegestuetzpunkteberlin.de/standort/kirchstrasse/',
    },
    {
      id: '01PSP03', type: 'PSP', name: 'Pflegestützpunkt Reinickendorfer Straße',
      location: 'Reinickendorfer Straße · 13347 Berlin',
      url: 'https://www.pflegestuetzpunkteberlin.de/standort/reinickendorfer-strasse/',
    },
  ];

  const scripts = {
    PKUPF: {
      role: 'Einrichtung',
      opening: 'Guten Tag, ich suche vom … bis zum … eine Kurzzeitpflege. Können Sie für diesen Zeitraum einen Platz anbieten?',
      questions: [
        'Ist der gesamte Zeitraum möglich? Wenn nicht, gibt es eine Warteliste?',
        'Welche Kosten fallen an? Gibt es eine schriftliche Übersicht?',
        'Welche Unterlagen brauchen Sie bis wann?',
        'Wann und wie erhalte ich eine verbindliche Rückmeldung?',
      ],
    },
    PSP: {
      role: 'Beratung · keine Aufnahme',
      opening: 'Guten Tag, ich suche eine Kurzzeitpflege in Berlin-Mitte. Können Sie mir bei der Suche und den nächsten Schritten helfen?',
      questions: [
        'Welche weiteren Einrichtungen kann ich anfragen?',
        'Wie gehe ich vor, wenn ich nur Absagen bekomme?',
        'Mit wem kläre ich Kosten und Anträge?',
        'Was sollte ich für einen Beratungstermin vorbereiten?',
      ],
    },
  };

  /** @param {{first: string, office_id: string, swap: boolean}} choices
   *  @returns {Array<(typeof facilities)[number]>} Ordered contacts for this plan.
   */
  function order({ first, office_id, swap }) {
    const office = offices.find(item => item.id === office_id);
    if (!office || !['PKUPF', 'PSP'].includes(first) || typeof swap !== 'boolean') {
      throw new Error('Unbekannte Auswahl');
    }
    const pair = swap ? [...facilities].reverse() : facilities;
    return first === 'PSP' ? [office, ...pair] : [...pair, office];
  }

  /** @param {string} day Local calendar date in ISO format.
   *  @returns {boolean} Whether the snapshot needs an explicit age warning.
   */
  function needs_review(day) {
    return !(day >= checked && day < review_due);
  }

  return { checked, review_due, facilities, offices, scripts, order, needs_review };
})();

if (typeof module !== 'undefined') module.exports = call_plan;
