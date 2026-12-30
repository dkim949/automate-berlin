"""Exercise the local reader using small invented metadata, with no network downloads."""

import http.client
import json
import threading
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

from tools import briefing

PATH = "/polizei/polizeimeldungen/pressemitteilung.123.php"
ARTICLE = "/ba-mitte/presse/pressemitteilung.999.php"
INDEX = f"""
<ul><li><div class="cell nowrap date">29.12.2026 10:30 Uhr</div>
<a href="{PATH}">Test &amp; Übung</a><span class="category">Ereignisort: Mitte</span>
<p>Additional body text</p></li></ul>
"""
RSS = f"""
<rss><channel><title>Presseportal Berlin</title>
<item><title>Wintertest</title><link>https://www.berlin.de{ARTICLE}</link>
<pubDate>Tue, 29 Dec 2026 10:30:00 +0100</pubDate>
<category domain="source">Bezirksamt Mitte</category></item>
<item><link>{PATH}</link><category domain="source">Polizei Berlin</category></item>
</channel></rss>
"""


class MetadataTests(unittest.TestCase):
    def test_public_links_only(self):
        self.assertEqual(briefing.article(PATH), briefing.BASE + PATH)
        for link in ["https://example.org" + PATH, PATH + "?q=2", PATH + "#x",
                     "//www.berlin.de" + PATH, "/../" + PATH, "/press", ""]:
            self.assertEqual(briefing.article(link), "")

    def test_release_times_match_across_formats(self):
        police = briefing.police((INDEX + INDEX).encode()).items
        city = briefing.city(RSS.encode()).items
        self.assertEqual(len(police), 1)
        self.assertEqual(len(city), 1)
        stamp = int(datetime(2026, 12, 29, 9, 30, tzinfo=timezone.utc).timestamp() * 1000)
        self.assertEqual(police[0], dict(title="Test & Übung", source="Polizei Berlin",
                                         area="Mitte", link=briefing.BASE + PATH, time=stamp))
        self.assertEqual(city[0], dict(title="Wintertest", source="Bezirksamt Mitte",
                                       area="Mitte", link=briefing.BASE + ARTICLE, time=stamp))

    def test_no_location_guess(self):
        raw = INDEX.replace("Ereignisort: Mitte", "Example: Mitte")
        self.assertEqual(briefing.police(raw.encode()).items[0]["area"], "")
        raw = RSS.replace("Bezirksamt Mitte", "Testverwaltung")
        self.assertEqual(briefing.city(raw.encode()).items[0]["area"], "")

    def test_partial_indexes_keep_valid_records_and_count_omissions(self):
        changed = INDEX.replace(PATH, PATH + "?query=true")
        missing = INDEX.replace("Test &amp; Übung", "")
        result = briefing.police((INDEX + changed + missing + INDEX.replace("2026", "oops")).encode())
        self.assertEqual(len(result.items), 1)
        self.assertEqual(result.skipped, 3)
        bad_item = "<item><pubDate>bad</pubDate></item>"
        mixed = briefing.city(RSS.replace("</channel>", bad_item + "</channel>").encode())
        self.assertEqual(len(mixed.items), 1)
        self.assertEqual(mixed.skipped, 1)
        with self.assertRaises(ValueError):
            briefing.city(b"<rss><channel><title>Presseportal</title></channel></rss>")

    def test_refuse_changed_or_unknown_sources(self):
        for reader, source in [(briefing.police, "<html/>"), (briefing.city, "<rss/>"),
                               (briefing.city, "<!DOCTYPE rss>" + RSS),
                               (briefing.city, RSS.replace("Wintertest", ""))]:
            with self.assertRaises(ValueError):
                reader(source.encode())

    def test_cache_expires_during_sleep_and_retries_after_failure(self):
        results = [briefing.Index([{"title": "test"}], 2), OSError(), briefing.Index([])]
        with patch.object(briefing, "download", side_effect=results) as fetch:
            with patch.object(briefing.time, "monotonic", return_value=1) as mono:
                with patch.object(briefing.time, "time", return_value=1000) as wall:
                    feed = briefing.Feed("city")
                    first = feed.read()
                    self.assertEqual(json.loads(first)["checked"], 1000000)
                    self.assertEqual(json.loads(first)["skipped"], 2)
                    self.assertEqual(feed.read(), first)
                    self.assertEqual(fetch.call_count, 1)
                    wall.return_value = 1401
                    self.assertIsNone(feed.read())
                    self.assertIsNone(feed.read())
                    self.assertEqual(fetch.call_count, 2)
                    mono.return_value = 62
                    self.assertEqual(json.loads(feed.read())["items"], [])
                    self.assertEqual(fetch.call_count, 3)


class LocalTests(unittest.TestCase):
    def test_only_the_map_and_fixed_public_indexes_are_served_on_loopback(self):
        with briefing.ThreadingHTTPServer(("127.0.0.1", 0), briefing.LocalMap) as server:
            reader = threading.Thread(target=server.serve_forever, daemon=True)
            reader.start()
            port = server.server_port

            def request(path, headers=None):
                connection = http.client.HTTPConnection("127.0.0.1", port, timeout=2)
                try:
                    connection.request("GET", path, headers=headers or {})
                    response = connection.getresponse()
                    return response.status, response.read(), dict(response.getheaders())
                finally:
                    connection.close()

            try:
                with patch.object(briefing, "HTML") as html:
                    html.read_bytes.return_value = b"map"
                    for path in ["/", "/?live=1", "/?preview=snow", "/?preview=wind"]:
                        code, body, headers = request(path)
                        self.assertEqual((code, body), (200, b"map"))
                        self.assertEqual(headers["Cache-Control"], "no-store")
                        self.assertEqual(headers["X-Frame-Options"], "DENY")
                for path in ["/other", "/?preview=auto", "/?preview=rain&live=1", "/api/city?target=test", "/api/", "/tools/briefing.py"]:
                    self.assertEqual(request(path)[0], 404)
                for headers in [{"Host": "example.org"}, {"Origin": "https://example.org"},
                                {"Sec-Fetch-Site": "cross-site"}]:
                    self.assertEqual(request("/api/city", headers)[0], 403)
                for path, feed in briefing.feeds.items():
                    with patch.object(feed, "read", return_value=b"{}"):
                        self.assertEqual(request(path)[:2], (200, b"{}"))
                    with patch.object(feed, "read", return_value=None):
                        self.assertEqual(request(path)[0], 503)
            finally:
                server.shutdown()
                reader.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
