import { examples } from './examples.js';
import { berlin, sketch } from './wbs70.js';
import { evaluate, front } from './engine/evaluate.js';
import { structure } from './engine/structure.js';
import { wall_polygon, footprint } from './engine/geometry.js';
import { message, overlay } from './analysis.js';
import { art } from './furniture.js';
import { tenth } from './project.js';

export const allPlans = [...examples, berlin];

// A new tab never receives the user's project, reference photos or undo stack.
export function trial(hash) {
  const params = new URLSearchParams(hash.slice(1));
  const entry = allPlans.find((o) => o.id === params.get('sample'));
  if (!entry) return null;
  const width = params.get('width') === '120' ? 120 : 70;
  return { entry, plan: makePlan(entry, params.get('empty') === '1', width) };
}

export function makePlan(entry, empty, width) {
  const plan = entry.create();
  if (empty) plan.items = plan.items.filter((o) => o.locked);
  plan.route.width = width;
  return plan;
}

export function drawing(plan, report, focus, previous) {
  const { w, d, items } = plan;
  const { solid, doors } = structure(plan);
  const pts = (p) => p.map((v) => v.join(',')).join(' ');
  const walls = solid.map((wall) => `<polygon points="${pts(wall_polygon(wall))}"/>`).join('');
  const furniture = [...items]
    .filter((o) => !o.hidden)
    .sort((a, b) => (b.type === 'rug') - (a.type === 'rug'))
    .map(
      (o) =>
        `<g ${focus && o.id !== focus.id ? 'opacity=".58"' : ''} transform="translate(${o.x} ${o.y}) rotate(${o.a}) scale(${o.flip ? -1 : 1} 1) translate(${-o.w / 2} ${-o.d / 2})">${art(o)}</g>`
    )
    .join('');
  const outline = (o, color, dash = '') =>
    !o
      ? ''
      : footprint(o)
          .map(
            (poly) =>
              `<polygon points="${pts(poly)}" stroke="${color}" fill="${color}" fill-opacity=".09" vector-effect="non-scaling-stroke" stroke-width="2.5" stroke-dasharray="${dash || 'none'}"/>`
          )
          .join('');
  const extent = focus ? footprint(focus).flat() : [];
  if (focus?.clearance) extent.push(...front(focus));
  const xs = extent.map((p) => p[0]),
    ys = extent.map((p) => p[1]);
  const l = Math.min(0, ...xs),
    top = Math.min(0, ...ys);
  const width = Math.max(w, ...xs) - l,
    depth = Math.max(d, ...ys) - top;
  const color = focus && report.violations.some((i) => i.id === focus.id) ? '#b33723' : '#056751';
  return `<svg aria-hidden="true" viewBox="${l - 16} ${top - 16} ${width + 32} ${depth + 32}">
    <rect width="${w}" height="${d}" fill="#f3e7d6" stroke="#324744" stroke-width="${focus ? Math.max(3, Math.min(w, d) * 0.017) : 14}"/>
    <g fill="#324744">${walls}</g>${furniture}${overlay(plan, doors, report, '')}${outline(previous, '#8b4a1f', '5 4')}${outline(focus, color)}</svg>`;
}

function thumb(p) {
  const { solid, doors } = structure(p);
  const path = (w) => `<path d="M${w.x1} ${w.y1}L${w.x2} ${w.y2}" />`;
  return `<svg aria-hidden="true" viewBox="-18 -18 ${p.w + 36} ${p.d + 36}" fill="#fffdf8" stroke="#36544d" stroke-width="16">
    <rect width="${p.w}" height="${p.d}"/>${solid.map(path).join('')}
    <g stroke="#25836c" stroke-width="10">${doors.map((o) => path(o.leaf)).join('')}</g>
    <g stroke="none" fill="#c6a579">${p.items
      .filter((o) => o.type !== 'rug')
      .flatMap((o) =>
        footprint(o).map((poly) => `<polygon points="${poly.map((c) => c.join(',')).join(' ')}"/>`)
      )
      .join('')}</g></svg>`;
}

const area = (p) => tenth((p.w * p.d) / 10000) + ' m²';
const ref = (url, name) => `<a rel="noopener noreferrer" target="_blank" href="${url}">${name} ↗</a>`;
const sketchCredit =
  ref('https://commons.wikimedia.org/wiki/File:WBS_70.svg', 'WBS 70.svg') +
  ' · t.woelk / Malyszkz · Public domain';

export function showGallery(dialog, t, initial) {
  let selected = initial || examples[1],
    empty = false,
    width = 70,
    original = false;
  const label = (o) => (o === berlin ? 'WBS 70' : o.rooms + '-Zimmer');
  const rooms = t(
    '거실·침실 기준입니다. 주방, 욕실, 복도는 제외하며 면적은 모델의 직사각형 기준입니다.',
    'Zimmer counts living rooms and bedrooms. Areas use the full model rectangle.',
    'Zimmer zählen Wohn- und Schlafräume. Die Fläche bezieht sich auf das gesamte Modellrechteck.'
  );
  const source = t('자료와 검증 방법', 'Sources and checks', 'Quellen und Prüfung');
  const close = t('닫기', 'Close', 'Schließen');
  dialog.innerHTML = `<div class="gallery-top"><h2 id="gallery-title">${t('독일 주택 평면도', 'German apartment plans', 'Wohnungsgrundrisse')}</h2>
    <button type="button" aria-label="${close}" data-gallery="close">×</button></div>
    <div class="gallery-layout">
      <nav class="plan-list" aria-label="${t('구조 선택', 'Choose a layout', 'Grundriss wählen')}">
      ${allPlans
        .map((o) => {
          const plan = o.create();
          return `<button type="button" data-plan="${o.id}">${thumb(plan)}<span><b>${label(o)} · ${area(plan)}</b><small>${o === berlin ? t('공개 도면 변형', 'Adapted sketch', 'Nach Skizze') : t(...o.title)}</small></span></button>`;
        })
        .join('')}</nav>
      <section id="plan-preview"></section>
    </div>
    <div class="gallery-caption">${rooms}</div>
    <details class="gallery-refs"><summary>${source}</summary>
      <p>${t(
        '1~4룸은 가상 예제입니다. 2025년 베를린 통계에서 가장 많은 3실(33.8%)은 독립 주방도 세므로, 여기의 분리형 주방 2룸이 해당됩니다. 4실은 26.1%입니다. 구조별 순위는 알 수 없습니다.',
        'Berlin’s 2025 figures count separate kitchens, so the two-room example has three statistical rooms. Three rooms led (33.8%), followed by four (26.1%). The synthetic layouts illustrate options without ranking floor plans.',
        'Die Berliner Statistik 2025 zählt separate Küchen mit. Das 2-Zimmer-Beispiel hat so drei Räume. Drei Räume waren am häufigsten (33,8 %), gefolgt von vier (26,1 %). Die vier fiktiven Grundrisse zeigen keine Rangfolge.'
      )}
      ${ref('https://download.statistik-berlin-brandenburg.de/5873de3e9ba8a702/16408c55cff3/SB_F01-01-00_2025j01_BE.pdf#page=7', 'Amt für Statistik Berlin-Brandenburg')}
       · ${ref('https://download.statistik-berlin-brandenburg.de/b670d4d19f392ff0/1dd7eb803ba9/MD_31231_2025.pdf#page=9', 'Definition')}</p>
      <p>${t(
        '아래 주택조합 도면 4건에서 한 구간으로 축척을 맞춘 뒤 다른 구간을 확인했습니다. 인쇄 치수와의 차이는 0.09~0.47%입니다. 현장 실측 결과는 아닙니다.',
        'On four Q3A and WBS 70 drawings, setting one length and checking a second gave 0.09–0.47% deviation from the printed dimensions. This tests the images only.',
        'Bei vier Zeichnungen wurde eine Strecke kalibriert und eine zweite nachgemessen. Abweichung vom Aufdruck 0,09–0,47 %. Kein Aufmaß vor Ort.'
      )}
       ${ref('https://www.koepenick-nord.de/unsere-wohnungen.html', 'WBG Köpenick Nord')}</p>
      <p>${sketchCredit}</p>
    </details>`;
  const panel = dialog.querySelector('#plan-preview');
  function render(focus) {
    for (const button of dialog.querySelectorAll('[data-plan]'))
      button.setAttribute('aria-pressed', String(button.dataset.plan === selected.id));
    const p = makePlan(selected, empty, width);
    const report = evaluate(p);
    const status = report.passage.status;
    const url = `#sample=${selected.id}&amp;empty=${Number(empty)}&amp;width=${width}`;
    const toggle = (id, title, active) =>
      `<button type="button" data-gallery="${id}" aria-pressed="${active}">${title}</button>`;
    panel.innerHTML = `<div class="gallery-head"><div><h3>${t(...selected.title)}</h3>
      <span>${t(...selected.description)}</span></div></div>
      <div class="gallery-controls">
      <div>${toggle('furnished', t('가구 포함', 'Furnished', 'Möbliert'), !empty && !original)}
        ${toggle('empty', t('고정 설비만', 'Fixtures only', 'Nur Einbauten'), empty && !original)}
        ${selected === berlin ? toggle('source', t('공개 스케치', 'Source sketch', 'Vorlage'), original) : ''}</div>
      ${original ? '' : `<div><span class="width-caption">${t('통행 폭', 'Path width', 'Wegbreite')}</span>${[70, 120].map((v) => toggle(String(v), v + ' cm', width === v)).join('')}</div>`}</div>
      <div class="sample-canvas">${original ? sketch : drawing(p, report)}</div>
      ${original ? `<div class="credit">${sketchCredit}</div>` : `<div role="status" class="sample-result ${status === 'clear' ? '' : 'warn'}">A → B · ${width} cm · ${message({ code: status }, t)}</div>`}
      <p>${
        original
          ? t(
              '실제 면적은 이 스케치로 판단할 수 없습니다. 편집 모델에서는 발코니를 생략하고 출입구를 단순화했습니다.',
              'The sketch cannot establish the true area. The editable model omits the balcony and simplifies the entrance.',
              'Die Skizze belegt keine Wohnfläche. Das Modell vereinfacht den Eingang und lässt den Balkon weg.'
            )
          : t(...selected.prompt)
      }</p>
      <div class="gallery-bottom"><small>${t('기존 작업은 유지됩니다. 체험 탭은 파일로 저장하세요.', 'Your plan stays open. Save demo edits via File.', 'Ihr Plan bleibt offen. Demo über Datei sichern.')}</small>
      <a class="open-sample" target="_blank" rel="noopener" href="${url}">${t('새 탭에서 편집', 'Edit in new tab', 'In neuem Tab öffnen')} ↗</a></div>`;
    if (focus) panel.querySelector('[data-gallery="' + focus + '"]')?.focus({ preventScroll: true });
  }
  dialog.onclick = (event) => {
    const b = event.target.closest('button');
    if (!b) return;
    const action = b.dataset.gallery;
    if (action === 'close') return dialog.close();
    if (b.dataset.plan) {
      selected = allPlans.find((o) => o.id === b.dataset.plan);
      original = false;
    } else if (action === 'source') original = true;
    else if (action === '70' || action === '120') width = Number(action);
    else {
      empty = action === 'empty';
      original = false;
    }
    render(action);
  };
  render();
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
