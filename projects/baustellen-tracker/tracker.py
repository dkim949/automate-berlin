"""Capture Berlin roadworks and compare reported end dates between observations."""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import fcntl
import json
import math
import os
from pathlib import Path
import sys
import tempfile
from urllib.request import urlopen
from zoneinfo import ZoneInfo


SOURCE = "https://api.viz.berlin.de/tic3/baustellen_sperrungen_tic.json"
BERLIN = ZoneInfo("Europe/Berlin")


def _timestamp(value: str) -> datetime:
    timestamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if timestamp.utcoffset() is None:
        raise ValueError("observation time must include a UTC offset")
    return timestamp


def _check_position(position: list) -> None:
    if (not isinstance(position, list) or len(position) < 2
            or not all(type(n) in (float, int) and math.isfinite(n) for n in position)
            or not -180 <= position[0] <= 180 or not -90 <= position[1] <= 90):
        raise ValueError("invalid GeoJSON position")


def _check_geometry(geometry: dict) -> None:
    if not isinstance(geometry, dict):
        raise ValueError("missing geometry")
    kind = geometry.get("type")
    coords = geometry.get("coordinates")
    if kind == "Point":
        _check_position(coords)
    elif kind == "LineString" and isinstance(coords, list) and len(coords) >= 2:
        for point in coords:
            _check_position(point)
    elif kind == "GeometryCollection" and isinstance(geometry.get("geometries"), list) and geometry["geometries"]:
        for part in geometry["geometries"]:
            _check_geometry(part)
    else:
        raise ValueError(f"unsupported or malformed geometry: {kind}")


def _end_time(value: str | None) -> str | None:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    if not isinstance(value, str):
        raise ValueError("invalid end date")
    local = datetime.strptime(value.strip(), "%d.%m.%Y %H:%M").replace(tzinfo=BERLIN)
    if local.utcoffset() != local.replace(fold=1).utcoffset():
        raise ValueError(f"ambiguous or nonexistent Berlin time: {value}")
    return local.isoformat()


def _records(feed: dict) -> dict:
    if not isinstance(feed, dict) or feed.get("type") != "FeatureCollection" or not isinstance(feed.get("features"), list):
        raise ValueError("expected a GeoJSON FeatureCollection")
    records = {}
    for index, feature in enumerate(feed["features"]):
        try:
            if not isinstance(feature, dict) or feature.get("type") != "Feature":
                raise ValueError("expected Feature")
            props = feature["properties"]
            identifier = props["id"]
            if not isinstance(identifier, str) or not identifier.strip():
                raise ValueError("missing ID")
            if identifier in records:
                raise ValueError(f"duplicate ID {identifier}")
            street = props.get("street", "")
            section = props.get("section", "")
            if not isinstance(street, str) or not isinstance(section, str):
                raise ValueError("invalid street or section")
            segment = " · ".join(dict.fromkeys(s.strip() for s in (street, section) if s.strip()))
            if not segment:
                raise ValueError("missing street and section")
            end = _end_time(props["validity"]["to"])
            geometry = feature["geometry"]
            _check_geometry(geometry)
            records[identifier] = {"segment": segment, "end": end, "geometry": geometry}
        except (KeyError, TypeError, ValueError) as error:
            raise ValueError(f"feature {index}: {error}") from error
    return records


def capture(store: Path, fixture: Path | None, observed_at: str | None) -> None:
    """Validate a feed and atomically append its observation."""
    when = _timestamp(observed_at) if observed_at else datetime.now(timezone.utc)
    if fixture is None and observed_at is not None:
        raise ValueError("--observed-at requires --fixture")
    with (fixture.open("rb") if fixture is not None else urlopen(SOURCE, timeout=30)) as response:
        records = _records(json.load(response))

    snapshot = {"source": SOURCE, "synthetic": fixture is not None,
                "observed_at": when.astimezone(BERLIN).isoformat(), "records": records}
    directory = store / "snapshots"
    directory.mkdir(parents=True, exist_ok=True)
    name = when.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ.json")
    target = directory / name
    # Serialize the mode and timestamp checks with the atomic rename.
    with (directory / ".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if target.exists():
            if json.loads(target.read_bytes()) == snapshot:
                return
            raise ValueError("conflicting snapshot at the same observation time")
        latest = max(directory.glob("*.json"), default=None)
        if latest:
            if json.loads(latest.read_bytes())["synthetic"] != snapshot["synthetic"]:
                raise ValueError("cannot mix synthetic and live snapshots")
            if target < latest:
                raise ValueError("new observation must follow the latest snapshot")
        with tempfile.NamedTemporaryFile(dir=directory, delete=False, mode="w", encoding="utf-8") as temp:
            try:
                json.dump(snapshot, temp, ensure_ascii=False, allow_nan=False)
                temp.flush()
                os.fsync(temp.fileno())
                os.replace(temp.name, target)
            finally:
                Path(temp.name).unlink(missing_ok=True)


def _status(old: dict | None, new: dict | None) -> str:
    if old is None:
        return "first"
    if new is None:
        return "disappeared"
    before, after = old["end"], new["end"]
    if before == after:
        return "unchanged"
    if after is None:
        return "unknown"
    if before is None:
        return "newly_known"
    return "extension" if _timestamp(after) > _timestamp(before) else "shortening"


def history(store: Path) -> dict:
    """Return one comparison per ID present in either adjacent observation."""
    records = []
    previous = {}
    previous_at = None
    paths = sorted((store / "snapshots").glob("*.json"))
    if not paths:
        raise ValueError("no snapshots in store")
    for path in paths:
        snapshot = json.loads(path.read_bytes())
        current = snapshot["records"]
        for identifier in sorted(previous.keys() | current.keys()):
            old, new = previous.get(identifier), current.get(identifier)
            records.append({
                "id": identifier, "segment": (new or old)["segment"], "status": _status(old, new),
                "previous_at": previous_at if old else None, "current_at": snapshot["observed_at"],
                "previous_end": old["end"] if old else None, "current_end": new["end"] if new else None,
            })
        previous, previous_at = current, snapshot["observed_at"]
    return {"synthetic": snapshot["synthetic"], "source": SOURCE, "records": records}


def main() -> int:
    """Run the capture or history command."""
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    capture_parser = commands.add_parser("capture")
    capture_parser.add_argument("--store", required=True, type=Path)
    capture_parser.add_argument("--fixture", type=Path)
    capture_parser.add_argument("--observed-at")
    commands.add_parser("history").add_argument("--store", required=True, type=Path)
    args = parser.parse_args()
    try:
        if args.command == "capture":
            capture(args.store, args.fixture, args.observed_at)
        else:
            print(json.dumps(history(args.store), ensure_ascii=False))
    except (OSError, ValueError) as error:
        print(f"tracker: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
