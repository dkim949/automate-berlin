"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { check, parse_sessions, snapshot } = require("./check.js");

const today = "2026-12-12";
const first = { date: "2027-01-25", start: "08:30", end: "12:35" };
const last = { ...first, date: "2027-02-25" };
const course = { sessions: [first, last], expected: 2 };
const early = { ...first, start: "06:00", end: "08:30" };

test("Sp4.236.W8 has the 20 published meetings, not 100 teaching units", () => {
    const dates = "01-25 01-26 01-27 01-28 02-01 02-02 02-03 02-04 02-08 02-09 " +
        "02-10 02-11 02-15 02-16 02-17 02-18 02-22 02-23 02-24 02-25";
    assert.equal(snapshot.expected, 20);
    assert.equal(snapshot.checked, today);
    assert.deepEqual(snapshot.sessions, dates.split(" ").map(day => ({ ...first, date: "2027-" + day })));
    assert.equal(check(snapshot, [last], today).status, "conflict");
});

test("VHS and ISO rows parse, empty lines are skipped, damaged rows remain visible", () => {
    const rows = parse_sessions("Mo, 25.01.2027, 08:30 - 12:35\r\n\r\nTBD\n2027-02-25 08:30-12:35\n");
    assert.deepEqual(rows, [first, null, last]);
    assert.equal(check({ sessions: rows, expected: 2 }, [early], today).status, "unknown");
});

test("earliest overlap wins across unsorted shifts and sessions, including one minute", () => {
    const shifts = [last, { ...first, start: "11:00" }, { ...early, end: "08:31" }];
    const result = check({ ...course, sessions: [last, first] }, shifts, today);
    assert.equal(result.status, "conflict");
    const hit = result.hits[0];
    assert.equal(hit.session.date, first.date);
    assert.equal(hit.shift.start, "06:00");
    assert.deepEqual([hit.start, hit.end], ["08:30", "08:31"]);
});

test("touching either endpoint and an unlisted date do not collide", () => {
    const shifts = [early, { ...first, start: "12:35", end: "17:00" }, { ...first, date: "2027-01-29" }];
    assert.equal(check(snapshot, shifts, today).status, "clear");
    assert.equal(check(course, [{ ...first, date: "2027-02-01" }], today).status, "clear");
});

test("an explicit night shift crosses the month boundary and stops at its end", () => {
    const night = { date: "2027-01-31", start: "23:00", end: "09:00", overnight: true };
    const result = check(snapshot, [night], today);
    assert.equal(result.status, "conflict");
    const hit = result.hits[0];
    assert.deepEqual([hit.session.date, hit.start, hit.end], ["2027-02-01", "08:30", "09:00"]);
    assert.equal(check(snapshot, [{ ...night, end: "08:30" }], today).status, "clear");
});

test("missing, duplicate, malformed and uncounted sessions cannot imply clearance", () => {
    for (const candidate of [
        { sessions: [], expected: 0 }, { sessions: [first] }, { ...course, expected: 1 },
        { ...course, sessions: [last] }, { ...course, sessions: [first, { ...first }] },
        { ...course, sessions: [first, null] }, { ...course, sessions: [first, { ...last, end: "" }] },
    ]) {
        assert.equal(check(candidate, [early], today).status, "unknown");
    }
    const partial = check({ ...course, sessions: [last] }, [last], today);
    assert.equal(partial.status, "unknown");
    assert.equal(partial.hits[0].session.date, last.date);
});

test("invalid dates, clocks, durations and empty shifts leave the result unknown", () => {
    assert.equal(check(course, [], today).status, "unknown");
    for (const invalid of [
        { date: "2027-02-29" }, { start: "08:60" }, { end: "25:00" },
        { end: first.start }, { end: "07:00" }, { overnight: true },
    ]) {
        const result = check(course, [last, { ...first, ...invalid }], today);
        assert.equal(result.status, "unknown");
        assert.ok(result.hits.some(hit => hit.session.date === last.date));
    }
});

test("a snapshot is usable through day 30, future or stale checks retain only tentative hits", () => {
    assert.equal(check(snapshot, [early], "2027-01-11").status, "clear");
    for (const date of ["2026-12-11", "2027-01-12"]) {
        assert.equal(check(snapshot, [early], date).status, "unknown");
        const result = check(snapshot, [first], date);
        assert.equal(result.status, "unknown");
        assert.equal(result.hits[0].session.date, first.date);
    }
});

test("contradictory weekdays and elapsed course lists cannot give clearance", () => {
    const wrong_day = parse_sessions("Di, 25.01.2027, 08:30 - 12:35");
    assert.equal(check({ sessions: wrong_day, expected: 1 }, [early], today).status, "unknown");
    assert.equal(check(course, [early], "2027-02-26").status, "unknown");
});

test("Berlin clock changes leave missing or repeated 02:xx endpoints unknown", () => {
    for (const date of ["2027-03-28", "2027-10-31"]) {
        const shift = { date, start: "02:30", end: "04:00" };
        assert.equal(check(course, [shift], today).status, "unknown");
        assert.equal(check({ sessions: [shift], expected: 1 }, [early], today).status, "unknown");
        assert.equal(check(course, [{ ...shift, start: "03:00" }], today).status, "clear");
    }
});

test("an overnight shift crossing New Year can hit two meetings in order", () => {
    const before = { date: "2026-12-31", start: "21:45", end: "22:15" };
    const after = { date: "2027-01-01", start: "07:00", end: "10:00" };
    const shift = { date: before.date, start: "22:00", end: "08:00", overnight: true };
    const result = check({ sessions: [after, before], expected: 2 }, [shift], today);
    assert.deepEqual(result.hits.map(hit => [hit.start, hit.end]), [["22:00", "22:15"], ["07:00", "08:00"]]);
});
