import assert from "node:assert/strict";
import test from "node:test";

test("map labels preserve names as text, not markup", async () => {
  const { escapeMapText } = await import("../lib/map-display.ts");
  assert.equal(escapeMapText('Mitte & <Nord>'), "Mitte &amp; &lt;Nord&gt;");
});
