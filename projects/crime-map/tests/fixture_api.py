"""Read-only local fixture for the map. Does not import the pipeline or storage."""
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Berlin Crime Map — synthetic fixture")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:3000", "http://localhost:3000"],
    allow_methods=["GET"],
)

RECORD = {
    "id": "synthetic-mitte", "source": "fixture", "category": "other",
    "title_de": "Fiktiver Beispieldatensatz (Mitte)",
    "title_en": "Synthetic example record (Mitte)",
    "district": "Mitte", "address_raw": None, "lat": None, "lng": None,
    "occurred_at": "2026-01-01T12:00:00Z", "scraped_at": "", "is_verified": False,
}


@app.get("/incidents")
def incidents(district: str | None = None, limit: int = Query(500, ge=0)):
    data = [RECORD] if limit and district in (None, RECORD["district"]) else []
    return {"data": data, "count": len(data)}


@app.get("/incidents/{record_id}")
def detail(record_id: str):
    if record_id != RECORD["id"]:
        raise HTTPException(404)
    return {**RECORD, "body_de": "Kein realer Vorfall.", "source_url": None}


@app.get("/bike-thefts")
@app.get("/reports/pending")
def empty():
    return {"data": []}
