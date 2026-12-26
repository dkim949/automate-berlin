const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const {
  order, facilities, offices, scripts, needs_review, checked, review_due,
} = require('../plan.js');

const items = [...facilities, ...offices];
const defaults = { first: 'PKUPF', office_id: '01PSP01', swap: false };

test('Mitte example starts with Goldenherz and ends at a separate advice office', () => {
  const calls = order(defaults);
  assert.deepEqual(calls.map(item => item.id), ['01K02', '01K01', '01PSP01']);
  assert.match(calls[0].name, /Goldenherz/);
  assert.match(calls[1].name, /Schwyzer/);
  assert.match(calls[2].name, /Brückenstraße/);
});

test('all 12 choices preserve both distinct facilities and one chosen advice fallback', () => {
  assert.equal(offices.length, 3);
  assert.equal(facilities.length, 2);
  assert.equal(new Set(items.map(item => item.id)).size, 5);
  for (const first of ['PKUPF', 'PSP']) {
    for (const office of offices) {
      for (const swap of [true, false]) {
        const pair = swap ? ['01K01', '01K02'] : ['01K02', '01K01'];
        const result = order({ first, office_id: office.id, swap });
        assert.deepEqual(result.map(item => item.id),
          first === 'PSP' ? [office.id, ...pair] : [...pair, office.id]);
        assert.equal(result[0].type, first);
      }
    }
  }
  assert.equal(order(defaults)[0].id, '01K02');
});

test('unknown, out-of-district and cross-role selections fail without a guessed plan', () => {
  for (const choice of [
    { office_id: '01K02' }, { office_id: '02PSP01' }, { office_id: '' },
    { office_id: null }, { first: 'day-care' }, { first: undefined }, { swap: 'false' },
  ]) assert.throws(() => order({ ...defaults, ...choice }), /Unbekannte Auswahl/);
});

test('snapshot uses only five reviewed contact pages, no raw contacts or capacity fields', () => {
  const links = {
    '01K01': 'https://www.alloheim.de/pflege-berlin-schwyzer-strasse/kontakt',
    '01K02': 'https://goldenherz.de/de/meta/kontakt/',
    '01PSP01': 'https://www.pflegestuetzpunkteberlin.de/standort/brueckenstrasse/',
    '01PSP02': 'https://www.pflegestuetzpunkteberlin.de/standort/kirchstrasse/',
    '01PSP03': 'https://www.pflegestuetzpunkteberlin.de/standort/reinickendorfer-strasse/',
  };
  for (const item of items) {
    assert.deepEqual(Object.keys(item).sort(), ['id', 'location', 'name', 'type', 'url']);
    assert.equal(item.url, links[item.id]);
    assert.match(item.location, / · 1\d{4} Berlin$/);
    assert.equal(item.type, item.id.startsWith('01K') ? 'PKUPF' : 'PSP');
    assert.doesNotMatch(item.name + item.location, /@|\d{6}/);
  }
});

test('only facilities get a capacity question, advice stays a search and process call', () => {
  assert.match(scripts.PKUPF.opening, /Zeitraum einen Platz anbieten\?$/);
  assert.match(scripts.PKUPF.questions.join(' '), /Warteliste/);
  assert.match(scripts.PSP.role, /keine Aufnahme/);
  assert.match(scripts.PSP.questions.join(' '), /weitere[n]? Einrichtungen/);
  assert.doesNotMatch(JSON.stringify(scripts.PSP), /Platz anbieten|Warteliste|Zeitraum/);
  for (const script of Object.values(scripts)) {
    assert.equal(new Set(script.questions).size, 4);
    assert.ok(script.questions.every(question => question.endsWith('?')));
    assert.doesNotMatch(JSON.stringify(script), /\d+ Plätze|Plätze frei|garantiert|Anspruch/);
  }
});

test('warn from the quarterly boundary, on missing date and if the clock predates the check', () => {
  assert.equal(checked, '2026-12-12');
  assert.equal(review_due, '2027-03-12');
  for (const date of ['2026-12-11', review_due, '2029-01-01', '', undefined]) {
    assert.equal(needs_review(date), true);
  }
  for (const date of [checked, '2027-03-11']) assert.equal(needs_review(date), false);
});

test('the offline entry point bundles all rendering assets and prohibits outbound submission', () => {
  const read = path => readFileSync(join(__dirname, '..', path), 'utf8');
  const html = read('index.html');
  assert.ok(html.includes('datetime="' + checked + '"'));
  assert.ok(html.includes("connect-src 'none'; form-action 'none'"));
  assert.match(html, /https:\/\/www\.pflegestuetzpunkteberlin\.de\/standorte\//);
  const assets = [...html.matchAll(/<(?:script|img|link)\b[^>]*?(?:src|href)="([^"]+)"/g)]
    .map(match => match[1]);
  assert.deepEqual(assets, ['style.css', 'plan.js', 'app.js', 'telefon.svg']);
  const source = [html, ...assets.map(read)].join('\n');
  assert.doesNotMatch(source, /<form\b|tel:|mailto:|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|indexedDB/i);
});
