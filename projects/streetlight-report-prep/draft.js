"use strict";

// Six public WFS features read on 2026-12-12. Preserve IDs as strings.
// No coordinates, operational data or cabinet references are needed here.
const sample = [
  [148, "03809-2110148-00"],
  [149, "03809-2110149-00"],
  [150, "03809-2110150-00"],
  [151, "03809-2110151-00"],
  [152, "03809-2110152-00"],
  [153, "03809-2110153-00"],
].map(([kurznummer, leuchtstelle]) => ({
  ortsteil: "Buckow",
  strasse: "Rudower Straße",
  kurznummer,
  leuchtstelle,
  leuchtentyp: "Lichtmast mit Auslegerleuchte",
  symbolnr: 1005,
}));

const faults = new Map([
  ["dark", "Die Laterne bleibt bei Dunkelheit aus."],
  ["flicker", "Das Licht flackert."],
  ["daylight", "Die Laterne leuchtet auch am Tag."],
  ["damaged", "Die Laterne ist sichtbar beschädigt."],
]);

function clean(value) {
  return value.replace(/[\p{Default_Ignorable_Code_Point}\p{Cc}]/gu,
    character => /\s/u.test(character) ? " " : "").trim().replace(/\s+/gu, " ");
}

function key(value) {
  return clean(value).normalize("NFC").toLowerCase().replaceAll("ß", "ss");
}

function check_number(input, records) {
  if (input.source === "cabinet") return { state: "cabinet" };
  if (input.source === "unsure") return { state: "unsure" };
  if (input.source !== "pole") return { state: "start" };

  const number = input.number.trim();
  if (!number) return { state: "empty" };
  if (!/^[0-9]{1,4}$/.test(number)) return { state: "invalid" };
  if (!clean(input.street) || !clean(input.district)) return { state: "location" };

  // Count collisions before filtering by type. Never infer a pole from a number alone.
  const matches = records.filter(record =>
    key(record.strasse) === key(input.street) &&
    key(record.ortsteil) === key(input.district) &&
    record.kurznummer === Number(number)
  );
  if (!matches.length) return { state: "missing" };
  if (matches.length > 1) return { state: "ambiguous" };
  const [record] = matches;
  if (record.leuchtentyp !== "Lichtmast mit Auslegerleuchte" ||
      record.symbolnr !== 1005 || !record.leuchtstelle) {
    return { state: "unsupported" };
  }
  return { state: "candidate", record, number };
}

function prepare(input, records = sample) {
  const check = check_number(input, records);
  const omit = ["cabinet", "unsure", "missing", "ambiguous", "unsupported", "invalid"].includes(check.state);
  const can_confirm = check.state === "candidate" || omit;
  const confirmed = can_confirm && input.confirmed === true;

  const street = clean(input.street);
  const district = clean(input.district);
  const detail = clean(input.detail);
  const location = street && district && detail ? `${street}, ${detail}, Berlin-${district}` : "";
  const number = confirmed && !omit ? check.number : "";
  const fault = faults.get(input.fault) || "";
  const pending = [];
  if (!location) pending.push("Standort");
  if (!confirmed) pending.push(can_confirm ? "Bestätigung" : "Nummernprüfung");
  if (!fault) pending.push("Störung");
  return { check, can_confirm, confirmed, location, number, fault, pending };
}

if (typeof module !== "undefined") module.exports = { prepare, sample };
