"use strict";

// Curated by BSN, not by matching substrings in club names. See sources.html.
const partnerships = (() => {
  const snapshot = { provider: "15.09.2025", checked: "12.12.2026" };
  const sports = ["Volleyball", "Basketball", "Fußball", "Handball", "Turnen"];
  const labels = { club: "Verein genannt", project: "Projekt", none: "Kein Eintrag" };
  const viktoria = "SV Rot-Weiß Viktoria Mitte 08 e. V.";

  const schools = [
    {
      bsn: "01G01",
      name: "Grundschule am Arkonaplatz",
      profile: "AG-Plan 2026/27 · 14.09.2026",
      records: {
        Volleyball: {
          field: "schul_ver", partner: viktoria,
          note: "Im AG-Plan 2026/27 ist Volleyball nicht aufgeführt.",
          question: "Gibt es in diesem Schuljahr eine Volleyball-AG mit Viktoria Mitte, auch wenn sie im AG-Plan fehlt?"
        },
        Fußball: {
          field: "schul_ver", partner: viktoria,
          note: "Der AG-Plan nennt Fußball mit Viktoria Mitte.",
          question: "Findet die Fußball-AG mit Viktoria Mitte wie im Plan statt und wie ist der Einstieg möglich?"
        },
        Turnen: {
          field: "schul_ver", partner: viktoria,
          note: "Der AG-Plan nennt Turnen mit Viktoria Mitte.",
          question: "Findet die Turn-AG mit Viktoria Mitte in diesem Schuljahr statt und welche Gruppen sind offen?"
        }
      }
    },
    {
      bsn: "01G07",
      name: "GutsMuths-Grundschule",
      profile: "Schulprogramm · Januar 2025",
      records: {
        Basketball: {
          field: "and_proj", partner: "ALBA macht Schule",
          note: "Das Schulprogramm verbindet das Projekt mit Basketball. Auch ALBA berichtete darüber am 15.07.2022.",
          question: "Läuft das Basketballprojekt mit ALBA in diesem Schuljahr und wer kann daran teilnehmen?"
        },
        Volleyball: {
          note: "Die Schule nennt Volleyball als mögliche Kurswahl. Ein Verein bleibt offen.",
          question: "Wird der im Schulprogramm erwähnte Volleyballkurs dieses Schuljahr angeboten und ist ein Verein beteiligt?"
        },
        Fußball: {
          note: "Das Schulprogramm nennt Fußball bei internen Wettkämpfen. Eine Kooperation ist damit nicht belegt.",
          question: "Gibt es über die Wettkämpfe hinaus eine regelmäßige Fußball-AG oder könnten wir eine anregen?"
        }
      }
    },
    {
      bsn: "01G19",
      name: "Hansa-Grundschule",
      profile: "AG-Liste 2026/27 · ohne Tagesdatum",
      context: "SPORT VERNETZT nennt BC Lions Moabit ohne Sportart. Daraus lässt sich keine Basketball-AG ableiten.",
      records: {
        Volleyball: {
          field: "schul_ver", partner: "Sport-Club Charlottenburg e. V.",
          note: "Die Schule meldete am 09.07.2024 eine Pause. Der Ligabericht vom 20.03.2026 belegt keinen Neustart. In der AG-Liste fehlt Volleyball.",
          question: "Gibt es nach der Pause wieder eine Volleyball-AG und welcher Verein begleitet sie?"
        },
        Handball: {
          field: "pms", partner: "Füchse Berlin Reinickendorf e. V.",
          note: "Die AG-Liste nennt Handball, lässt die Rolle der Füchse aber offen.",
          question: "Findet die Handball-AG in diesem Schuljahr mit den Füchsen Berlin statt und wie ist die Teilnahme geregelt?"
        },
        Fußball: {
          note: "Die Schule listet Fußball als AG. Im Berliner Datensatz fehlt dafür ein Verein.",
          question: "Findet die aufgeführte Fußball-AG statt und welcher Verein könnte sie unterstützen?"
        },
        Basketball: {
          note: "Für Basketball fehlt eine eindeutige Zuordnung in der AG-Liste und im Berliner Datensatz."
        }
      }
    }
  ];

  /**
   * Compare exactly two distinct activities across the three archived records.
   * @param {string[]} choices German sport names, in display order.
   * @returns {Array<{bsn:string, name:string, profile:string, context?:string, cells:object[]}>}
   */
  function compare(choices) {
    if (!Array.isArray(choices) || choices.length !== 2 ||
        !sports.includes(choices[0]) || !sports.includes(choices[1]) || choices[0] === choices[1]) {
      throw new RangeError("Bitte zwei verschiedene Sportarten auswählen.");
    }
    return schools.map(({ records, ...school }) => ({
      ...school,
      cells: choices.map(sport => {
        const record = records[sport] ?? {};
        const kind = record.field === "and_proj" ? "project" : record.field ? "club" : "none";
        return {
          sport, kind, label: labels[kind], field: record.field, partner: record.partner,
          note: record.note ?? "In der geprüften Schulquelle ist keine passende Kooperation belegt.",
          question: record.question ??
            `Gibt es bereits ein Angebot für ${sport} oder könnten wir eine Kooperation mit einem Verein anregen?`
        };
      })
    }));
  }

  /**
   * Prepare the same self-contained request for screen, copying and printing.
   * @param {ReturnType<typeof compare>[number]} row Selected school and activities.
   * @returns {{subject:string, intro:string, questions:string[], closing:string, text:string}}
   */
  function request_for(row) {
    const subject = `Elternabend · ${row.name} (${row.bsn})`;
    const intro = "Liebes Schulteam,\nbitte nehmen Sie diese Fragen auf die Tagesordnung des nächsten Elternabends.";
    const questions = row.cells.map(cell => cell.question);
    const closing = "Bitte informieren Sie uns auch über Termine, Kosten und Anmeldung. Vielen Dank!";
    const context = `Grundlage: Berliner Sportkooperationen vom ${snapshot.provider} und ${row.profile}. Aktueller Betrieb, Teilnahme und freie Plätze sind unbestätigt.`;
    const text = [subject, intro, ...questions.map((q, i) => `${i + 1}. ${q}`), closing, context].join("\n\n");
    return { subject, intro, questions, closing, context, text };
  }

  return { snapshot, sports, compare, request_for };
})();

if (typeof module !== "undefined") module.exports = partnerships;
