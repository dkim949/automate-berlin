import { editEntry, edges } from './entry.js';
import { atGap, travel } from './engine/gaps.js';
import { study } from './study.js';
import { withPiece } from './engine/fit.js';
import { showGallery, trial } from './gallery.js';
import { message } from './analysis.js';
import { evaluate } from './engine/evaluate.js';
import { length, structure, validDoor, validEntry, walkingPlan } from './engine/structure.js';
import { exportPlan } from './export.js';
import { panels } from './panels.js';
import { catalog, art } from './furniture.js';
import {
  id,
  rotate,
  tenth,
  limit,
  item_for,
  demo,
  empty,
  fits,
  parse_project,
  document_data,
  number_in,
} from './project.js';
import { blocked, find_spot } from './engine/geometry.js';
import { create_plan } from './plan.js';
import { create_view } from './view.js';
import { create_references } from './references.js';

const $ = (id) => document.getElementById(id);
const h = (str) =>
  String(str).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const key = 'automate-berlin:apartment-layout-planner:2';
let lang = ['de', 'ko'].includes(navigator.language.slice(0, 2)) ? navigator.language.slice(0, 2) : 'en',
  storage = true;
const t = (ko, en, de) => (lang === 'en' ? en : lang === 'de' ? de : ko);
const sample = trial(location.hash);
document.body.classList.toggle('trial', !!sample);
const s = {
  plan: sample?.plan ?? demo(),
  versions: [],
  underlay: null,
  photos: [],
  selected: null,
  mode: 'flat',
  tool: 'select',
  walls: 'low',
  eye: 160,
  body: 50,
  dimensions: true,
  grid: false,
  show_image: true,
  snap: 1,
};
let introduction = !sample;
try {
  const locale = localStorage.getItem(key + ':lang');
  if (['en', 'ko', 'de'].includes(locale)) lang = locale;
  const last = !sample && localStorage.getItem(key);
  if (last) {
    Object.assign(s, parse_project(JSON.parse(last)));
    introduction = false;
  }
} catch {
  storage = false;
}
const template = (type) => catalog.find((o) => o.type === type);
const item_name = (o) => o.name || template(o.type)[lang];
const current = () => s.plan.items.find((o) => o.id === s.selected);
const partition = () => s.plan.walls.find((o) => o.id === s.selected);
const entryMark = () => s.plan.entries?.find((o) => o.id === s.selected);
const entryTitle = () => t('출입문', 'Room door', 'Zimmertür');
const entryOverlap = () =>
  t(
    '출입문과 창문은 겹칠 수 없습니다.',
    'Doors and windows must not overlap.',
    'Tür und Fenster dürfen sich nicht überschneiden.'
  );
const windowMark = () => s.plan.windows.find((w) => w.id === s.selected);
let report, physical, walkPlan;

const icon_paths = {
  flip: 'M12 2V22M8 5L2 19H8ZM16 5L22 19H16Z',
  route:
    'M6 17a3 3 0 1 0 0 6 3 3 0 1 0 0-6M18 2a3 3 0 1 0 0 6 3 3 0 1 0 0-6M9 20h7a4 4 0 0 0 0-8H8a3.5 3.5 0 0 1 0-7h7',
  window: 'M4 3H20V20H4ZM12 3V20M4 10H20M2 21H22',
  door: 'M3 21V3H4A17 17 0 0 1 21 20H3',
  flat: 'M3 3h18v18H3zM3 13h8V3M11 21v-4M16 13h5',
  orbit: 'M12 2 2 7.5v10L12 23l10-5.5v-10ZM2 7.5 12 13l10-5.5M12 13v10',
  walk: 'M12 4a2 2 0 1 1 0-4 2 2 0 0 1 0 4M5 13l2-5 5-2 4 5 4 1M12 6l-2 8-1 5-5 3M10 14l6 2 1 6',
  select: 'M5 3l15 9-7 1 4 7-3 2-4-8-5 5Z',
  pan: 'M8 11V5a1.5 1.5 0 1 1 3 0v5-7a1.5 1.5 0 1 1 3 0v7-5a1.5 1.5 0 1 1 3 0v6-3a1.5 1.5 0 1 1 3 0v7a7 7 0 0 1-13 4l-4-6q-1-4 2-2l3 3Z',
  wall: 'M5 4h15v5H9v11H4V4ZM14 13v7m-3-3h7',
  measure: 'M2 16 16 2l6 6L8 22ZM6 12l3 3m1-7 2 2m2-6 3 3',
  undo: 'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo: 'm15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
  file: 'M3 6h7l2 2h9v12H3ZM3 6V4h6l2 2',
  save: 'M4 3h13l4 4v14H4ZM8 3v6h8V3M8 21v-7h9v7',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  fit: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  close: 'M5 5l14 14M19 5 5 19',
  turn: 'M20 5v6h-6m6 0a8 8 0 1 0-1 6',
  back: 'M4 5v6h6M4 11a8 8 0 1 1 1 6',
  layers: 'M2 7 12 2l10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  grid: 'M3 3h18v18H3zM9 3v18m6 0V3M3 9h18M3 15h18',
  edit: 'M3 6h10m4 0h4M3 17h4m4 0h10M13 3h4v6h-4ZM7 14h4v6H7Z',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3',
  unlock: 'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0',
  show: 'M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  hide: 'M3 3l18 18M2 12q2-4 5-5M11 4q6-1 11 8l-3 3M2 12q5 9 14 6',
  image: 'M3 4h18v16H3ZM3 17l6-6 5 5 3-3 4 4M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  copy: 'M9 9h12v12H9ZM15 6V3H3v12h3',
  download: 'M12 3v12l-5-5m5 5 5-5M4 15v6h16v-6',
};
const icon = (name) =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon_paths[name]}"/></svg>`;
const btn = (a, label, symbol = '', classes = '', key = '', only = false) =>
  `<button type="button" class="${classes}${only ? ' icon-only' : ''}" data-action="${a}" data-key="${h(key)}" title="${h(label)}" aria-label="${h(label)}">${symbol ? icon(symbol) : ''}${only ? '' : `<span>${h(label)}</span>`}</button>`;
const mini = (a, label, i, k = '') => btn(a, label, i, '', k, true);
const tab = (a, k, title, active, i = '') => btn(a, title, i, active === k ? 'active' : '', k);
const preview = (o) => `<svg class="sample" viewBox="0 0 ${o.w} ${o.d}" aria-hidden="true">${art(o)}</svg>`;
const field = (name, title, v, min = 1, max = 4000) =>
  `<label>${title}<input name="${name}" type="number" step=".1" value="${tenth(v)}" min="${min}" max="${max}" required></label>`;
const text_field = (name, title, v) =>
  `<label>${title}<input type="text" name="${name}" value="${h(v)}" maxlength="60" autocomplete="off"></label>`;
const check = (key, title, value) =>
  `<label class="check"><input type="checkbox" name="${key}" ${value ? 'checked' : ''}>${title}</label>`;
const dims = (o) =>
  field('w', t('가로', 'Width', 'Breite') + ' (cm)', o.w) +
  field('d', t('깊이', 'Depth', 'Tiefe') + ' (cm)', o.d) +
  field('h', t('높이', 'Height', 'Höhe') + ' (cm)', o.h, 0.1, 1000);
const room_fields = (p) =>
  field('w', t('가로', 'Width', 'Breite') + ' (cm)', p.w, 150) +
  field('d', t('세로', 'Depth', 'Tiefe') + ' (cm)', p.d, 150) +
  field('h', t('천장', 'Ceiling', 'Raumhöhe') + ' (cm)', p.h, 160, 650);
const list = (vals) =>
  vals.map((v) => `<option value="${v[0]}" ${v[2] ? 'selected' : ''}>${h(v[1])}</option>`).join('');
const draw_name = () => s.plan.name || t('새 공간', 'My space', 'Mein Raum');
let photo_index = 0;
let left = 'catalog',
  right = 'check',
  group = 'all',
  timer,
  view = null;
const undo = [],
  redo = [];
let previous = null;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 3300);
}
function drawer(side = '') {
  document.querySelector('main').className = window.innerWidth <= 940 ? side : '';
}
window.addEventListener('resize', () => {
  if (innerWidth > 940) drawer();
});
function store_plan() {
  if (sample) return;
  try {
    localStorage.setItem(key, JSON.stringify(document_data(s)));
    storage = true;
  } catch {
    storage = false;
  }
}
function snapshot() {
  return {
    plan: structuredClone(s.plan),
    versions: s.versions.slice(),
    underlay: s.underlay && { ...s.underlay },
    photos: s.photos.slice(),
    show_image: s.show_image,
  };
}
function begin() {
  previous = snapshot();
}
function finish(cancel = false) {
  if (previous) {
    if (cancel) Object.assign(s, previous);
    else {
      introduction = false;
      undo.push(previous);
      if (undo.length > 55) undo.shift();
      redo.length = 0;
      store_plan();
    }
  }
  previous = null;
  render();
}
function edit(fn) {
  begin();
  fn();
  finish();
}
function history(back) {
  const from = back ? undo : redo,
    to = back ? redo : undo;
  if (!from.length) return;
  to.push(snapshot());
  Object.assign(s, from.pop());
  if (!current() && !partition() && !windowMark() && !entryMark()) s.selected = null;
  store_plan();
  flat.clear();
  render();
}
function select(id) {
  s.selected = id;
  right = 'info';
  sidebars();
  mobileTools();
  $('inspector').scrollTop = 0;
  if (s.mode === 'flat') flat.sync();
  else view?.sync();
}
const gapNames = () => ({
  left: t('왼쪽', 'Left', 'Links'),
  right: t('오른쪽', 'Right', 'Rechts'),
  top: t('위', 'Top', 'Oben'),
  bottom: t('아래', 'Bottom', 'Unten'),
});
const arrows = { left: '←', right: '→', top: '↑', bottom: '↓' };
const travelHeading = () => t('이동 여유', 'Sliding room', 'Spielraum');
function gapMeter(o, gaps) {
  if (!gaps) return '';
  const cells = Object.entries(gapNames())
    .map(
      ([key, label]) =>
        `<button type="button" data-action="gap" data-key="${key}" ${o.locked ? 'disabled' : ''} title="${label}" aria-label="${label} · ${tenth(gaps[key])} cm"><span>${arrows[key]}</span>${tenth(gaps[key])}</button>`
    )
    .join('');
  return `<div class="gap-head"><b>${travelHeading()} · cm</b>${o.locked ? '' : `<span>${t('눌러서 조정', 'Tap to set', 'Antippen')}</span>`}</div><div class="gap-values">${cells}</div>`;
}
function changeGap(o, edge) {
  const gap = travel(physical, o);
  if (!gap || o.locked || !Object.hasOwn(gap, edge)) return;
  const span = ['left', 'right'].includes(edge) ? gap.left + gap.right : gap.top + gap.bottom;
  const max = Math.floor((span + 1e-7) * 10) / 10;
  popup(
    travelHeading() + ' · ' + gapNames()[edge],
    field(
      'gap',
      t('원하는 간격', 'Desired gap', 'Gewünschter Abstand') + ' (cm)',
      Math.min(max, tenth(gap[edge])),
      0,
      max
    ) +
      note(
        t(
          '같은 방향으로 밀었을 때 벽이나 가구에 닿기까지의 거리입니다. 문 열림과 통행은 옮긴 뒤 다시 검사합니다.',
          'Distance you can slide the piece before touching a wall or item. Door swings and paths are rechecked after moving.',
          'Abstand beim Verschieben bis zur Wand oder zum nächsten Möbel. Türen und Wege werden nach der Änderung geprüft.'
        ) +
          ' · 0–' +
          max +
          ' cm'
      ),
    t('간격 맞추기', 'Set gap', 'Abstand setzen'),
    (data) => {
      const delta = atGap(physical, o, edge, Number(data.get('gap')));
      if (!delta) return false;
      edit(() => Object.assign(o, delta));
    }
  );
}
function apply_drag(id, delta) {
  const obj = s.plan.items.find((o) => o.id === id);
  if (obj && !obj.locked) {
    Object.assign(obj, delta);
    for (const [name, n] of Object.entries(delta)) {
      const field = $('inspector').querySelector(`input[name=${name}]`);
      if (field) field.value = tenth(n);
    }
    const gap = travel(physical, obj);
    if ($('travel')) $('travel').innerHTML = gapMeter(obj, gap);
    if (innerWidth <= 940)
      $('summary').textContent = gap
        ? Object.keys(arrows)
            .map((k) => arrows[k] + ' ' + tenth(gap[k]))
            .join('  ·  ') + ' cm'
        : t('위치 확인', 'Check position', 'Position prüfen');
    $('position').textContent = `X ${tenth(obj.x)} · Y ${tenth(obj.y)} · ${obj.a}°`;
  }
}
function set_mode(mode) {
  s.mode = mode;
  s.tool = 'select';
  flat.clear();
  drawer();
  $('plan').toggleAttribute('hidden', mode !== 'flat');
  $('model').hidden = mode === 'flat';
  $('position').textContent = '';
  if (mode !== 'flat' && !view) view = create_view($('model'), api);
  render();
}
function place(type, point, source) {
  if (!template(type)) return;
  if (s.plan.items.length >= 240)
    return toast(t('가구는 최대 240개입니다.', 'Limit of 240 items.', 'Maximal 240 Möbel.'));
  const p = s.plan;
  const o = source ? { ...source, id: id(), locked: false, hidden: false } : item_for(type, p.w / 2, p.d / 2);
  if (point) [o.x, o.y] = point;
  else {
    const found = find_spot(physical, o, o.x, o.y);
    if (!found) return openStudy(null, o);
    Object.assign(o, found);
  }
  edit(() => {
    p.items.push(o);
    s.selected = o.id;
    s.tool = 'select';
    right = 'info';
    flat.clear();
  });
  drawer();
  $('inspector').scrollTop = 0;
}
function openStudy(current, seed) {
  if (current?.locked || current?.hidden) return;
  drawer();
  study($('study'), {
    t,
    h,
    icon,
    lang,
    plan: s.plan,
    versions: s.versions,
    fresh: introduction && !s.underlay && !s.photos.length,
    trial: !!sample,
    current,
    seed,
    hasImages: !!s.underlay || s.photos.length > 0,
    apply(item, room) {
      if (s.mode !== 'flat') set_mode('flat');
      edit(() => {
        if (room) {
          s.underlay = null;
          s.photos = [];
          s.plan = room;
          photo_index = 0;
        }
        s.plan = withPiece(s.plan, item);
        left = 'catalog';
        group = 'all';
        $('query').value = '';
        s.selected = item.id;
        right = 'info';
        s.tool = 'select';
      });
      flat.fit();
      $('inspector').scrollTop = 0;
      toast(
        t(
          '배치했습니다. 드래그해서 조정하세요.',
          'Placed. Drag to fine-tune.',
          'Platziert. Zum Anpassen ziehen.'
        )
      );
    },
  });
}
const fitLabel = () => t('가구 맞춰보기', 'Check fit', 'Passt es?');
const findLabel = () => t('다른 자리 찾기', 'Find another spot', 'Anderen Platz finden');
const checkLabel = () => t('점검', 'Check', 'Prüfen');
function mobileTools() {
  const o = current();
  const total = report.violations.length + report.warnings.length;
  const label = t('가구', 'Furniture', 'Möbel');
  $('mobile').innerHTML =
    btn('check-fit', fitLabel(), 'fit', o ? '' : 'solid') +
    btn('left', label, 'plus') +
    btn('mobile-edit', t('편집', 'Edit', 'Details'), 'edit', o ? 'active' : '') +
    btn('mobile-check', checkLabel() + (total ? ' ' + total : ''), 'route', total ? 'has-problem' : '');
  $('selection').innerHTML =
    o && s.mode === 'flat' && s.tool === 'select'
      ? `<button type="button" data-action="mobile-edit"><b>${h(item_name(o))}</b><small>${tenth(o.w)} × ${tenth(o.d)} cm</small></button>` +
        (o.locked
          ? mini('lock', t('잠금 해제', 'Unlock', 'Entsperren'), 'lock', o.id)
          : mini('rotate', '+90°', 'turn') +
            btn('solve', t('자리 찾기', 'Find spot', 'Platz finden'), 'fit', 'active')) +
        mini('deselect', close_label(), 'close')
      : '';
  $('selection').hidden = !$('selection').innerHTML;
}
function toolbar() {
  $('modes').innerHTML =
    tab('mode', 'flat', t('평면도', 'Plan', 'Grundriss'), s.mode, 'flat') +
    tab('mode', 'orbit', t('3D 조감도', '3D view', '3D-Ansicht'), s.mode, 'orbit') +
    tab('mode', 'walk', t('1인칭', 'Walk', 'Rundgang'), s.mode, 'walk');
  $('actions').innerHTML =
    btn('check-fit', fitLabel(), 'fit', 'solid') +
    btn('gallery', galleryTitle(), 'grid') +
    btn('new', t('새 공간', 'New room', 'Neuer Raum'), 'plus') +
    mini('undo', t('실행 취소', 'Undo', 'Zurück'), 'undo') +
    mini('redo', t('다시 실행', 'Redo', 'Wiederholen'), 'redo');
  document.querySelector('[data-action=undo]').disabled = !undo.length;
  document.querySelector('[data-action=redo]').disabled = !redo.length;
  $('commands').innerHTML =
    btn('files', t('파일', 'File', 'Datei'), 'file', 'out') +
    btn('save', t('배치 저장', 'Save layout', 'Speichern'), 'save', 'active');
  $('lang').value = lang;
  document.documentElement.lang = lang;
  mobileTools();
  const tool = (name, title) => tab('tool', name, title, s.tool, name);
  const orbit = s.mode === 'orbit';
  if (s.mode === 'flat') {
    $('tools').innerHTML =
      tool('select', t('선택', 'Select', 'Auswahl')) +
      tool('pan', t('이동', 'Pan', 'Schieben')) +
      tool('wall', t('벽', 'Wall', 'Wand')) +
      btn('entry', t('문', 'Door', 'Tür'), 'door', 'entry-control') +
      tool('window', t('창문', 'Window', 'Fenster')) +
      tool('route', t('통행', 'Route', 'Weg')) +
      tool('measure', t('측정', 'Measure', 'Messen')) +
      tool('walk', t('여기서 걷기', 'Walk here', 'Hier starten')) +
      `<select id="snap" aria-label="Snap">${list([1, 5, 10].map((v) => [v, `${v} cm`, s.snap === v]))}</select>`;
    $('hint').textContent =
      {
        walk: t(
          '서 있을 빈 바닥을 클릭하세요.',
          'Click free floor space to start walking.',
          'Auf eine freie Stelle klicken.'
        ),
        window: t(
          '외벽을 따라 창문 양 끝을 클릭하세요.',
          'Click two points along an outer wall.',
          'Zwei Punkte an der Außenwand wählen.'
        ),
        route: t(
          '통행을 확인할 출발점과 도착점을 클릭하세요.',
          'Pick a start and end on the floor.',
          'Start und Ziel auf dem Boden wählen.'
        ),
        wall: t(
          '두 점으로 벽을 그린 후 속성에서 문을 추가하세요',
          'Click two ends. Add a door in Edit.',
          'Zwei Wandenden wählen. Tür unter Details einfügen.'
        ),
        measure: t('두 점을 찍어 측정하세요', 'Click two points to measure', 'Zwei Punkte zum Messen wählen'),
        calibrate: t(
          '길이를 아는 구간의 양 끝을 클릭하세요',
          'Pick the ends of a known length',
          'Beide Enden einer bekannten Strecke wählen'
        ),
        pan: t(
          '드래그로 이동 · 휠로 확대',
          'Drag to pan · Wheel to zoom',
          'Ziehen zum Schieben · Mausrad zum Zoomen'
        ),
      }[s.tool] ||
      t(
        '가구 드래그 · R 회전 · 휠 확대',
        'Drag furniture · R to turn · Wheel to zoom',
        'Möbel ziehen · R drehen · Mausrad zoomen'
      );
  } else {
    $('tools').innerHTML = orbit
      ? ['none', 'low', 'full']
          .map((k, i) =>
            tab(
              'walls',
              k,
              [
                t('벽 숨김', 'Hide walls', 'Ohne Wände'),
                t('낮은 벽', 'Low walls', 'Niedrig'),
                t('전체 벽', 'Full walls', 'Voll'),
              ][i],
              s.walls
            )
          )
          .join('')
      : field('eye', t('눈높이', 'Eye', 'Augen') + ' cm', s.eye, 70, 215) +
        field('body', t('몸 너비', 'Body', 'Breite') + ' cm', s.body, 28, 95);
    $('hint').textContent =
      (orbit
        ? t('빈 곳에서 드래그해 시점 회전', 'Drag space to orbit', 'Frei ziehen zum Drehen')
        : t(
            'WASD 이동 · 드래그로 둘러보기',
            'WASD to walk · Drag to look',
            'WASD gehen · Ziehen zum Umsehen'
          )) +
      t(' · Shift 드래그로 가구 회전', ' · Shift-drag to rotate items', ' · Umschalt + Ziehen für Möbel');
  }
  if (
    s.mode === 'flat' &&
    ['pan', 'select'].includes(s.tool) &&
    (navigator.maxTouchPoints || innerWidth <= 940)
  ) {
    $('hint').textContent = t(
      '가구 드래그 · 두 손가락 확대',
      'Drag to move · Pinch to zoom',
      'Ziehen · Mit zwei Fingern zoomen'
    );
  }
  $('zoom').innerHTML =
    (s.mode === 'flat'
      ? ''
      : mini('ccw', t('왼쪽', 'Left', 'Links'), 'back') +
        mini('cw', t('오른쪽', 'Right', 'Rechts'), 'turn')) +
    mini('out', t('축소 / 뒤로', 'Zoom out or step back', 'Zurück'), 'minus') +
    (s.mode === 'flat' ? '<span id="zoom-value"></span>' : '') +
    mini('in', t('확대 / 앞으로', 'Zoom in or advance', 'Vorwärts'), 'plus') +
    mini('fit', t('시점 초기화', 'Reset view', 'Ansicht zurücksetzen'), 'fit');
  $('summary').textContent =
    (introduction ? t('예제', 'Example', 'Beispiel') + ' · ' : '') +
    `${s.plan.w} × ${s.plan.d} cm  ·  ${tenth((s.plan.w * s.plan.d) / 10000)} m²  ·  ${s.plan.items.length} ${t('개', 'items', 'Möbel')}`;
  $('offline').textContent = sample
    ? temporary()
    : storage
      ? t('기기에 자동 저장', 'Local autosave', 'Lokal gespeichert')
      : t('파일로 저장 필요', 'Export to save', 'Datei speichern');
}
function library() {
  $('library').hidden = left !== 'catalog';
  $('references').hidden = left === 'catalog';
  if (left !== 'catalog') {
    refs.sync();
    return;
  }
  $('query').placeholder = t('가구 검색', 'Search furniture', 'Möbel suchen');
  $('query').setAttribute('aria-label', $('query').placeholder);
  const names = {
    all: t('전체', 'All', 'Alle'),
    living: t('거실', 'Living', 'Wohnen'),
    bed: t('침실', 'Bedroom', 'Schlafen'),
    work: t('업무', 'Work', 'Büro'),
    utility: t('생활', 'Home', 'Extras'),
    decor: t('소품', 'Decor', 'Deko'),
  };
  $('groups').innerHTML = Object.entries(names)
    .map(([k, v]) => tab('group', k, v, group))
    .join('');
  const photo = $('photo-strip');
  photo.hidden = !s.photos.length;
  if (s.photos.length) {
    photo_index = limit(photo_index, 0, s.photos.length - 1);
    photo.innerHTML =
      '<img alt="">' +
      row(
        mini('photo-back', t('이전 사진', 'Previous', 'Vorheriges'), 'back') +
          '<span>' +
          (photo_index + 1) +
          ' / ' +
          s.photos.length +
          '</span>' +
          mini('photo-next', t('다음 사진', 'Next', 'Nächstes'), 'turn')
      );
    photo.querySelector('img').src = s.photos[photo_index];
  } else photo.replaceChildren();
  const q = $('query').value.trim().toLowerCase();
  const matches = catalog.filter((o) =>
    q
      ? [o.ko, o.en, o.de, o.type].some((s) => s.toLowerCase().includes(q))
      : group === 'all' || group === o.group
  );
  $('catalog').innerHTML =
    matches
      .map(
        (o) => `<button draggable="true" class="tile" data-action="add" data-key="${o.type}">
    <span class="thumb">${preview(o)}</span><b>${o[lang]}</b><small>${o.w} × ${o.d} cm</small></button>`
      )
      .join('') || `<p class="note">${t('검색 결과 없음', 'No matches', 'Keine Treffer')}</p>`;
  $('create-button').innerHTML = btn(
    'create',
    t('가구 직접 만들기', 'Custom furniture', 'Eigenes Möbel'),
    'plus',
    'solid'
  );
}

const block = (inner) => `<div class="block">${inner}</div>`;
const row = (inner) => `<div class="row">${inner}</div>`;
const fields = (inner) => `<div class="fields">${inner}</div>`;
const note = (text) => `<p class="note">${text}</p>`;
const heading = (text) => `<h2>${h(text)}</h2>`;
const close_label = () => t('닫기', 'Close', 'Schließen');
const save_label = () => t('배치 저장', 'Save layout', 'Speichern');
const del_label = () => t('삭제', 'Delete', 'Löschen');
const wall_label = () => t('내벽', 'Partition', 'Innenwand');
const name_label = () => t('이름', 'Name', 'Name');
const galleryTitle = () => t('평면도 예제', 'Examples', 'Beispiele');
const temporary = () =>
  t('체험용 탭 · 파일 메뉴에서 저장', 'Demo tab · save via File', 'Demo · über Datei sichern');
const reset_label = () => t('예제 불러오기', 'Load example', 'Beispiel laden');
const panel = panels({ t, field, btn, block, heading, note, row, item_name });
function sidebars() {
  const dismiss = btn('close', close_label(), 'close', 'dismiss', '', true);
  $('left-nav').innerHTML =
    tab('show', 'catalog', t('가구', 'Furniture', 'Möbel'), left, 'layers') +
    tab('show', 'refs', t('도면 · 사진', 'Plan & photos', 'Plan & Fotos'), left, 'image') +
    dismiss;
  $('right-nav').innerHTML =
    tab('panel', 'info', t('속성', 'Edit', 'Details'), right) +
    tab(
      'panel',
      'check',
      t('점검', 'Check', 'Prüfen') +
        (report.violations.length + report.warnings.length
          ? ' ' + (report.violations.length + report.warnings.length)
          : ''),
      right
    ) +
    tab('panel', 'layers', t('레이어', 'Layers', 'Ebenen'), right) +
    tab('panel', 'versions', t('내 배치', 'Layouts', 'Entwürfe'), right) +
    dismiss;
  inspector();
}
function inspector() {
  const p = s.plan,
    o = current(),
    wall = partition(),
    target = $('inspector');
  const issues = [...report.violations, ...report.warnings].filter(
    (i) => i.id === s.selected || i.blocker === s.selected
  );
  const attention = issues.length
    ? '<div class="caution" role="status">' +
      [...new Set(issues.map((i) => message(i, t)))].join(' · ') +
      '</div>'
    : '';
  const swatches = (chosen, shades) =>
    `<div class="swatches">${shades.map((c) => `<button data-action="paint" data-key="${c}" aria-label="${c}" style="background:${c}" class="${c === chosen ? 'chosen' : ''}"></button>`).join('')}</div>`;
  const clear = mini('deselect', close_label(), 'close');
  if (right === 'check') {
    const intro = introduction
      ? block(
          heading(t('내 가구가 들어갈까요?', 'Will my furniture fit?', 'Passen meine Möbel?')) +
            note(
              t(
                '지금은 예제입니다. 도면 없이도 방과 가구 치수만으로 시작할 수 있어요.',
                'This is an example. Check one piece with just a tape measure. No floor plan needed.',
                'Das ist ein Beispiel. Zum Start reichen die Maße von Zimmer und Möbelstück.'
              )
            ) +
            btn('check-fit', fitLabel(), 'fit', 'solid') +
            btn(
              'gallery',
              t('1~4룸 예제 둘러보기', 'Browse 1–4 room plans', '1–4 Zimmer entdecken'),
              'grid',
              'out'
            ) +
            btn('new', t('내 공간 만들기', 'Start my plan', 'Eigenen Plan erstellen'), 'plus', 'out')
        )
      : '';
    const help = sample
      ? block(
          heading(temporary()) +
            note(
              t(
                '기존 작업은 그대로입니다. 새로고침하면 이 탭의 변경이 사라집니다.',
                'Your main plan is untouched. Reloading resets this tab.',
                'Der Hauptentwurf bleibt erhalten. Neuladen setzt diesen Tab zurück.'
              )
            ) +
            btn('gallery', galleryTitle(), 'grid', 'out')
        )
      : '';
    target.innerHTML = help + intro + panel.checks(p, report);
  } else if (right === 'layers') {
    const layers = [...p.items]
      .reverse()
      .map(
        (
          v
        ) => `<div class="object"><button data-action="select" data-key="${v.id}" class="${v.id === s.selected ? 'active' : ''}">${preview(v)}<span>${h(item_name(v))}</span></button>
      ${mini('lock', v.locked ? t('잠금 해제', 'Unlock', 'Entsperren') : t('잠금', 'Lock', 'Sperren'), v.locked ? 'lock' : 'unlock', v.id)}
      ${mini('hide', v.hidden ? t('표시', 'Show', 'Zeigen') : t('숨기기', 'Hide', 'Ausblenden'), v.hidden ? 'hide' : 'show', v.id)}</div>`
      )
      .join('');
    target.innerHTML =
      `<div class="block listing"><h3>${t('가구', 'Furniture', 'Möbel')} · ${p.items.length}</h3>${layers}</div>` +
      block(
        (p.entries || [])
          .map((w, i) => btn('select', entryTitle() + ' ' + (i + 1), 'door', 'out', w.id))
          .join('') +
          `${p.windows.map((w, i) => btn('select', panel.windowName() + ' ' + (i + 1), 'window', 'out', w.id)).join('')}<h3>${wall_label()} · ${p.walls.length}</h3>` +
          p.walls
            .map((v, i) =>
              btn(
                'select',
                `${wall_label()} ${i + 1} · ${tenth(Math.hypot(v.x1 - v.x2, v.y1 - v.y2))} cm`,
                'wall',
                'out',
                v.id
              )
            )
            .join('')
      );
  } else if (right === 'versions') {
    target.innerHTML =
      block(
        heading(t('저장한 배치', 'Saved layouts', 'Gespeichert')) +
          note(
            t(
              '가구와 벽을 저장합니다. 참고 이미지는 현재 프로젝트에서 공유합니다.',
              'Save walls and furniture. Reference images are shared across layouts.',
              'Wände und Möbel speichern. Bilder gelten für alle Entwürfe.'
            )
          ) +
          panel.summary(p, report) +
          btn('save', save_label(), 'save', 'solid')
      ) +
      s.versions
        .map((v, i) =>
          block(
            `<div class="preview"><b>${h(v.label)}</b>${mini('remove-version', del_label(), 'trash', i)}</div>` +
              note(`${v.plan.w} × ${v.plan.d} cm · ${v.plan.items.length} ${t('개', 'items', 'Möbel')}`) +
              panel.summary(v.plan) +
              btn('restore', t('이 배치 열기', 'Open layout', 'Öffnen'), 'layers', 'out', i)
          )
        )
        .join('');
  } else if (o) {
    target.innerHTML =
      block(
        row(heading(t('선택한 가구', 'Selected item', 'Auswahl')) + clear) +
          `<div class="piece-title"><div class="thumb">${preview(o)}</div>${text_field('name', name_label(), item_name(o))}</div>` +
          `<div id="travel">${gapMeter(o, travel(physical, o))}</div>` +
          attention +
          (!o.locked && !o.hidden
            ? btn('solve', findLabel(), 'fit', issues.length ? 'solid' : 'active')
            : '') +
          row(
            btn(
              'lock',
              o.locked ? t('잠금 해제', 'Unlock', 'Entsperren') : t('잠금', 'Lock', 'Sperren'),
              o.locked ? 'lock' : 'unlock',
              'out',
              o.id
            ) + btn('hide', t('숨기기', 'Hide', 'Ausblenden'), 'hide', 'out', o.id)
          )
      ) +
      (o.locked
        ? ''
        : block(
            fields(
              dims(o) +
                field('a', t('각도', 'Angle', 'Winkel') + ' (°)', o.a, -360, 360) +
                field('x', 'X (cm)', o.x, 0, p.w) +
                field('y', 'Y (cm)', o.y, 0, p.d)
            ) +
              field(
                'clearance',
                t('앞쪽 여유 공간', 'Front clearance', 'Freiraum davor') + ' (cm)',
                o.clearance,
                0,
                500
              ) +
              row(
                mini('left-turn', '−90°', 'back') +
                  btn('flip', t('좌우 반전', 'Mirror', 'Spiegeln'), '', 'out') +
                  mini('rotate', '+90°', 'turn')
              ) +
              `<label>${t('색상', 'Finish', 'Farbe')}<input type="color" name="color" value="${o.color}"></label>` +
              swatches(o.color, [
                '#e7d8c6',
                '#b6895a',
                '#6e5346',
                '#cc7048',
                '#679887',
                '#466779',
                '#283333',
              ]) +
              row(
                btn('copy', t('복제', 'Copy', 'Kopie'), 'copy', 'out') +
                  btn('delete', del_label(), 'trash', 'danger out')
              )
          ));
    if (o.locked) target.querySelector('[name=name]').disabled = true;
  } else if (entryMark()) {
    const entry = entryMark();
    target.innerHTML = block(
      row(heading(entryTitle()) + clear) +
        attention +
        note(
          edges(t)[entry.edge] +
            ' · ' +
            entry.width +
            ' cm · ' +
            t('시작점부터', 'Offset', 'Abstand') +
            ' ' +
            entry.offset +
            ' cm'
        ) +
        btn('edit-entry', t('출입문 편집', 'Edit door', 'Tür bearbeiten'), 'edit', 'solid') +
        btn('delete', del_label(), 'trash', 'danger out')
    );
  } else if (windowMark()) {
    target.innerHTML = attention + panel.windowPanel(windowMark(), p, clear);
  } else if (wall) {
    target.innerHTML =
      attention +
      panel.door(wall) +
      block(
        row(heading(wall_label()) + clear) +
          note(
            `${t('길이', 'Length', 'Länge')} · ${tenth(Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1))} cm`
          ) +
          fields(
            ['x1', 'y1', 'x2', 'y2']
              .map((k) => field(k, k.toUpperCase() + ' (cm)', wall[k], 0, k[0] === 'x' ? p.w : p.d))
              .join('')
          ) +
          field('thickness', t('벽 두께', 'Thickness', 'Wanddicke') + ' (cm)', wall.thickness, 1, 80) +
          btn('delete', del_label(), 'trash', 'danger out')
      );
  } else {
    target.innerHTML =
      block(
        row(
          heading(t('공간 설정', 'Room', 'Raum')) +
            `<strong class="ok">${tenth((p.w * p.d) / 10000)} m²</strong>`
        ) +
          text_field('name', t('프로젝트 이름', 'Project name', 'Projektname'), draw_name()) +
          fields(
            room_fields(p) +
              `<label>${t('바닥 색상', 'Floor', 'Boden')}<input type="color" name="floor" value="${p.floor}"></label>`
          ) +
          swatches(p.floor, ['#f2e7d4', '#e7d3b6', '#dbb58c', '#ad8967', '#936f53', '#dedcd7', '#acb4b1'])
      ) +
      block(
        `<h3>${t('도면 표시', 'Plan display', 'Grundriss')}</h3>` +
          check('grid', t('50cm 격자', '50 cm grid', '50-cm-Raster'), s.grid) +
          check('dimensions', t('치수선', 'Dimensions', 'Maßlinien'), s.dimensions) +
          btn(
            'show',
            '' + t('도면 · 사진 추가', 'Add plan or photos', 'Plan oder Fotos laden'),
            'image',
            'out',
            'refs'
          )
      ) +
      block(
        `<h3>${t('배치 점검', 'Layout check', 'Prüfung')}</h3>` +
          panel.summary(p, report) +
          btn('panel', t('점검 보기', 'Review checks', 'Prüfung öffnen'), 'route', 'out', 'check') +
          note(
            t(
              '예시 가구 크기는 추정값입니다. 실제 치수를 입력해 확인하세요.',
              'Furniture sizes are examples. Enter verified dimensions before planning a purchase.',
              'Beispielmaße. Vor dem Kauf tatsächliche Maße eingeben.'
            )
          )
      );
  }
}
function render() {
  report = evaluate(s.plan);
  const layout = structure(s.plan);
  physical = layout.physical;
  walkPlan = walkingPlan(layout, report.violations);
  toolbar();
  sidebars();
  library();
  flat.sync();
  view?.sync();
}
function reset_tool() {
  s.tool = 'select';
  flat.clear();
  render();
}
function apply_plan(p, clear_images = false) {
  edit(() => {
    s.plan = p;
    s.selected = null;
    s.tool = 'select';
    if (clear_images) {
      s.photos = [];
      s.underlay = null;
      photo_index = 0;
    }
  });
  drawer();
  flat.fit();
  view?.fit();
}
function popup(title, body, ok, submit) {
  const el = $('dialog');
  el.innerHTML = `<form>${row(heading(title) + mini('cancel', close_label(), 'close'))}${body}${ok ? `<button class="solid" type="submit">${ok}</button>` : ''}</form>`;
  el.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (submit && submit(f) !== false) el.close();
  };
  if (!el.open) el.showModal();
}
function segment(tool, [x1, y1], [x2, y2]) {
  const p = s.plan;
  if (tool === 'route') {
    edit(() => {
      p.route = { start: [x1, y1], end: [x2, y2], width: p.route?.width ?? 70 };
      right = 'check';
      s.tool = 'select';
    });
    $('inspector').scrollTop = 0;
    drawer('right');
  } else if (tool === 'window') {
    const horizontal = Math.abs(x2 - x1) > Math.abs(y2 - y1);
    const edge = horizontal ? (y1 + y2 < p.d ? 'top' : 'bottom') : x1 + x2 < p.w ? 'left' : 'right';
    const width = tenth(Math.abs(horizontal ? x2 - x1 : y2 - y1));
    const offset = horizontal ? Math.min(x1, x2) : Math.min(y1, y2);
    if (width < 10 || p.windows.length >= 80)
      return toast(
        t(
          '창문은 10cm 이상, 최대 80개입니다.',
          'Minimum 10 cm, up to 80 windows.',
          'Mindestens 10 cm, maximal 80 Fenster.'
        )
      );
    const win = { id: id(), edge, offset, width, sill: 90 };
    if (p.entries?.some((o) => !validEntry({ ...p, windows: [...p.windows, win] }, o)))
      return toast(entryOverlap());
    edit(() => {
      p.windows.push(win);
      s.selected = win.id;
      right = 'info';
      s.tool = 'select';
    });
  } else if (tool === 'wall') {
    if (s.plan.walls.length >= 160)
      return toast(t('벽은 160개까지입니다.', '160 walls maximum.', 'Maximal 160 Wände.'));
    const wall = { id: id(), x1, y1, x2, y2, thickness: 12 };
    edit(() => {
      s.plan.walls.push(wall);
      s.tool = 'select';
      s.selected = wall.id;
      right = 'info';
    });
  } else if (tool === 'calibrate' && s.underlay) {
    const len = Math.hypot(x1 - x2, y1 - y2);
    popup(
      t('도면 축척', 'Plan scale', 'Maßstab'),
      field(
        'length',
        t('두 점 사이 실제 거리', 'Known distance', 'Bekannter Abstand') + ' (cm)',
        tenth(len),
        0.1,
        20000
      ) +
        check(
          'resize',
          t(
            '이미지 외곽을 방 전체로 사용',
            'Use image bounds as room',
            'Bildrahmen als Raumgrenze verwenden'
          ),
          !s.plan.items.length && !s.plan.walls.length
        ) +
        note(
          t(
            '외곽을 맞추면 도면 여백까지 포함됩니다. 기존 가구와 내벽 치수는 그대로 유지됩니다.',
            'Image margins count. Existing items and walls retain their dimensions.',
            'Bildränder zählen mit. Möbel und Wände behalten ihre Maße.'
          )
        ),
      t('축척 적용', 'Apply scale', 'Anwenden'),
      (f) => {
        const p = s.underlay,
          ratio = Number(f.get('length')) / len,
          w = tenth(p.w * ratio),
          d = tenth(p.d * ratio),
          resize = f.has('resize');
        const x = resize ? 0 : tenth(x1 - (x1 - p.x) * ratio),
          y = resize ? 0 : tenth(y1 - (y1 - p.y) * ratio);
        if (
          !number_in(w, resize ? 150 : 1, resize ? 4000 : 20000) ||
          !number_in(d, resize ? 150 : 1, resize ? 4000 : 20000) ||
          Math.max(Math.abs(x), Math.abs(y)) > 20000 ||
          (resize && !fits(w, d, s.plan))
        ) {
          toast(
            t(
              '방 크기나 내벽 위치를 확인하세요.',
              'Check room size and walls.',
              'Raumgröße und Wände prüfen.'
            )
          );
          return false;
        }
        edit(() => {
          Object.assign(p, { w, d, x, y });
          if (resize) Object.assign(s.plan, { w, d });
          s.tool = 'select';
        });
        flat.fit();
        toast(
          t(
            '측정 도구로 다른 길이도 확인하세요.',
            'Verify another length with Measure.',
            'Zweite Strecke mit Messen prüfen.'
          )
        );
      }
    );
  }
}
function download(images) {
  const content = JSON.stringify(document_data(s, images), null, 2);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  a.download = 'project.floorplan.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6000);
}
function show_files() {
  popup(
    t('프로젝트 파일', 'Project files', 'Projektdateien'),
    btn(
      'open',
      t('프로젝트 열기 · JSON', 'Open project · JSON', 'Projekt öffnen · JSON'),
      'file',
      'out wide'
    ) +
      btn(
        'export',
        t('이미지 제외하고 저장', 'Save without images', 'Ohne Bilder speichern'),
        'download',
        'out wide'
      ) +
      btn(
        'images',
        t('도면과 사진 포함해 저장', 'Save with images', 'Mit Bildern speichern'),
        'image',
        'out wide'
      ) +
      note(
        t(
          '현재 도면의 치수, 가구 이름과 저장한 모든 배치가 포함됩니다. 이미지가 필요하면 포함 옵션을 선택하세요.',
          'Files include dimensions, labels and all saved layouts. Images are optional.',
          'Dateien enthalten Maße, Namen und alle Entwürfe. Bilder sind optional.'
        )
      ) +
      btn('png', t('평면도 저장 · PNG', 'Save plan · PNG', 'Grundriss · PNG'), 'download', 'out wide') +
      btn('print', t('인쇄 / PDF', 'Print / PDF', 'Drucken / PDF'), 'flat', 'out wide') +
      note(
        t(
          '도면 이미지와 사진은 PNG와 인쇄에서 제외됩니다.',
          'PNG and print omit imported pictures.',
          'PNG und Druck ohne importierte Bilder.'
        )
      ) +
      btn('gallery', galleryTitle(), 'grid', 'out wide') +
      btn('example', reset_label(), 'flat', 'out wide')
  );
}
function save_dialog() {
  if (s.versions.length >= 24)
    return toast(t('최대 24개까지 저장할 수 있어요.', '24 layouts maximum.', 'Maximal 24 Entwürfe.'));
  popup(
    save_label(),
    (sample ? note(temporary()) : '') +
      text_field('label', name_label(), `${draw_name().slice(0, 50)} · ${s.versions.length + 1}`),
    save_label(),
    (f) => {
      edit(() => {
        s.versions.unshift({ label: f.get('label').trim() || draw_name(), plan: structuredClone(s.plan) });
        right = 'versions';
      });
      drawer('right');
    }
  );
}
function make_custom() {
  popup(
    t('새 가구', 'New furniture', 'Neues Möbel'),
    `<label>${t('모양', 'Shape', 'Form')}<select name="type">${list(catalog.map((o) => [o.type, o[lang], o.type === 'rectangle']))}</select></label>` +
      text_field('name', name_label(), '') +
      fields(dims(template('rectangle'))) +
      `<input type="color" name="color" value="#bd9a79">`,
    t('추가', 'Add', 'Hinzufügen'),
    (f) => {
      const o = item_for(f.get('type'), s.plan.w / 2, s.plan.d / 2);
      Object.assign(o, {
        name: f.get('name').trim(),
        w: +f.get('w'),
        d: +f.get('d'),
        h: +f.get('h'),
        color: f.get('color'),
      });
      place(o.type, null, o);
    }
  );
  const form = $('dialog').querySelector('form');
  form.elements.type.onchange = (e) => {
    const o = template(e.target.value);
    for (const k of ['w', 'd', 'h', 'color']) form.elements[k].value = o[k];
  };
}

function action(a, k) {
  const o = current(),
    wall = partition(),
    p = s.plan;
  const target = p.items.find((item) => item.id === k) || o;
  const active = s.mode === 'flat' ? flat : view;
  switch (a) {
    case 'gap':
      if (o) changeGap(o, k);
      break;
    case 'entry':
    case 'edit-entry':
      if (a === 'entry' && p.entries?.length >= 24)
        return toast(t('출입문은 최대 24개입니다.', 'Limit of 24 room doors.', 'Maximal 24 Zimmertüren.'));
      editEntry($('dialog'), p, a === 'edit-entry' ? entryMark() : null, {
        t,
        popup,
        field,
        list,
        fields,
        note,
        apply(entries, id) {
          flat.clear();
          edit(() => {
            p.entries = entries;
            s.selected = id;
            s.tool = 'select';
            right = 'info';
          });
          drawer();
          $('inspector').scrollTop = 0;
        },
      });
      break;
    case 'check-fit':
      openStudy();
      break;
    case 'solve':
      if (o) openStudy(o);
      break;
    case 'mobile-edit':
    case 'mobile-check':
      right = a === 'mobile-edit' ? 'info' : 'check';
      sidebars();
      $('inspector').scrollTop = 0;
      drawer('right');
      break;
    case 'add-door':
      if (wall && !wall.door && length(wall) >= 20)
        edit(() => {
          const width = Math.min(90, Math.floor(length(wall)));
          const offset = Math.floor((length(wall) - width) * 5) / 10;
          wall.door = { width, offset, side: 1, hinge: 1 };
        });
      break;
    case 'remove-door':
      if (wall?.door)
        edit(() => {
          delete wall.door;
        });
      break;
    case 'hinge':
    case 'side':
      if (wall?.door)
        edit(() => {
          wall.door[a] *= -1;
        });
      break;
    case 'clear-route':
      edit(() => {
        p.route = null;
      });
      break;
    case 'png':
    case 'print':
      $('dialog').close();
      if (s.mode !== 'flat') set_mode('flat');
      exportPlan($('plan'), p, a).catch(() =>
        toast(t('내보내지 못했습니다.', 'Export failed.', 'Export fehlgeschlagen.'))
      );
      break;
    case 'new':
      popup(
        t('새 공간', 'New room', 'Neuer Raum'),
        text_field('name', name_label(), '') +
          fields(room_fields(empty())) +
          note(
            t(
              '현재 배치와 참고 이미지가 교체됩니다. 저장한 배치는 유지됩니다.',
              'Replaces the current space and images. Saved layouts stay available.',
              'Aktueller Raum und Bilder werden ersetzt. Entwürfe bleiben erhalten.'
            )
          ),
        t('새 평면도 만들기', 'Create plan', 'Erstellen'),
        (f) => {
          const room = empty(+f.get('w'), +f.get('d'), +f.get('h'));
          room.name = f.get('name').trim();
          set_mode('flat');
          apply_plan(room, true);
          left = 'refs';
          right = 'info';
          sidebars();
          library();
          drawer('left');
        }
      );
      break;
    case 'mode':
      set_mode(k);
      break;
    case 'photo-back':
    case 'photo-next':
      photo_index = (photo_index + s.photos.length + (a === 'photo-next' ? 1 : -1)) % s.photos.length;
      library();
      break;
    case 'show':
      left = k;
      sidebars();
      library();
      drawer('left');
      break;
    case 'group':
      group = k;
      $('query').value = '';
      library();
      $('catalog').scrollTop = 0;
      break;
    case 'panel':
      right = k;
      sidebars();
      $('inspector').scrollTop = 0;
      break;
    case 'left':
    case 'right':
      drawer(a);
      break;
    case 'cancel':
      $('dialog').close();
      break;
    case 'close':
      drawer();
      break;
    case 'tool':
      if (s.mode !== 'flat') set_mode('flat');
      drawer();
      s.tool = k;
      flat.clear();
      s.selected = null;
      render();
      break;
    case 'walls':
      s.walls = k;
      render();
      break;
    case 'fit':
      active.fit();
      break;
    case 'in':
    case 'out':
      active.zoom(a === 'in' ? 1.2 : 1 / 1.2);
      break;
    case 'cw':
    case 'ccw':
      view.turn(a === 'cw' ? 30 : -30);
      break;
    case 'undo':
    case 'redo':
      history(a === 'undo');
      break;
    case 'deselect':
      select(null);
      break;
    case 'select':
      if (target?.id === k && target.hidden)
        edit(() => {
          target.hidden = false;
        });
      s.tool = 'select';
      select(k);
      $('inspector').scrollTop = 0;
      break;
    case 'create':
      make_custom();
      break;
    case 'add':
      place(k);
      break;
    case 'paint':
      if (!o?.locked)
        edit(() => {
          if (o) o.color = k;
          else p.floor = k;
        });
      break;
    case 'lock':
    case 'hide':
      if (target)
        edit(() => {
          if (a === 'lock') target.locked = !target.locked;
          else {
            target.hidden = !target.hidden;
            if (target === o) s.selected = null;
          }
        });
      break;
    case 'copy':
      if (o && !o.locked) place(o.type, null, o);
      break;
    case 'delete':
      if ((!o && !wall && !windowMark() && !entryMark()) || o?.locked) return;
      edit(() => {
        p.items = p.items.filter((v) => v !== o);
        if (p.entries) p.entries = p.entries.filter((v) => v.id !== s.selected);
        p.windows = p.windows.filter((v) => v.id !== s.selected);
        p.walls = p.walls.filter((v) => v !== wall);
        s.selected = null;
      });
      break;
    case 'flip':
    case 'rotate':
    case 'left-turn':
      if (o && !o.locked)
        edit(() => {
          if (a === 'flip') o.flip = !o.flip;
          else o.a = rotate(o.a + (a === 'rotate' ? 90 : -90));
        });
      break;
    case 'save':
      save_dialog();
      break;
    case 'restore':
      apply_plan(structuredClone(s.versions[k].plan));
      break;
    case 'remove-version':
      edit(() => {
        s.versions.splice(+k, 1);
      });
      break;
    case 'gallery':
      $('dialog').close();
      showGallery($('gallery'), t, sample?.entry);
      break;
    case 'files':
      show_files();
      break;
    case 'example':
      $('dialog').close();
      set_mode('flat');
      apply_plan(demo(), true);
      introduction = true;
      right = 'check';
      sidebars();
      break;
    case 'open':
      $('dialog').close();
      $('import').click();
      break;
    case 'export':
    case 'images':
      $('dialog').close();
      download(a === 'images');
      break;
  }
}
function set_property(e) {
  const field = e.target,
    name = field.name;
  if (!name) return;
  if (field.type === 'checkbox') {
    s[name] = field.checked;
    flat.sync();
    return;
  }
  if (!field.checkValidity()) {
    render();
    return;
  }
  const value = field.type === 'number' ? tenth(field.valueAsNumber) : field.value.trim();
  if (name === 'eye' || name === 'body') {
    s[name] = value;
    view.sync();
    return;
  }
  const o = current(),
    wall = partition(),
    p = s.plan,
    target = o || wall || windowMark() || p;
  if (name === 'passageWidth' && p.route) {
    edit(() => {
      p.route.width = value;
    });
    return;
  }
  if (wall?.door && ['doorWidth', 'doorOffset'].includes(name)) {
    const door = { ...wall.door, [name === 'doorWidth' ? 'width' : 'offset']: value };
    if (name === 'doorWidth')
      door.offset = Math.min(door.offset, Math.floor((length(wall) - value) * 10) / 10);
    if (validDoor({ ...wall, door }))
      edit(() => {
        wall.door = door;
      });
    else inspector();
    return;
  }
  if (windowMark()) {
    const win = windowMark();
    const span = ['top', 'bottom'].includes(win.edge) ? p.w : p.d;
    const next = { ...win, [name]: value };
    next.offset = Math.min(next.offset, tenth(span - next.width));
    const windows = p.windows.map((w) => (w === win ? next : w));
    if (p.entries?.some((o) => !validEntry({ ...p, windows }, o))) {
      toast(entryOverlap());
      inspector();
      return;
    }
    edit(() => Object.assign(win, next));
    return;
  }
  if (o?.locked || !Object.hasOwn(target, name)) return;
  if (wall) {
    const seg = { ...wall, [name]: value };
    if (length(seg) < 1 || (seg.door && !validDoor(seg))) {
      toast(
        t(
          '벽 길이와 문 위치를 확인하세요.',
          'Check wall length and door position.',
          'Wandlänge und Türposition prüfen.'
        )
      );
      inspector();
      return;
    }
  }
  if (target === p && ['w', 'd'].includes(name)) {
    if (!fits(name === 'w' ? value : p.w, name === 'd' ? value : p.d, p)) {
      toast(
        t(
          '벽, 문, 창문, 경로를 먼저 안으로 옮기세요.',
          'Move walls, doors, windows and route inside first.',
          'Zuerst Wände, Türen, Fenster und Weg verschieben.'
        )
      );
      inspector();
      return;
    }
  }
  edit(() => {
    target[name] = name === 'a' ? rotate(value) : value;
  });
}
const api = {
  walkPlan: () => walkPlan,
  report: () => (previous ? { ...report, passage: null } : report),
  walk_at(x, y) {
    if (blocked(walkPlan, x, y, s.body / 2))
      return toast(
        t('몸이 들어갈 빈 곳을 선택하세요.', 'Choose a spot with more space.', 'Freie Stelle wählen.')
      );
    set_mode('walk');
    view.stand_at(x, y);
  },
  state: () => s,
  select,
  start_edit: begin,
  edit: apply_drag,
  finish_edit: finish,
  drop: place,
  segment,
  blocked: (x, y, r) => blocked(walkPlan, x, y, r),
  status: (text) => {
    $('position').textContent = text;
  },
  zoom_label: (n) => {
    if ($('zoom-value')) $('zoom-value').textContent = n + '%';
  },
  t,
  toast,
  refresh: render,
  preview: () => flat.sync(),
  history: begin,
  finish,
  fit() {
    set_mode('flat');
    flat.fit();
  },
  calibrate() {
    set_mode('flat');
    s.show_image = true;
    s.tool = 'calibrate';
    s.selected = null;
    render();
  },
};
const flat = create_plan($('plan'), api);
const refs = create_references($('references'), api);
$('query').oninput = () => {
  group = 'all';
  library();
  $('catalog').scrollTop = 0;
};
$('catalog').ondragstart = (e) => {
  const tile = e.target.closest('.tile');
  if (tile) e.dataTransfer.setData('text/plain', tile.dataset.key);
};
$('lang').onchange = (e) => {
  lang = e.target.value;
  try {
    localStorage.setItem(key + ':lang', lang);
  } catch {}
  render();
};
$('inspector').onchange = set_property;
$('tools').onchange = (e) => {
  if (e.target.id === 'snap') s.snap = +e.target.value;
  else set_property(e);
};
$('import').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 135000000) throw Error();
    const parsed = parse_project(JSON.parse(await file.text()));
    set_mode('flat');
    edit(() => {
      Object.assign(s, parsed, { show_image: true, selected: null, tool: 'select' });
      right = 'info';
      left = s.underlay || s.photos.length ? 'refs' : 'catalog';
    });
    flat.fit();
  } catch {
    toast(t('읽을 수 없는 프로젝트 파일입니다.', 'Invalid project file.', 'Ungültige Projektdatei.'));
  }
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-action]');
  if (b && !b.disabled) action(b.dataset.action, b.dataset.key);
});
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || document.querySelector('dialog[open]')) return;
  if (e.target.matches('input,textarea,select')) {
    if (e.key === 'Enter') e.target.blur();
    return;
  }
  const lower = e.key.toLowerCase(),
    mod = e.metaKey || e.ctrlKey;
  if (mod) {
    const cmd = { z: e.shiftKey ? 'redo' : 'undo', y: 'redo', s: 'save', d: 'copy' }[lower];
    if (cmd) {
      e.preventDefault();
      action(cmd);
    }
    return;
  }
  if (e.key === 'Escape') {
    drawer();
    flat.cancel();
    s.selected = null;
    reset_tool();
    return;
  }
  if (lower === 'r') action(e.shiftKey ? 'left-turn' : 'rotate');
  if (lower === 'f') action('fit');
  if (['Backspace', 'Delete'].includes(e.key)) {
    e.preventDefault();
    action('delete');
  }
  const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  const o = current();
  if (dir && o && !o.locked) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    edit(() => {
      o.x = limit(o.x + dir[0] * step, 0, s.plan.w);
      o.y = limit(o.y + dir[1] * step, 0, s.plan.d);
    });
  }
});
render();
if (location.hash === '#examples') showGallery($('gallery'), t);
if (location.hash === '#fit') openStudy();
