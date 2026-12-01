"""Render a local, standalone German view of Berlin roadworks observations."""

from __future__ import annotations

import argparse
import json
from datetime import datetime
from html import escape
from pathlib import Path
from zoneinfo import ZoneInfo


SOURCE = "https://api.viz.berlin.de/tic3/baustellen_sperrungen_tic.json"
BERLIN = ZoneInfo("Europe/Berlin")
LABELS = {
    "first": "Ohne direkten Vergleich erfasst",
    "extension": "Endtermin verschoben · später",
    "shortening": "Endtermin vorgezogen",
    "unknown": "Endtermin jetzt unbekannt",
    "newly_known": "Endtermin jetzt angegeben",
    "disappeared": "Im Abruf nicht enthalten",
    "unchanged": "Endtermin unverändert",
}


def _instant(value: str) -> datetime:
    instant = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if instant.tzinfo is None:
        raise ValueError(f"Zeitzone fehlt bei {value!r}")
    return instant


def _time(value: str | None, missing: str) -> str:
    if value is None:
        return missing
    local = _instant(value).astimezone(BERLIN)
    return f'<time datetime="{local.isoformat()}">{local:%d.%m.%Y, %H:%M %Z}</time>'


def _observation(record: dict) -> str:
    status = record["status"]
    prior = "Kein Vergleichswert" if record["previous_at"] is None else "Unbekannt"
    current = "Kein Eintrag" if status == "disappeared" else "Unbekannt"
    note = ('<p class="note">Der Eintrag fehlt in diesem Abruf. Ob die Baustelle '
            'beendet oder die Straße wieder frei ist, bleibt offen.</p>'
            if status == "disappeared" else "")
    return f"""<strong class="status {status}">{LABELS[status]}</strong>
<dl><div><dt>Vorheriger Endtermin</dt><dd>{_time(record["previous_end"], prior)}</dd>
<dt>Vorheriger Abruf</dt><dd>{_time(record["previous_at"], "Kein Vergleichswert")}</dd></div>
<div><dt>Endtermin laut diesem Abruf</dt><dd>{_time(record["current_end"], current)}</dd>
<dt>Dieser Abruf</dt><dd>{_time(record["current_at"], "")}</dd></div></dl>{note}"""


def _card(records: list[dict]) -> str:
    latest = records[0]
    segment = escape(latest["segment"])
    identifier = escape(str(latest["id"]))
    history = ""
    if len(records) > 1:
        items = "".join(
            f'<li><b>{escape(row["segment"])}</b><br>{_observation(row)}</li>'
            for row in records[1:]
        )
        history = (f"<details><summary>Frühere Beobachtungen ({len(records)-1})</summary>"
                   f"<ol>{items}</ol></details>")
    names = " ".join(dict.fromkeys(row["segment"] for row in records))
    search = escape(f'{names} {latest["id"]}')
    return f"""<article data-search="{search}" data-status="{latest["status"]}">
<header><h2>{segment}</h2><small>ID {identifier}</small></header>
{_observation(latest)}{history}</article>"""


STYLE = """
*{box-sizing:border-box}body{margin:0;background:#f6f5f0;color:#182a32;
font:1rem/1.5 system-ui,sans-serif}main{max-width:60rem;margin:auto;padding:2rem 1rem}
h1,h2,p{margin:0 0 .45rem}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.04;
letter-spacing:-.045em}h2{font-size:1.35rem;line-height:1.25}a{color:#075377}
aside{background:#ffdf89;padding:.65rem 1rem;border-left:4px solid #865500;margin-bottom:1.4rem}
form{display:flex;flex-wrap:wrap;gap:1rem;margin:1.5rem 0 .5rem}
[hidden]{display:none!important}label{flex:1 1 16rem;font-weight:650}input,select{width:100%;
font:inherit;margin-top:.25rem;padding:.65rem;border:1px solid #6c797c;border-radius:.3rem;
background:white;color:inherit}article{background:white;border:1px solid #ccd3d0;
border-radius:.5rem;padding:clamp(.85rem,3vw,1.5rem);margin:.8rem 0;overflow-wrap:anywhere}
article header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;
gap:.15rem 1rem}small,dt,footer{color:#44565c}.status{background:#e8efeb;display:inline-block;
padding:.15rem .55rem;border-radius:.25rem;margin:.5rem 0}.extension{background:#ffe5cb}
.disappeared,.unknown{background:#f3e7ed}dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
gap:1rem;margin:.5rem 0 0}dl div{border-top:1px solid #c9d1cd}dt{font-size:.875rem;
margin-top:.55rem}dd{margin:0}dd:first-of-type{font-weight:650}summary{cursor:pointer;
font-weight:650;padding:.6rem 0}details,.note{margin-top:.8rem}ol{padding-left:1.5rem}
li+li{margin-top:1.2rem}footer{margin-top:2rem;border-top:1px solid #aeb9b5;padding-top:1rem}
:focus-visible{outline:3px solid #075377;outline-offset:3px}@media(max-width:32rem){
dl{grid-template-columns:1fr;gap:.45rem}}
"""

FILTER = """
const form = document.querySelector("form");
const search = document.querySelector("#search");
const statusFilter = document.querySelector("#status");
const cards = [...document.querySelectorAll("article")];
function filter() {
  const term = search.value.toLocaleLowerCase("de").trim();
  let count = 0;
  for (const card of cards) {
    card.hidden = !card.dataset.search.toLocaleLowerCase("de").includes(term)
      || (statusFilter.value !== "" && statusFilter.value !== card.dataset.status);
    if (!card.hidden) count++;
  }
  document.querySelector("#count").textContent = count + " von " + cards.length + " Einträgen";
}
form.addEventListener("input", filter);
form.addEventListener("submit", event => event.preventDefault());
form.hidden = false;
"""


def render(history: dict) -> str:
    """Return a self-contained HTML page for the tracker history envelope."""
    if history["source"] != SOURCE or type(history["synthetic"]) is not bool:
        raise ValueError("Quelle oder Kennzeichnung der Beispieldaten ungültig")
    records = sorted(history["records"], key=lambda row: _instant(row["current_at"]), reverse=True)
    by_id: dict[str, list[dict]] = {}
    for record in records:
        by_id.setdefault(str(record["id"]), []).append(record)
    demo = ('<aside><strong>Synthetische Beispieldaten</strong> · Alle gezeigten '
            'Einträge und Termine sind erfunden.</aside>' if history["synthetic"] else "")
    options = "".join(f'<option value="{key}">{label}</option>' for key, label in LABELS.items())
    cards = "".join(_card(group) for group in by_id.values())
    return f"""<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Baustellentermine in Berlin</title><style>{STYLE}</style></head>
<body><main>{demo}<h1>Baustellentermine in Berlin</h1>
<p>Wie hat sich der gemeldete Endtermin auf Ihrem Straßenabschnitt verändert?</p>
<p>Je Eintrag steht der jüngste Abruf zuerst. Alle Zeiten gelten für Berlin.</p>
<p><a href="https://viz.berlin.de/verkehr-in-berlin/baustellen-sperrungen-und-sonstige-storungen/">Aktuelle Verkehrslage für Ihre Route bei der VIZ prüfen</a></p>
<form role="search" hidden><label for="search">Straße, Abschnitt oder ID
<input type="search" id="search"></label><label for="status">Status beim jüngsten Abruf
<select id="status"><option value="">Alle Status</option>{options}</select></label></form>
<p id="count" role="status">{len(by_id)} Einträge</p>{cards}
<footer><p>Quelle: <a href="{SOURCE}">Digitale Plattform Stadtverkehr Berlin / Baustellen, Sperrungen und sonstige Störungen von besonderem verkehrlichem Interesse</a>.</p>
<p><a href="https://www.govdata.de/dl-de/by-2-0">Datenlizenz Deutschland – Namensnennung – Version 2.0</a>.
Automate Berlin hat die Beobachtungen verglichen und für diese Ansicht aufbereitet.</p></footer>
</main><script>{FILTER}</script></body></html>"""


def main() -> None:
    """Render INPUT_HISTORY_JSON to OUTPUT_HTML."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input_history_json", type=Path)
    parser.add_argument("output_html", type=Path)
    args = parser.parse_args()
    try:
        if args.input_history_json.resolve() == args.output_html.resolve():
            raise ValueError("Eingabe und Ausgabe müssen verschiedene Dateien sein")
        page = render(json.loads(args.input_history_json.read_text(encoding="utf-8")))
        args.output_html.write_text(page, encoding="utf-8")
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as error:
        parser.exit(1, f"Fehler beim Rendern: {error}\n")


if __name__ == "__main__":
    main()
