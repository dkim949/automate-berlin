"use strict";

const by_id = id => document.getElementById(id);
const demo_mode = new URLSearchParams(location.search).has("demo");
const data = demo_mode ? demo : directory;
const schools = by_id("school");
const courses = by_id("course");
const date_de = date => date.split("-").reverse().join(".");

if (demo_mode) {
  by_id("fiction").hidden = false;
  by_id("map").hidden = true;
  by_id("toggle").href = "index.html";
  by_id("toggle").textContent = "Zurück zu den Berliner Schulen";
  by_id("subtitle").textContent = "Teste die Zuordnung mit erfundenen Daten.";
  document.title = "Fiktives Beispiel · OSZ Standortcheck";
}

for (const school of data.schools) schools.add(new Option(school.name, school.id));

/** @param {boolean} initial @returns {void} */
function select_school(initial) {
  const school = data.schools.find(item => item.id === schools.value);
  courses.replaceChildren(new Option("Bitte auswählen", ""));
  for (const [key, name] of Object.entries(data.courses)) {
    if (key === "FS-SP" && school.id !== "04B05") continue;
    const label = key === "FS-SP" ? "FS – Sozialpädagogik" : key === "DQ" ? name : `${key} – ${name}`;
    courses.add(new Option(label, key));
  }
  courses.add(new Option("Anderer / unbekannter Bildungsgang", "other"));
  if (initial) courses.value = demo_mode ? "LUX" : "BFS";
  render();
}

/** @returns {void} */
function render() {
  const school = data.schools.find(item => item.id === schools.value);
  const course = courses.value;
  const code = directory_code(course);
  const title = course === "FS-SP" || course === "DQ" ? data.courses[course] : code;
  const has_code = Boolean(course && course !== "other");
  const result = check(school, course, demo_mode);
  const listings = school.sites.filter(site => site.codes.includes(code)).length;
  by_id("print_title").textContent = `${school.name} · ${courses.selectedOptions[0].textContent}`;

  by_id("answer").classList.toggle("unknown", !result);
  by_id("symbol").setAttribute("d", result ? "M6 11l3 3 6-6" : "M11 5v8m0 2v2");
  by_id("entrance").hidden = !result?.evidence.entrance;
  by_id("entrance").textContent = result?.evidence.entrance || "";
  const verify = by_id("verify");
  verify.hidden = demo_mode;
  if (!demo_mode) verify.href = result?.evidence.source || school.url;

  if (result) {
    const { site, evidence } = result;
    by_id("state").textContent = demo_mode ? "Zuordnung im Beispiel" :
      `Schulangabe geprüft · ${date_de(evidence.checked)}`;
    by_id("destination").textContent = site.street;
    by_id("detail").textContent = `${site.zip} ${demo_mode ? "Musterstadt" : "Berlin"} · ${site.role} · ${title}`;
    by_id("note").textContent = evidence.note;
  } else {
    by_id("state").textContent = course ? "Standort unbekannt" : "Auswahl offen";
    by_id("destination").textContent = course ? (demo_mode ? "Zuordnung offen" : "Bitte nachfragen") : "Bildungsgang wählen";
    by_id("detail").textContent = `${school.name}${has_code ? " · " + title : ""}`;
    let reason = "Der Schulname allein reicht für die Zuordnung nicht aus.";
    if (course) {
      if (!has_code) reason = "Für diesen Bildungsgang liegt keine Zuordnung vor.";
      else if (!listings) reason = "Der Bildungsgang fehlt in beiden Einträgen. Das Angebot bleibt unklar.";
      else if (listings === 1) reason = "Ein einzelner Eintrag reicht als Beleg für deinen Standort nicht aus.";
      else reason = "Beide Einträge führen diesen Bildungsgang. Eine eindeutige Zuordnung fehlt.";
    }
    by_id("note").textContent = reason;
  }

  by_id("as_of").textContent = demo_mode ? "Beispieldaten" : `OSZ-Verzeichnis · ${date_de(data.checked)}`;
  const sites = by_id("sites");
  sites.replaceChildren();
  for (const site of school.sites) {
    const card = by_id("site").content.firstElementChild.cloneNode(true);
    card.querySelector(".role").textContent = site.role;
    card.querySelector(".id").textContent = site.id;
    card.querySelector("h3").textContent = site.street;
    card.querySelector("p").textContent = `${site.zip} ${demo_mode ? "Musterstadt" : "Berlin"}`;
    const listing = card.querySelector(".listing");
    const listed = site.codes.includes(code);
    const label = code === "DQ" ? title : code;
    listing.textContent = has_code ? `${label} ${listed ? "gelistet" : "nicht gelistet"}` : "Zuordnung offen";
    if (site === result?.site) {
      card.classList.add("selected");
      listing.textContent += demo_mode ? " · Im Beispiel belegt" : " · Durch Schule belegt";
    } else if (has_code) {
      listing.textContent += " · Ungeklärt";
    }
    sites.append(card);
  }
  by_id("hint").textContent = demo_mode ? "Alle Angaben sind erfunden." :
    "Ein fehlender Eintrag schließt einen Standort nicht aus. Kläre vor der Anfahrt den Termin und den Eingang mit der Schule.";
}

schools.value = data.schools[0].id;
select_school(true);
schools.addEventListener("change", () => select_school(false));
courses.addEventListener("change", render);
by_id("print").addEventListener("click", () => window.print());
by_id("print").disabled = false;
by_id("fallback").hidden = true;
by_id("tool").hidden = false;
