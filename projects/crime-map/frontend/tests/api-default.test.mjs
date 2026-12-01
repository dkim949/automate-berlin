import assert from "node:assert/strict";
import test from "node:test";

test("an unconfigured client never points at the retired hosted API", async (t) => {
  const previous = process.env.NEXT_PUBLIC_API_URL;
  delete process.env.NEXT_PUBLIC_API_URL;
  t.after(() => {
    if (previous !== undefined) process.env.NEXT_PUBLIC_API_URL = previous;
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(String(url));
    return Response.json({ data: [], count: 0 });
  });
  const { fetchIncidents } = await import("../lib/api.ts");
  await fetchIncidents({ district: "Mitte" });
  assert.deepEqual(calls, ["http://127.0.0.1:8000/incidents?district=Mitte"]);
});
