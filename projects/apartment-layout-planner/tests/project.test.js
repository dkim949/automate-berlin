import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo, document_data, empty, item_for, parse_project } from '../src/project.js';
import { conflict, footprint } from '../src/engine/geometry.js';
import { art, build_piece, catalog } from '../src/furniture.js';

function fixture() {
  const plan = empty(500, 360, 250);
  plan.items.push(item_for('chair', 220, 110, 30));
  plan.walls.push({ id: 'a', x1: 100, y1: 20, x2: 100, y2: 230, thickness: 9 });
  return { plan, versions: [{ label: 'A', plan: structuredClone(plan) }], photos: [], underlay: null };
}

test('the example is anonymous, free of collisions and independent on each launch', () => {
  const a = demo(),
    b = demo();
  assert.ok(a.items.length && a.walls.length);
  assert.equal(a.name, '');
  for (const o of a.items) {
    assert.equal(o.name, '');
    assert.equal(conflict(a, o), '', o.type);
  }
  const original = structuredClone(b);
  a.items[0].x += 10;
  a.walls[0].x1 += 10;
  assert.deepEqual(b, original);
});

test('legacy import rebuilds identifiers and preserves versions, flags and transforms', () => {
  const source = fixture();
  Object.assign(source.plan.items[0], {
    a: -90,
    flip: true,
    hidden: true,
    locked: true,
    name: '  Desk chair  ',
  });
  const data = document_data(source);
  data.format = 'floorplan-studio/1';
  const { plan, versions } = parse_project(JSON.parse(JSON.stringify(data)));
  const item = plan.items[0];
  assert.deepEqual(item, { ...source.plan.items[0], id: item.id, a: 270, name: 'Desk chair' });
  assert.notEqual(item.id, source.plan.items[0].id);
  assert.notEqual(plan.walls[0].id, source.plan.walls[0].id);
  assert.notEqual(item.id, versions[0].plan.items[0].id);
  assert.equal(versions[0].label, 'A');
  assert.equal(versions[0].plan.items[0].a, 30);
});

test('photos, plan images and editor-only state stay out of default exports', () => {
  const state = fixture();
  // Only test the data URL envelope here. Actual pixel decoding happens in a browser.
  const image = (mime) => 'data:image/' + mime + ';base64,' + btoa('sample');
  state.photos = [image('jpeg'), image('webp')];
  state.underlay = { image: image('png'), x: -40, y: 18, w: 600, d: 400, opacity: 0.35 };
  state.undo = ['ephemeral marker'];
  const plain = JSON.stringify(document_data(state));
  assert.doesNotMatch(plain, /data:image|ephemeral marker/);
  const decoded = parse_project(JSON.parse(plain));
  assert.deepEqual(decoded.photos, []);
  assert.equal(decoded.underlay, null);
  const included = parse_project(document_data(state, true));
  assert.deepEqual(included.photos, state.photos);
  assert.deepEqual(included.underlay, state.underlay);
});

test('unknown metadata is discarded on import, including nested items and versions', () => {
  const source = document_data(fixture());
  for (const o of [
    source,
    source.plan,
    source.plan.items[0],
    source.plan.walls[0],
    source.versions[0],
    source.versions[0].plan,
  ])
    o.extra_field = 'discarded';
  assert.doesNotMatch(JSON.stringify(parse_project(source)), /extra_field|discarded/);
});

test('malformed structure, dimensions, types, colours and external media are rejected', () => {
  const mutations = [
    (v) => (v.format = 'unknown'),
    (v) => (v.plan.w = Infinity),
    (v) => (v.plan.d = -1),
    (v) => (v.plan.items[0].x = NaN),
    (v) => (v.plan.items[0].type = 'unknown'),
    (v) => (v.plan.items[0].color = 'url(#paint)'),
    (v) => (v.plan.items[0].h = 0),
    (v) => (v.plan.walls[0].y2 = v.plan.walls[0].y1),
    (v) => (v.plan.walls[0].x1 = v.plan.w + 1),
    (v) => (v.plan.walls[0].thickness = -4),
    (v) => (v.versions[0].plan.items[0].d = '80'),
    (v) => (v.versions = Array(25).fill(v.versions[0])),
    (v) => (v.photos = ['//example.invalid/asset.png']),
    (v) => (v.photos = ['data:image/svg+xml;base64,' + btoa('sample')]),
    (v) => (v.underlay = { image: 'blob:example', x: 0, y: 0, w: 200, d: 200, opacity: 1 }),
  ];
  for (const mutate of mutations) {
    const data = document_data(fixture());
    mutate(data);
    assert.throws(() => parse_project(data), Error, String(mutate));
  }
});

test('each catalogue piece has plan artwork, collision geometry and a headless 3D mesh', () => {
  assert.ok(catalog.length > 0);
  assert.equal(new Set(catalog.map((o) => o.type)).size, catalog.length);
  for (const entry of catalog) {
    const o = item_for(entry.type, 0, 0);
    assert.ok(entry.ko && entry.en && entry.de, o.type);
    assert.ok(footprint(o).flat(2).every(Number.isFinite), o.type);
    const markup = art(o);
    assert.match(markup, /<(g|path|rect|ellipse|circle)\b/, o.type);
    assert.doesNotMatch(markup, /undefined|NaN|Infinity/, o.type);
    const model = build_piece(o);
    model.updateMatrixWorld(true);
    let meshes = 0;
    model.traverse((node) => {
      if (!node.isMesh) return;
      meshes++;
      assert.ok(node.matrixWorld.elements.every(Number.isFinite), o.type);
      assert.ok(node.geometry.attributes.position.count > 0, o.type);
    });
    assert.ok(meshes > 0, o.type);
  }
});
