"""Read the Berlin public release indexes on demand and serve one local map."""

import argparse
import json
import re
import threading
import time
import webbrowser
from dataclasses import dataclass
from datetime import datetime
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from http.client import HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener
from xml.etree import ElementTree
from zoneinfo import ZoneInfo

if __package__:
    from .translation import Catalog
else:
    from translation import Catalog

catalog = Catalog()

BERLIN = ZoneInfo("Europe/Berlin")
BASE = "https://www.berlin.de"
SOURCES = {
    "city": BASE + "/presse/pressemitteilungen/index/feed?searchtext=",
    "police": BASE + "/polizei/polizeimeldungen/",
    "road": "https://api.viz.berlin.de/daten/baustellen_sperrungen_viz.json",
    "dwd": "https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json",
    "stations": "https://luftdaten.berlin.de/api/stations",
    "air": "https://luftdaten.berlin.de/api/lqis/data",
    "pollen": "https://opendata.dwd.de/climate_environment/health/alerts/s31fg.json",
}
# Outdoor conditions are read only while the live weather panel is open.
OUTDOORS = {"air": 15 * 60, "pollen": 60 * 60, "stations": 24 * 60 * 60}
MAX_BYTES = 2_000_000
ARTICLE = re.compile(r"/(?:[\w.-]+/)+pressemitteilung\.\d+\.php")
ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "dist/map/explore.html"
PREVIEWS = {"/?preview=" + kind for kind in ("clear", "cloudy", "rain", "snow", "wind", "fog", "storm", "night")}


def clean(value: str) -> str:
    """Strip controls and collapse spacing before the plain-text display."""
    return " ".join(re.sub(r"[\x00-\x1f\u202a-\u202e\u2066-\u2069]", " ", value).split())


def article(url: str) -> str:
    """Never forward arbitrary links or source markup to the browser."""
    parts = urlsplit(url)
    if parts.netloc and (parts.netloc != "www.berlin.de" or parts.scheme != "https"):
        return ""
    if not ARTICLE.fullmatch(parts.path) or ".." in parts.path or parts.query or parts.fragment:
        return ""
    return BASE + parts.path


@dataclass(frozen=True)
class Index:
    items: list[dict]
    skipped: int = 0


def city(raw: bytes) -> Index:
    """Read titles, publishing authority, time and link, omitting duplicate police releases."""
    if b"<!DOCTYPE" in raw.upper():
        raise ValueError("Unexpected RSS format")
    channel = ElementTree.fromstring(raw).find("channel")
    if channel is None or "Presseportal" not in channel.findtext("title", ""):
        raise ValueError("Wrong press feed")
    records = {}
    skipped = 0
    entries = channel.findall("item")
    if not entries:
        raise ValueError("Missing press index")
    for item in entries:
        link = article(item.findtext("link", ""))
        source = clean(item.findtext("category[@domain='source']", ""))
        if source == "Polizei Berlin" or link.startswith(BASE + "/polizei/"):
            continue
        title = clean(item.findtext("title", ""))
        try:
            date = parsedate_to_datetime(item.findtext("pubDate", ""))
        except (ValueError, TypeError, OverflowError):
            skipped += 1
            continue
        if not (source and link and title and date.tzinfo):
            skipped += 1
            continue
        area = source.removeprefix("Bezirksamt ") if source.startswith("Bezirksamt ") else ""
        records[link] = dict(title=title, link=link, source=source, area=area,
                             time=int(date.timestamp() * 1000))
    if skipped and not records:
        raise ValueError("Incomplete press metadata")
    return Index(list(records.values()), skipped)


class PoliceIndex(HTMLParser):
    """The index pairs an official Ereignisort with each release. Skip article bodies."""

    def __init__(self) -> None:
        super().__init__()
        self.row = {}
        self.field = ""
        self.records = {}
        self.skipped = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        props = dict(attrs)
        classes = (props.get("class") or "").split()
        if tag == "li":
            self.row = {}
            self.field = ""
        if tag == "div" and "date" in classes and "cell" in classes:
            self.field = "date"
        if tag == "a" and "date" in self.row:
            href = article(props.get("href") or "")
            if href.startswith(BASE + "/polizei/polizeimeldungen/"):
                self.row["link"] = href
                self.field = "title"
        if tag == "span" and "category" in classes and "link" in self.row:
            self.field = "location"

    def handle_data(self, data: str) -> None:
        if self.field:
            self.row[self.field] = self.row.get(self.field, "") + data

    def handle_endtag(self, tag: str) -> None:
        if tag in {"div", "a", "span"}:
            self.field = ""
        if tag != "li" or "date" not in self.row:
            return
        row, self.row = self.row, {}
        title = clean(row.get("title", ""))
        link = row.get("link")
        try:
            date = datetime.strptime(clean(row["date"]), "%d.%m.%Y %H:%M Uhr")
        except ValueError:
            self.skipped += 1
            return
        if not (title and link):
            self.skipped += 1
            return
        location = clean(row.get("location", ""))
        area = location.partition(":")[2].strip() if location.startswith("Ereignisort:") else ""
        self.records[link] = dict(title=title, source="Polizei Berlin", link=link, area=area,
                                  time=int(date.replace(tzinfo=BERLIN).timestamp() * 1000))


def police(raw: bytes) -> Index:
    """Refuse an unrecognized listing instead of reporting a false quiet day."""
    parser = PoliceIndex()
    parser.feed(raw.decode("utf-8"))
    parser.close()
    if not parser.records:
        raise ValueError("Missing police index")
    return Index(list(parser.records.values()), parser.skipped)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


@dataclass(frozen=True)
class PublicData:
    body: dict
    modified: str = ""


def outdoor_data(name: str, data: object) -> dict:
    """Keep only the Berlin region, hourly composite index and active station metadata."""
    rows: list[dict] = []
    if name == "pollen" and isinstance(data, dict) and isinstance(data.get("content"), list):
        berlin = [row for row in data["content"] if isinstance(row, dict)
                  and row.get("region_id") == 50 and row.get("partregion_id") == -1]
        if len(berlin) != 1 or not isinstance(berlin[0].get("Pollen"), dict):
            raise ValueError("Missing or ambiguous Berlin pollen forecast")
        return {"issued": data.get("last_update"), "pollen": berlin[0]["Pollen"]}
    if not isinstance(data, list):
        raise ValueError("Invalid station data")
    for item in data:
        if not isinstance(item, dict):
            continue
        if name == "stations" and item.get("active") is True:
            rows.append({k: item.get(k) for k in ("code", "name", "lat", "lng", "stationgroups")})
        if name == "air" and isinstance(item.get("data"), list):
            for obs in item["data"]:
                if (isinstance(obs, dict) and obs.get("station") == item.get("station")
                        and obs.get("component") == "lqi" and obs.get("period") == "1h"):
                    rows.append({k: obs.get(k) for k in ("station", "datetime", "grade")})
    if not rows:
        raise ValueError("No matching stations")
    return {"rows": rows, "checked": int(time.time() * 1000)}


def download(name: str) -> Index | PublicData:
    """Read only the fixed public feeds. Never evaluate the DWD envelope."""
    with build_opener(NoRedirect()).open(SOURCES[name], timeout=9) as response:
        raw = response.read(MAX_BYTES + 1)
        modified = response.headers.get("Last-Modified", "")
    if len(raw) > MAX_BYTES:
        raise ValueError("Large index")
    if name in {"police", "city"}:
        return (police if name == "police" else city)(raw)
    text = raw.decode("utf-8-sig").strip()
    if name == "dwd":
        wrapper = re.fullmatch(r"warnWetter\.loadWarnings\((\{.*\})\);?", text, re.S)
        if wrapper:
            text = wrapper[1]
    result = json.loads(text)
    if name in OUTDOORS:
        return PublicData(outdoor_data(name, result))
    if not isinstance(result, dict):
        raise ValueError("Invalid public data")
    return PublicData(result, modified if name == "road" else "")


def indexed(name: str, index: Index | PublicData) -> tuple[dict, str]:
    """Assign content IDs only to fields that may be shown in Berlin."""
    if name in OUTDOORS and isinstance(index, PublicData):
        return index.body, ""
    entries: dict[str, str] = {}
    if isinstance(index, Index):
        body = {"checked": int(time.time() * 1000), "items": index.items, "skipped": index.skipped}
        for item in index.items:
            item["titleKey"] = catalog.add(entries, item.get("title", ""))
        modified = ""
    else:
        body, modified = index.body, index.modified
        # Traffic restrictions use exact templates in the browser. Do not
        # register the text for unrestricted machine translation.
        if name == "dwd":
            for key in ["warnings", "vorabInformation"]:
                if not isinstance(body.get(key), dict):
                    raise ValueError("Missing warning groups")
                berlin = body[key].get("111000000", [])
                if not isinstance(berlin, list):
                    raise ValueError("Invalid Berlin warning list")
                body[key] = {"111000000": berlin}
                for item in berlin:
                    if not isinstance(item, dict):
                        continue
                    item["titleKey"] = catalog.add(entries, item.get("headline", ""))
                    item["detailKey"] = catalog.add(entries, item.get("description", ""))
                    item["instructionKey"] = catalog.add(entries, item.get("instruction", ""))
            body = {key: body.get(key) for key in ["time", "warnings", "vorabInformation"]}
    catalog.replace(name, entries)
    return body, modified


class Feed:
    """One memory-only copy per source shared by open tabs. No background fetches."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.lock = threading.Lock()
        self.until = 0
        self.wall = 0.0
        self.body = None
        self.modified = ""

    def read(self) -> bytes | None:
        with self.lock:
            ttl = OUTDOORS.get(self.name, 300)
            if time.monotonic() >= self.until or not 0 <= time.time() - self.wall < ttl:
                try:
                    index = download(self.name)
                    body, self.modified = indexed(self.name, index)
                    self.body = json.dumps(body, ensure_ascii=False).encode("utf-8")
                except (OSError, ValueError, TypeError, HTTPException, ElementTree.ParseError):
                    if self.name not in OUTDOORS:
                        catalog.replace(self.name, {})
                    self.modified = ""
                    self.body = None
                self.wall = time.time()
                self.until = time.monotonic() + (ttl if self.body else 60)
            return self.body


feeds = {"/api/" + name: Feed(name) for name in SOURCES}


class LocalMap(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def local(self, post: bool = False) -> bool:
        host = f"127.0.0.1:{self.server.server_port}"
        if (self.headers.get("Host") != host
                or self.headers.get("Origin", "" if post else "http://" + host) != "http://" + host
                or self.headers.get("Sec-Fetch-Site") == "cross-site"):
            self.send_error(403)
            return False
        return True

    def do_POST(self) -> None:
        if not self.local(post=True):
            return
        if self.path != "/api/translate":
            self.send_error(404)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if (not 0 < size <= 1024 or self.headers.get("Content-Type") != "application/json"
                    or self.headers.get("Transfer-Encoding")):
                raise ValueError("Expected bounded JSON")
            self.connection.settimeout(10)
            fields = json.loads(self.rfile.read(size))
            if not isinstance(fields, dict) or set(fields) != {"language", "ids"}:
                raise ValueError("Unexpected translation fields")
            result = catalog.read(fields["language"], fields["ids"])
            payload = {"translations": result, "unavailable": time.monotonic() < catalog.unavailable_until}
            data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        except (ValueError, TypeError, RecursionError):
            self.send_error(400)
            return
        except OSError:
            self.send_error(503)
            return
        self.send_data("application/json", data)

    def do_GET(self) -> None:
        if not self.local():
            return
        modified = ""
        if self.path in {"/", "/?live=1"} or self.path in PREVIEWS:
            mime = "text/html"
            data = HTML.read_bytes()
        elif self.path in feeds:
            mime = "application/json"
            data = feeds[self.path].read()
            modified = feeds[self.path].modified
            if data is None:
                self.send_error(503)
                return
        else:
            self.send_error(404)
            return
        self.send_data(mime, data, modified)

    def send_data(self, mime: str, data: bytes, modified: str = "") -> None:
        self.send_response(200)
        if modified and re.fullmatch(r"[a-zA-Z0-9 ,:]+", modified):
            self.send_header("Last-Modified", modified)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass


def main() -> None:
    """Serve the build on a private loopback port until interrupted."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not HTML.is_file():
        parser.error("Build the map first with npm run build:map")
    with ThreadingHTTPServer(("127.0.0.1", args.port), LocalMap) as server:
        url = f"http://127.0.0.1:{server.server_port}/?live=1"
        print(f"Berlin Now   {url}\nCtrl+C to stop", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
