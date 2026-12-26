# Prüfprotokoll vom 12.12.2026

Ziel war eine vollständige Liste der offenen Mo–Fr-Tage für ein Berliner Schuljahr, zwei Personen und einen Haushalt. Akzeptanzkriterien waren der Abgleich der veröffentlichten Zeiträume, der Erhalt von Einzeltagen und eine nachvollziehbare Änderung der Liste nach einer Zusage. Alle Zusagen sind erfunden.

## Beobachtung an den öffentlichen Quellen

Alle Links wurden am 12.12.2026 geprüft. Die Schulverwaltung veröffentlicht beide Kalender. Ihr Abgleich ist eine Konsistenzprüfung derselben Quelle.

| Quelle | Beobachtung |
| --- | --- |
| [Datenregister, Schulferienkalender](https://datenregister.berlin.de/api/3/action/package_show?id=schulferienkalender-1736422) | HTTP 200. Senatsverwaltung für Bildung, Jugend und Familie. Aktualisierung 09.11.2026. Lizenzfeld `cc-by`, [allgemeiner Lizenzlink](https://opendefinition.org/licenses/cc-by/) ohne Versionsangabe im Datensatz. Keine Annahme einer bestimmten Version. |
| [CSV](https://www.berlin.de/sen/bildung/service/daten/berliner-schulferien.csv) | HTTP 200, 16.028 Byte, 30 BE-Zeilen. Semikolon, Latin-1-kompatible Zeichen, zusätzliche Spalten und Leerzeilen. Beginn und Ende inklusive. |
| [ICS-Download](https://www.berlin.de/sen/bjf/service/kalender/ferien/schulferien_berlin.ics?ts=1793867860) | HTTP 200, 5.363 Byte. 30 ganztägige Ereignisse. Nach Abzug eines Tages vom exklusiven DTEND stimmen alle 30 sortierten Datumspaare inklusive Mehrfachvorkommen überein. |
| [Ferientermine und Ausnahmen](https://www.berlin.de/sen/bjf/service/kalender/ferien/termine/) | Download und Abo werden angeboten. Die allgemeinen Termine schließen besondere Ferienordnungen und religiös bedingte freie Tage aus. |

Die Auswahl `2026/2027` ergab **7 Zeiträume, 90 verschiedene Tage, 68 Mo–Fr und 22 Sa/So**. Die Auswahl erfolgt vor der Tagesberechnung. Der Sommer bleibt vollständig enthalten. Der CSV-Leser in [coverage.js](coverage.js) erwartet die ersten neun Felder des beobachteten Formats, BE-Kennung, ganztägige Einträge und Daten im Format TT.MM.JJJJ. Der Datumsabgleich prüft keine Namen oder digitale Signatur. Nur die Originalquelle verwenden.

**Stichprobe mit erfundenen Zusagen auf zwei echten Zeiträumen** · Für den 1.–6. Februar und den Einzeltag 7. Mai 2027 gab es sechs Mo–Fr-Tage. A übernahm den 1. und 3. Februar, B den 2. und 4. Februar. Offen blieben Freitag, **5. Februar**, und Freitag, **7. Mai**. Der 6. Februar war Samstag. Diese Teilmenge ist vom Gesamtergebnis und von der vollständig erfundenen April-Demo getrennt.

## Reicht ein gemeinsamer Kalender?

**Für die manuelle Entscheidung in allen fünf Beispielen ja**, sofern beide Zusagen als eigene, erkennbare ganztägige Termine vorliegen. Ein allgemeiner Frei/Belegt-Status sagt nicht, wer die Betreuung übernimmt. Google Kalender dokumentiert [Sichtbarkeit](https://support.google.com/calendar/answer/15716974?hl=en) und [Drucken mit ausgeblendeten Wochenenden](https://support.google.com/calendar/answer/41067?hl=en). Das Berliner Ferienabo kann die Schicht mit den schulfreien Tagen liefern. In diesen Anleitungen fanden wir keinen Schritt, der nur die Lücken nach Abzug beider Zusagelisten kopiert.

Für den Vergleich wurden die drei ganztägigen Terminreihen auf einer gemeinsamen Datumsachse von Hand abgelesen. In jeder Zeile zählen nur markierte schulfreie Wochentage ohne A oder B. Alle Zahlen sind **erfundene Apriltage 2027**. Die ersten fünf Tests in [coverage.test.js](coverage.test.js) vergleichen die Berechnung mit diesen Sollwerten.

| Fall | Schulfrei | A | B | Manuell offen | Pilot offen |
| --- | --- | --- | --- | --- | --- |
| Einzeltag | 9 | — | — | 9 | 9 |
| Wechsel mit Lücke | 12–16 | 12–13 | 15–16 | 14 | 14 |
| Gemeinsamer Mittwoch | 12–16 | 12–14 | 14–16 | keine, beide am 14. | keine, beide am 14. |
| Freitag bis Montag | 16–19 | 16 | 17–18 | 19 | 19 |
| Doppelte Termine und Folgewoche | 12–14, 14–16, 23 | 12–13, 13 | 14–15 | 16, 23 | 16, 23 |

Die Kalenderansicht reicht zum Ablesen. Der Pilot fasst auch verstreute Tage automatisch zu einer Liste zusammen. Dafür müssen die Zusagen hier erneut eingegeben werden. Keine Anmeldung an einem Kalenderdienst, keine Studie mit Familien, keine gemessenen Bedienzeiten oder Fehlerraten. Der Nutzen bleibt offen. Nächster Entscheidungstest wäre dieselbe Aufgabe über zehn Wochen mit gemeinsamem Kalender und Pilot einschließlich Eingabe und Ausgabe. Bei fehlendem Zeitvorteil oder einem verlorenen Einzeltag den Pilot nicht ausweiten.

## Ausgeführte Prüfungen

Vom Projektordner aus, Node.js v25.6.1. Der letzte Befehl nutzt eine bereits vorhandene lokale Playwright-Installation (1.66.0) und Chromium 160.0.8195.19. Der Cache-Pfad ist gerätespezifisch. Ist Playwright direkt verfügbar, entfällt `NODE_PATH`.

```sh
for file in *.js; do node --check "$file" || exit 1; done
TZ=Europe/Berlin node --test coverage.test.js
TZ=Pacific/Honolulu node --test coverage.test.js
node check-official.js
NODE_PATH="$HOME/.npm/_npx/e41f203b7505f1fb/node_modules" node smoke.js --official --screenshot
```

- 6 JavaScript-Dateien syntaktisch geprüft. Je **17/17** Tests in zwei Zeitzonen, dieselben 17 Fälle. Einschließlich Sommerzeit, Jahreswechsel, beider Grenzen, Überschneidung, Leerzeilen, ungültiger Daten und exklusivem ICS-Ende.
- [check-official.js](check-official.js) führte zwei GETs mit jeweils 12 Sekunden Zeitlimit und 128 KiB Obergrenze durch. Ergebnis oben. Ein fehlgeschlagener Abruf, ein Zeitformatwechsel oder eine Abweichung beendet die Prüfung mit Fehler.
- [smoke.js](smoke.js) öffnete die lokale Datei in einem offline geschalteten Browser mit Zeitzone America/Los_Angeles. Die Demo wechselte von drei auf zwei offene Tage. Kopiertext und Druckansicht stimmten überein. Fehlerhafte Eingabe, vollständige Abdeckung, verweigerte Zwischenablage, falsche CSV und Breite 360 px wurden geprüft. [demo.png](demo.png) zeigt nur die erfundene Demo.
- Für den zweiten Durchlauf im selben Browser lud der Testprozess die öffentliche CSV einmal separat in den Speicher. Der Import entfernte die Demo-Zusagen. Der Ausdruck enthielt 68 Datumszeilen. Zwei künstliche Listen über das ganze Jahr ließen nur den 5. Februar und den 7. Mai übrig. Nach Zuweisung des 7. Mai an B stand nur der 5. Februar in der Kopiervorlage. Keine externen Browseranfragen oder JavaScript-Fehler beobachtet.
- Kopieren per Test-Doppel und markierter Ersatzliste geprüft, Druck per Druck-CSS und A4-PDF im Speicher. Keine Änderung der Systemzwischenablage, kein physischer Druck. Safari, Firefox, echte Mobilgeräte, Screenreader und die Termine einzelner Schulen blieben ungeprüft.

## Wartung

Die Projektbetreuung prüft halbjährlich und nach Korrekturen die oben verlinkte Seite, die aktuelle Downloadadresse und die Lizenz. Bei Abweichung CSV und ICS erneut vergleichen und besonders Einzeltage und Jahresgrenzen kontrollieren. Erst nach fachlicher Prüfung den SHA-256-Wert in `coverage.js` ändern. Seine Eingabe sind die sortierten Zeichenketten `YYYY-MM-DD/YYYY-MM-DD` der ausgewählten inklusiven Zeiträume, mit einem LF dazwischen und ohne abschließenden Zeilenumbruch, UTF-8. Zähler, Prüfdatum, Tests und Dokumentation gemeinsam anpassen. Für ein anderes Schuljahr auch die Eingabegrenzen und die angezeigten Jahreszahlen ändern. Keine automatische Übernahme von Änderungen.

## Arbeitsbereich

Im Stammverzeichnis des Pilot-Worktrees zeigte `git status --short --branch --untracked-files=all` vor Beginn nur den Branch `pilot/ab02-school-break-coverage`. Bei der Abschlusskontrolle lieferte `git diff --stat HEAD --` keine Ausgabe (0 geänderte versionierte Dateien). Derselbe Statusbefehl zeigte 12 neue, nicht versionierte Dateien, alle unter `projects/school-break-coverage/`. Kein Staging, Commit oder Merge.
