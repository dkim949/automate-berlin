import { wall_polygon, footprint } from './engine/geometry.js';
import { front, windowBand } from './engine/evaluate.js';
import { tenth } from './project.js';

const points = (poly) => poly.map((p) => p.join(',')).join(' ');
const green = '#086652',
  red = '#b43820',
  orange = '#af5715';
export function overlay(plan, doors, { violations, warnings, passage }, id = 'analysis') {
  const has = (issues, id) => issues.some((i) => i.id === id);
  const marker = (p, label, color) => `<g transform="translate(${p})">
    <circle r="13" fill="${color}" stroke="#fff" stroke-width="2"/>
    <text font-family="system-ui" text-anchor="middle" y="5" font-weight="700" font-size="14" fill="white">${label}</text></g>`;
  const zone = (
    poly,
    color
  ) => `<polygon points="${points(poly)}" stroke="${color}" stroke-dasharray="6 4" stroke-width="2"
        fill="${color}" fill-opacity=".12"/>`;
  let html = '';
  for (const w of plan.windows) {
    const color = has(warnings, w.id) ? orange : '#217398';
    html += `<polygon data-id="${w.id}" pointer-events="all" points="${points(windowBand(plan, w, 9))}"
      fill="#d9f6fc" stroke="${color}" stroke-width="3"/>`;
  }
  for (const d of doors) {
    const color = has(violations, d.id) ? red : green;
    html +=
      zone(d.swing, color) +
      `<g data-id="${d.id}" pointer-events="all">
        <polygon points="${points(d.threshold)}" fill="${d.perimeter ? '#fff9e9' : color}" fill-opacity="${d.perimeter ? 1 : 0.18}"/>
        <polygon points="${points(wall_polygon(d.leaf))}" fill="${color}" stroke="${color}" stroke-width="2"/>
        <circle cx="${d.pivot[0]}" cy="${d.pivot[1]}" r="6" fill="${color}"/>
      </g>`;
  }
  for (const o of plan.items) {
    if (o.hidden) continue;
    if (o.clearance) html += zone(front(o), has(warnings, o.id) ? orange : green);
    if (has(violations, o.id)) for (const shape of footprint(o)) html += zone(shape, red);
  }
  if (passage && plan.route) {
    const { start, end, width } = plan.route;
    const ok = passage.status === 'clear';
    const color = ok ? green : passage.status === 'uncertain' ? orange : red;
    const line = points(ok ? passage.path : [start, end]);
    if (ok)
      html += `<polyline points="${line}" fill="none" stroke="${color}" stroke-opacity=".14"
      stroke-linecap="round" stroke-linejoin="round" stroke-width="${width}"/>`;
    html += `<polyline points="${line}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="7 5"/>`;
    html += marker(start, 'A', color) + marker(end, 'B', color);
  }
  return `<g ${id ? 'id="analysis"' : ''} pointer-events="none">${html}</g>`;
}

export function message({ code, cm }, t) {
  const n = tenth(cm || 0);
  return {
    height: t(`천장보다 ${n}cm 높음`, `${n} cm above ceiling`, `${n} cm über Raumhöhe`),
    edge: t('외곽을 벗어남', 'Outside room', 'Außerhalb des Raums'),
    item: t('다른 가구와 겹침', 'Furniture overlap', 'Möbel überlappen'),
    wall: t('벽 또는 문과 겹침', 'Wall or door collision', 'Kollision mit Wand oder Tür'),
    swing: t('문 열림 방해', 'Door swing obstructed', 'Tür blockiert'),
    front: t(`앞쪽 ${n}cm 확보 필요`, `Front needs ${n} cm`, `${n} cm davor freihalten`),
    window: t(`창턱 ${n}cm 앞에 높은 가구`, `Tall item at ${n} cm sill`, `Möbel vor Fensterbank (${n} cm)`),
    clear: t('경로 확인됨', 'Path found', 'Weg gefunden'),
    endpoint: t('A 또는 B 주변이 좁음', 'Not enough space at A or B', 'Zu wenig Platz bei A oder B'),
    blocked: t('통로 막힘', 'Path blocked', 'Weg versperrt'),
    uncertain: t(
      '경로 미확인 · 직접 확인 필요',
      'No verified path · check manually',
      'Weg unklar · bitte prüfen'
    ),
  }[code];
}
