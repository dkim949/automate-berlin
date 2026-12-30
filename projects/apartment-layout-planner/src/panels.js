import { message } from './analysis.js';
import { length } from './engine/structure.js';
import { evaluate } from './engine/evaluate.js';
import { tenth } from './project.js';

export function panels({ t, field, btn, block, heading, note, row, item_name }) {
  // Snapshots are immutable. Never rerun pathfinding on unchanged versions.
  const cached = new WeakMap();
  const routeName = () => t('통행 검사', 'Walkway', 'Durchgang');
  const doorName = () => t('여닫이문', 'Swing door', 'Drehtür');
  const windowName = () => t('창문', 'Window', 'Fenster');
  const start = () => t('시작점부터 거리', 'Offset from start', 'Abstand vom Anfang');
  const width = () => t('너비', 'Width', 'Breite');
  const cm = (key, title, n, min = 0, max = 4000) => field(key, title + ' (cm)', n, min, max);
  function summary(plan, report) {
    if (!report) {
      if (!cached.has(plan)) cached.set(plan, evaluate(plan));
      report = cached.get(plan);
    }
    const { violations, warnings, passage } = report;
    const label = passage
      ? `A → B · ${plan.route.width} cm · ${message({ code: passage.status }, t)}`
      : t('통행 경로 미설정', 'No route set', 'Kein Weg festgelegt');
    return `<div class="verdict ${violations.length ? 'fail' : warnings.length ? 'review' : ''}">
      <strong>${t('충돌·제약', 'Conflicts', 'Konflikte')} ${violations.length} · ${t('주의', 'Notes', 'Hinweise')} ${warnings.length}</strong>
      <span>${label}</span></div>`;
  }
  function checks(plan, report) {
    const { violations, warnings, hiddenCount, passage } = report;
    const name = (key) => {
      const o = plan.items.find((o) => o.id === key);
      if (o) return item_name(o);
      if (plan.entries?.some((o) => o.id === key)) return t('출입문', 'Room door', 'Zimmertür');
      const wall = plan.walls.find((w) => w.id === key);
      return wall ? (wall.door ? doorName() : t('벽', 'Wall', 'Wand')) : windowName();
    };
    const issue = (i) => {
      const label = message(i, t);
      if (!i.id) return '';
      return btn(
        'select',
        name(i.id) + ' · ' + label + (i.blocker ? ' / ' + name(i.blocker) : ''),
        '',
        'issue',
        i.blocker && plan.items.some((o) => o.id === i.blocker && !o.locked) ? i.blocker : i.id
      );
    };
    return (
      block(
        heading(t('배치 점검', 'Layout check', 'Prüfung')) +
          summary(plan, report) +
          (hiddenCount
            ? note(
                t('숨긴 가구도 검사합니다', 'Hidden items included', 'Ausgeblendete Möbel zählen mit') +
                  ' · ' +
                  hiddenCount
              )
            : '') +
          violations.map(issue).join('') +
          warnings.map(issue).join('') +
          note(
            t(
              '가구를 옮기면 다시 검사합니다. 실제 치수는 현장에서 확인하세요.',
              'Checks update after each edit. Verify measurements on site.',
              'Prüfung nach jeder Änderung. Maße vor Ort prüfen.'
            )
          )
      ) +
      block(
        heading(routeName()) +
          (plan.route
            ? cm(
                'passageWidth',
                t('필요한 폭', 'Required width', 'Benötigte Breite'),
                plan.route.width,
                20,
                200
              ) +
              note(
                t(
                  '90°로 열리지 않는 문은 닫힌 상태로 검사합니다.',
                  'Doors that cannot open 90° count as closed.',
                  'Blockierte Türen gelten als geschlossen.'
                ) + (passage.step ? ' ' + t('격자', 'Grid', 'Raster') + ' ' + passage.step + ' cm' : '')
              )
            : '') +
          btn(
            'tool',
            t('두 점으로 경로 지정', 'Choose two points', 'Zwei Punkte wählen'),
            'route',
            'solid',
            'route'
          ) +
          (plan.route
            ? btn('clear-route', t('경로 삭제', 'Remove route', 'Weg entfernen'), 'trash', 'out')
            : '')
      ) +
      block(
        heading(t('사용 공간', 'Clearances', 'Freiraum')) +
          note(
            t(
              '벽을 선택해 문을 추가하세요. 가구를 선택해 앞쪽 여유 공간을 설정하세요. 점선 영역은 서로 겹칠 수 있습니다.',
              'Select a wall to add a door. Select furniture to set front space. Dashed use areas may overlap.',
              'Wand für eine Tür wählen. Am Möbel den Platz davor einstellen. Gestrichelte Flächen dürfen sich überlappen.'
            )
          )
      )
    );
  }
  function door(wall) {
    const d = wall.door;
    const span = Math.floor(length(wall) * 10) / 10;
    if (!d)
      return span < 20
        ? ''
        : block(btn('add-door', t('문 추가', 'Add door', 'Tür einfügen'), 'door', 'solid'));
    return block(
      heading(doorName()) +
        cm('doorWidth', width(), d.width, 20, Math.min(300, span)) +
        cm('doorOffset', start(), d.offset, 0, Math.max(0, tenth(span - d.width))) +
        note(
          t(
            '원형 표식이 경첩입니다. 문짝 두께는 3cm입니다.',
            'The circle marks the hinge. Leaf thickness is 3 cm.',
            'Der Kreis zeigt das Scharnier. Türblattstärke 3 cm.'
          )
        ) +
        btn('hinge', t('경첩 반대로', 'Swap hinge', 'Anschlag wechseln'), 'flip', 'out') +
        btn('side', t('열림 방향 반대로', 'Reverse swing', 'Öffnungsrichtung ändern'), 'turn', 'out') +
        btn('remove-door', t('문 제거', 'Remove door', 'Tür entfernen'), 'trash', 'out')
    );
  }
  function windowPanel(win, p, clear) {
    const span = ['top', 'bottom'].includes(win.edge) ? p.w : p.d;
    return block(
      row(heading(windowName()) + clear) +
        cm('width', width(), win.width, 10, span) +
        cm('offset', start(), win.offset, 0, tenth(span - win.width)) +
        cm('sill', t('창턱 높이', 'Sill height', 'Brüstungshöhe'), win.sill, 0, 650) +
        note(
          t(
            '창문 앞 14cm 안에 창턱보다 높은 가구가 있으면 알려줍니다.',
            'Flags furniture taller than the sill within 14 cm of this window.',
            'Hinweis für Möbel über Brüstungshöhe in 14 cm Abstand.'
          )
        ) +
        btn('delete', t('창문 삭제', 'Delete window', 'Fenster entfernen'), 'trash', 'out')
    );
  }
  return { checks, summary, door, windowPanel, windowName };
}
