import { epsilon } from './engine/geometry.js';
import { validDoor, validEntry } from './engine/structure.js';
import { catalog } from './furniture.js';

const definitions = new Map(catalog.map((o) => [o.type, o]));
const id = () => 'p' + Math.random().toString(36).slice(2, 12);
const rotate = (n) => ((Math.round(n) % 360) + 360) % 360;
const limit = (n, low, high) => Math.min(high, Math.max(low, n));
const tenth = (n) => Math.round(n * 10) / 10;
const number_in = (n, low, high) => Number.isFinite(n) && n >= low && n <= high;
const valid_image = (s) =>
  typeof s === 'string' &&
  s.length <= 14000000 &&
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(s);
const rgb = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const check = (ok) => {
  if (!ok) throw new Error('Invalid project field');
};
const label = (s) => {
  check(typeof s === 'string' && s.length <= 100);
  return s.trim();
};
const list = (a, n) => {
  check(Array.isArray(a) && a.length <= n);
  return a;
};

/** Construct an instance with no dependency on another project's furniture.
 * @param {string} type Catalogue key. @param {number} x Center in cm.
 * @param {number} y Center in cm. @param {number} [a] Degrees clockwise. @returns {object} New item.
 */
function item_for(type, x, y, a = 0) {
  const entry = definitions.get(type);
  check(entry);
  const { w, d, h, color } = entry;
  return {
    id: id(),
    name: '',
    type,
    x,
    y,
    w,
    d,
    h,
    a,
    color,
    hidden: false,
    locked: false,
    flip: false,
    clearance: 0,
  };
}

/** @param {number} w Width. @param {number} d Depth. @param {number} h Wall height. @returns {object} Room with an empty floor. */
function empty(w = 620, d = 460, h = 260) {
  return { w, d, h, name: '', floor: '#e7d3b6', items: [], walls: [], windows: [], route: null };
}

/** Fictional example with two openings. @returns {object} Editable sample. */
function demo() {
  const p = empty(880, 640, 270);
  p.walls = [
    [530, 0, 530, 640, 254, 104],
    [530, 392, 880, 392, 102, 90],
  ].map(([x1, y1, x2, y2, offset, width]) => ({
    id: id(),
    x1,
    y1,
    x2,
    y2,
    thickness: 12,
    door: { offset, width, hinge: 1, side: 1 },
  }));
  p.route = { start: [388, 310], end: [590, 310], width: 70 };
  p.windows = [
    { id: id(), edge: 'top', offset: 122, width: 204, sill: 95 },
    { id: id(), edge: 'bottom', offset: 584, width: 170, sill: 95 },
  ];
  function put(type, x, y, a = 0, properties = {}) {
    p.items.push({ ...item_for(type, x, y, a), ...properties });
  }
  put('rug', 227, 185, 0, { w: 290, d: 245, color: '#d4c7a6' });
  put('sofa', 223, 76, 0, { w: 234, d: 90, color: '#eee6d8' });
  put('armchair', 78, 237, 307, { w: 71, d: 77, color: '#729387' });
  put('round', 222, 208, 0, { w: 84, d: 84, color: '#aa7352' });
  put('floorlamp', 53, 59, 0, { w: 42, d: 42 });
  put('plant', 395, 64, 0, { w: 57, d: 57 });
  put('console', 238, 349, 180, { w: 188, d: 38, color: '#bd956e' });
  put('dining', 235, 505, 90, { w: 85, d: 169 });
  for (const x of [189, 281])
    for (const y of [435, 575]) put('chair', x, y, y === 435 ? 0 : 180, { w: 47, d: 47, color: '#967967' });
  put('plant', 62, 570, 0, { w: 60, d: 60 });
  put('bed', 754, 154, 0, { w: 208, d: 160 });
  put('nightstand', 831, 41, 0, { w: 48, d: 44 });
  put('nightstand', 831, 269, 0, { w: 48, d: 44 });
  put('wardrobe', 740, 353, 180, { w: 233, d: 54, clearance: 30 });
  put('desk', 679, 593, 180, { w: 150, d: 65 });
  put('office', 670, 519, 0, { w: 61, d: 61 });
  put('plant', 824, 567);
  return p;
}

export function fits(w, d, plan) {
  const within = ([x, y]) => number_in(x, 0, w) && number_in(y, 0, d);
  return (
    plan.walls.every((b) => within([b.x1, b.y1]) && within([b.x2, b.y2])) &&
    plan.windows.every((b) => b.offset + b.width <= (['top', 'bottom'].includes(b.edge) ? w : d) + epsilon) &&
    (plan.entries || []).every((entry) => validEntry({ ...plan, w, d }, entry)) &&
    (!plan.route || (within(plan.route.start) && within(plan.route.end)))
  );
}

function read_plan(input, legacy) {
  const ids = new Set();
  function identifier(o) {
    const key = legacy ? id() : o.id;
    check(typeof key === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(key) && !ids.has(key));
    ids.add(key);
    return key;
  }
  check(
    input &&
      number_in(input.w, 150, 4000) &&
      number_in(input.d, 150, 4000) &&
      number_in(input.h, 160, 650) &&
      rgb(input.floor)
  );
  const p = empty(input.w, input.d, input.h);
  p.name = label(input.name);
  p.floor = input.floor;
  for (const o of list(input.items, 240)) {
    check(o && definitions.has(o.type) && rgb(o.color) && number_in(o.a, -360, 360));
    check(number_in(o.w, 1, 4000) && number_in(o.d, 1, 4000) && number_in(o.h, 0.1, 1000));
    check(number_in(o.x, -4000, 8000) && number_in(o.y, -4000, 8000));
    const clearance = legacy ? 0 : o.clearance;
    check(number_in(clearance, 0, 500));
    p.items.push({
      ...item_for(o.type, o.x, o.y, rotate(o.a)),
      id: identifier(o),
      clearance,
      name: label(o.name),
      w: o.w,
      d: o.d,
      h: o.h,
      color: o.color,
      hidden: !!o.hidden,
      locked: !!o.locked,
      flip: !!o.flip,
    });
  }
  for (const s of list(input.walls, 160)) {
    check(
      s &&
        number_in(s.thickness, 1, 80) &&
        [s.x1, s.x2].every((n) => number_in(n, 0, p.w)) &&
        [s.y1, s.y2].every((n) => number_in(n, 0, p.d))
    );
    check(Math.hypot(s.x2 - s.x1, s.y2 - s.y1) >= 1);
    const wall = { id: identifier(s), x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2, thickness: s.thickness };
    if (!legacy && s.door != null) {
      check(validDoor(s));
      const { offset, width, side, hinge } = s.door;
      wall.door = { offset, width, side, hinge };
    }
    p.walls.push(wall);
  }
  if (!legacy) {
    for (const win of list(input.windows, 80)) {
      const { edge, width, offset, sill } = win;
      check(
        ['top', 'bottom', 'left', 'right'].includes(edge) &&
          number_in(width, 10, 4000) &&
          number_in(offset, 0, 4000) &&
          number_in(sill, 0, 650)
      );
      p.windows.push({ id: identifier(win), edge, offset, width, sill });
    }
    if (input.entries !== undefined) {
      p.entries = list(input.entries, 24).map((o) => {
        const { edge, offset, width, hinge } = o;
        return { id: identifier(o), edge, offset, width, hinge };
      });
    }
    if (input.route != null) {
      const { start, end, width } = input.route;
      check(number_in(width, 20, 200) && list(start, 2).length === 2 && list(end, 2).length === 2);
      check(Math.hypot(start[0] - end[0], start[1] - end[1]) >= 1);
      p.route = { start: [...start], end: [...end], width };
    }
    check(fits(p.w, p.d, p));
  }
  return p;
}
const format = 'apartment-layout-planner/2';
const looks_like_project = (input) => [format, 'floorplan-studio/1'].includes(input?.format);
/** Validate untrusted files. Regenerate legacy IDs, ignore unknown fields and reject external media.
 * @param {object} input Parsed JSON. @returns {object} Validated project.
 */
function parse_project(input) {
  check(looks_like_project(input));
  const legacy = input.format === 'floorplan-studio/1';
  const plan = read_plan(input.plan, legacy);
  const versions = list(input.versions || [], 24).map((v) => ({
    label: label(v.label),
    plan: read_plan(v.plan, legacy),
  }));
  const photos = list(input.photos || [], 8).map((image) => {
    check(valid_image(image));
    return image;
  });
  let underlay = null;
  if (input.underlay) {
    const { image, w, d, x, y, opacity } = input.underlay;
    check(
      valid_image(image) &&
        number_in(w, 1, 20000) &&
        number_in(d, 1, 20000) &&
        number_in(x, -20000, 20000) &&
        number_in(y, -20000, 20000) &&
        number_in(opacity, 0, 1)
    );
    underlay = { image, w, d, x, y, opacity };
  }
  return { plan, versions, photos, underlay };
}
/** @param {object} state Editor state. @param {boolean} [images] Include optional local images. @returns {object} Portable project. */
function document_data(state, images = false) {
  return {
    format,
    plan: state.plan,
    versions: state.versions,
    photos: images ? state.photos : [],
    underlay: images ? state.underlay : null,
  };
}

export {
  id,
  rotate,
  limit,
  tenth,
  item_for,
  demo,
  empty,
  parse_project,
  document_data,
  number_in,
  valid_image,
  looks_like_project,
};
