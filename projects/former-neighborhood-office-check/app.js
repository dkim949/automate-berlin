"use strict";

if (typeof lookup === "function") {
  const by_id = id => document.getElementById(id);
  const query = by_id("query");
  const choices = by_id("choices");
  const toggle = by_id("toggle");
  const result = by_id("result");
  const history_url = "https://www.quartiersmanagement-berlin.de/quartiere/beendete-quartiersmanagement-verfahren.html";
  const operator_url = "https://qm-beusselstrasse.de/Quartiersmanagement/Aufgaben";
  const district_url = "https://www.berlin.de/ba-mitte/politik-und-verwaltung/service-und-organisationseinheiten/sozialraumorientierte-planungskoordination/buergerbeteiligung/karte-der-foerdergebiete-1746190.php";
  const community_url = "https://forum-tgs.de/historie/entstehungsgeschichte/";
  const print_date = date => date.split("-").reverse().join(".");
  let selection = lookup("Magdeburger Platz");
  let rendered_day;

  function set_time(id, date) {
    by_id(id).dateTime = date;
    by_id(id).textContent = print_date(date);
  }

  function add_source(label, url) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    item.append(link);
    by_id("references").append(item);
  }

  function show_sources(area, kind) {
    by_id("references").replaceChildren();
    by_id("evidence").open = false;
    by_id("evidence").hidden = !area && kind !== "split";
    if (area) {
      const former = area.layer === "former";
      const layer = former ? "c_ehemalige_gebiete" : "a_quartiersmanagementgebiete";
      const category = former ? "ehemalige Gebiete" : "QM-Gebiete";
      const wfs = "https://gdi.berlin.de/services/wfs/sozialer_zusammenhalt?service=WFS&version=2.0.0&request=GetFeature";
      add_source("Geoportal Berlin · " + category + " · " + area.id + " (JSON)",
        wfs + "&typeNames=sozialer_zusammenhalt:" + layer + "&resourceId=" + layer + "." + area.id
          + "&propertyName=gisid,bezirk,gebietsname,lfz_start,lfz_ende&outputFormat=application/json");
      if (!former) add_source("Bezirk Mitte · Fördergebiete und Laufzeiten", district_url);
      if (former && area.id !== "vQM0101") add_source("Senat · Beendete QM-Verfahren", history_url);
      if (area.id === "QM0102") add_source("Stadtteil-Forum · Übergang in Tiergarten Süd", community_url);
    }
    if (kind === "split") {
      add_source("Senat · Verkleinerung des Gebiets Beusselstraße", "https://www.quartiersmanagement-berlin.de/quartiere/beusselstrasse.html");
    } else if (area?.name.includes("Beusselstraße")) {
      add_source("Träger S.T.E.R.N. · Gebietsänderung ab 2021", operator_url);
    }
  }

  function guidance(kind, area, decision) {
    if (kind === "split") return {
      title: "Moabit West", badge: "Grenze geändert",
      verdict: "Das frühere Gebiet wurde 2021 verkleinert. Beusselkiez und Huttenkiez blieben im QM, Emdener Kiez und Zwinglikiez schieden aus.",
      next: "Welcher Teil steht auf dem Flyer?",
      instructions: "Vergleiche das Gebiet mit der Beschreibung des Trägers. Der alte Name allein reicht für eine Zuordnung nicht aus.",
      label: "Gebietsänderung nachlesen", href: operator_url,
      extra: ["QM-Verzeichnis", directory],
    };
    if (!area) {
      const unknown = kind === "unknown";
      return {
        title: unknown ? "Kein passender Eintrag" : "Gebiet auswählen",
        badge: "Zuordnung offen",
        verdict: unknown
          ? "Wir prüfen nur zehn Einträge in Mitte. Ein fehlender Treffer sagt nichts über das Ende eines QM aus."
          : "Wähle den vollständigen Gebietsnamen aus der Liste. Teilnamen können zu mehreren Gebieten gehören.",
        next: "Name nicht dabei?",
        instructions: "Suche im Berliner Verzeichnis nach Bezirk und Quartier oder frage bei der Bezirkskoordination nach.",
        label: "QM-Verzeichnis öffnen", href: directory,
      };
    }
    if (decision.status === "listed") {
      const changed = area.id === "QM0101";
      return {
        title: area.name, badge: "QM gelistet",
        verdict: changed
          ? "Seit 2021 umfasst das QM nur Beusselkiez und Huttenkiez. Für einen Teil von Moabit West endete das QM 2020."
          : "Das QM war am Prüftag im Berliner Verzeichnis gelistet. Das geplante Ende kann sich ändern.",
        next: changed ? "Für Beusselkiez und Huttenkiez" : "Kontakt zum QM-Team",
        instructions: changed
          ? "Im Verzeichnis unter „Moabit West / Beusselstraße“. Steht auf deinem Flyer nur Moabit West, prüfe zuerst die Gebietsänderung."
          : "Nutze die Kontaktdaten im offiziellen Verzeichnis und kläre vor einem Besuch die Sprechzeiten.",
        label: "QM-Kontakt öffnen", href: decision.href,
        extra: changed ? ["Gebietsänderung prüfen", operator_url] : null,
      };
    }
    if (decision.status === "former") {
      const partial = area.id === "vQM0101";
      const specific = decision.href === tiergarten;
      return {
        title: area.name, badge: partial ? "Teilgebiet ausgeschieden" : "QM beendet",
        verdict: partial
          ? "Emdener Kiez und Zwinglikiez schieden Ende 2020 aus. In Beusselkiez und Huttenkiez lief das QM weiter."
          : "Das QM-Verfahren ist beendet. Verlass dich für heutige Anfragen nicht auf den alten Flyer.",
        next: specific ? "Heute in Tiergarten Süd" : "Aktuelle Anlaufstelle finden",
        instructions: specific
          ? "Die Stadtteilkoordination hilft bei Fragen zum Kiez. Sie ist eine eigene Anlaufstelle und kein QM-Team."
          : "Prüfe die aktuellen Gebiete im Verzeichnis. Für allgemeine Kiezfragen hilft auch die Stadtteilkoordination in Mitte.",
        label: specific ? "Zur Stadtteilkoordination" : "QM-Verzeichnis öffnen", href: decision.href,
        extra: specific ? ["QM-Verzeichnis", directory] : ["Stadtteilkoordination Mitte", coordination],
      };
    }
    return {
      title: area.name, badge: "Stand prüfen",
      verdict: !decision.fresh
        ? "Die Kontaktprüfung ist für heute nicht gültig. Die Laufzeit zeigt nur den gespeicherten Stand."
        : "Ein aktuelles QM-Team ist nicht sicher belegt. Ein früher geplantes Ende belegt weder das Aus noch eine Verlängerung.",
      next: "Zuständigkeit neu prüfen",
      instructions: "Prüfe im aktuellen Berliner Verzeichnis, ob es für dein Gebiet einen Eintrag gibt.",
      label: "QM-Verzeichnis öffnen", href: directory,
    };
  }

  function show_result() {
    const { kind, area } = selection;
    rendered_day = berlin_day();
    const decision = decide(area, rendered_day);
    const info = guidance(kind, area, decision);
    result.dataset.state = decision.status;
    by_id("state-icon").setAttribute("href", { former: "#past", listed: "#tick", check: "#check" }[decision.status]);
    by_id("badge").querySelector("span").textContent = info.badge;
    for (const id of ["title", "verdict", "next", "instructions"]) by_id(id).textContent = info[id];
    by_id("period").hidden = !area || !valid_day(area.start) || !valid_day(area.end) || area.start > area.end;
    if (!by_id("period").hidden) {
      set_time("start", area.start);
      set_time("end", area.end);
      by_id("end-label").textContent = decision.status === "former" ? "QM-Ende" : "Geplantes Ende";
    }
    by_id("primary").href = info.href;
    by_id("primary").querySelector("span").textContent = info.label;
    const secondary = by_id("secondary");
    secondary.hidden = !info.extra;
    secondary.removeAttribute("href");
    secondary.textContent = "";
    if (info.extra) [secondary.textContent, secondary.href] = info.extra;
    show_sources(area, kind);
  }

  function expand_choices(expanded) {
    choices.classList.toggle("expanded", expanded);
    toggle.setAttribute("aria-expanded", expanded);
    toggle.textContent = expanded ? "Liste ausblenden" : "Gebiet wechseln";
  }

  function render() {
    const { kind, area, matches } = selection;
    by_id("clear").hidden = query.value.length === 0;
    toggle.hidden = !area || Boolean(query.value);
    expand_choices(!area || Boolean(query.value));
    choices.replaceChildren();
    for (const entry of matches) {
      const button = document.createElement("button");
      button.textContent = entry.name;
      if (entry === area) button.setAttribute("aria-current", "true");
      button.addEventListener("click", () => {
        query.value = "";
        selection = { kind: "selected", area: entry, matches: areas };
        render();
        result.focus({ preventScroll: true });
        result.scrollIntoView({ block: "nearest" });
      });
      choices.append(button);
    }
    if (selection.suggest_west) {
      const west = document.createElement("button");
      west.textContent = "Moabit West (früher)";
      west.addEventListener("click", () => {
        query.value = "Moabit West";
        selection = lookup(query.value);
        render();
        result.focus();
      });
      choices.append(west);
    }
    if (kind === "unknown") choices.textContent = "Kein Treffer in Mitte";
    show_result();
  }

  query.addEventListener("input", () => {
    selection = lookup(query.value);
    render();
  });
  by_id("clear").addEventListener("click", () => {
    query.value = "";
    selection = lookup("");
    render();
    query.focus();
  });
  toggle.addEventListener("click", () => expand_choices(toggle.getAttribute("aria-expanded") !== "true"));
  const dialog = document.querySelector("dialog");
  by_id("about").addEventListener("click", () => dialog.showModal());
  by_id("dismiss").addEventListener("click", () => dialog.close());
  for (const link of dialog.querySelectorAll("a")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  set_time("stamp", checked_on);
  by_id("review").textContent = "Geprüft am " + print_date(checked_on) + ". Ab " + print_date(review_on)
    + " werden einzelne Kontaktlinks bis zur nächsten Prüfung ausgeblendet.";
  query.value = "";
  selection.matches = areas;
  render();

  // Recheck the date on return and while a tab stays open over midnight.
  function refresh_date() {
    if (rendered_day !== berlin_day()) show_result();
  }
  window.addEventListener("pageshow", refresh_date);
  document.addEventListener("visibilitychange", refresh_date);
  window.setInterval(refresh_date, 60000);
} else {
  const notice = document.createElement("p");
  notice.setAttribute("role", "alert");
  notice.textContent = "Die Daten konnten nicht geladen werden. Öffne die vollständigen Projektdateien erneut.";
  document.body.prepend(notice);
}
