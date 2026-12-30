import { validEntry } from './engine/structure.js';
import { evaluate } from './engine/evaluate.js';
import { drawing } from './gallery.js';
import { id } from './project.js';

export function edges(t) {
  return {
    bottom: t('아래쪽', 'Bottom', 'Unten'),
    top: t('위쪽', 'Top', 'Oben'),
    left: t('왼쪽', 'Left', 'Links'),
    right: t('오른쪽', 'Right', 'Rechts'),
  };
}
export function editEntry(dialog, plan, original, { t, popup, field, list, fields, note, apply }) {
  const entry = original || { id: id(), edge: 'bottom', width: 90, offset: 10, hinge: 1 };
  const choices = Object.entries(edges(t)).map(([k, label]) => [k, label, k === entry.edge]);
  const name = t('출입문', 'Room door', 'Zimmertür');
  function value(data) {
    const changed = {
      id: entry.id,
      edge: data.get('edge'),
      width: Number(data.get('width')),
      offset: Number(data.get('offset')),
      hinge: data.has('reverse') ? -1 : 1,
    };
    const entries = original
      ? plan.entries.map((o) => (o.id === changed.id ? changed : o))
      : [...(plan.entries || []), changed];
    return { changed, entries };
  }
  popup(
    name,
    `<label>${t('평면도의 바깥쪽 벽', 'Outer wall in plan', 'Außenwand im Plan')}<select name="edge">${list(choices)}</select></label>` +
      fields(
        field('width', t('문 너비', 'Width', 'Türbreite') + ' (cm)', entry.width, 20, 300) +
          field('offset', t('시작점부터', 'Offset', 'Abstand') + ' (cm)', entry.offset, 0, 4000)
      ) +
      `<label class="check"><input type="checkbox" name="reverse" ${entry.hinge === -1 ? 'checked' : ''}>${t('경첩 반대로', 'Swap hinge', 'Anschlag wechseln')}</label>` +
      note(
        t(
          '가로 벽은 왼쪽에서, 세로 벽은 위에서 잽니다. 원은 경첩이며 문은 방 안으로 열립니다.',
          'Measure from the left on horizontal walls or the top on vertical walls. The dot marks the hinge. Doors open inward.',
          'Abstand von links bzw. oben messen. Der Punkt zeigt das Scharnier. Türen öffnen nach innen.'
        )
      ) +
      '<div class="entry-preview"></div><p class="entry-result" role="status"></p>',
    original
      ? t('변경 적용', 'Apply changes', 'Übernehmen')
      : t('출입문 추가', 'Add room door', 'Tür hinzufügen'),
    (data) => {
      const { changed, entries } = value(data);
      if (!validEntry(plan, changed)) return false;
      apply(entries, changed.id);
    }
  );
  const form = dialog.querySelector('form');
  function preview() {
    const { changed, entries } = value(new FormData(form));
    const valid = form.checkValidity() && validEntry(plan, changed);
    const panel = form.querySelector('.entry-preview');
    const status = form.querySelector('.entry-result');
    form.querySelector('[type=submit]').disabled = !valid;
    if (!valid) {
      panel.replaceChildren();
      status.dataset.issue = 'true';
      status.textContent = t(
        '벽 길이와 문 위치를 확인하세요. 기존 문이나 창문과 겹칠 수 없습니다.',
        'Check wall length and position. Avoid other doors and windows.',
        'Wandlänge und Position prüfen. Türen und Fenster dürfen sich nicht überschneiden.'
      );
      return;
    }
    const p = { ...plan, entries, route: null };
    const report = evaluate(p);
    const blocked = report.violations.some(
      (i) => i.code === 'swing' && (i.id === changed.id || i.blocker === changed.id)
    );
    panel.innerHTML = drawing(p, report);
    status.dataset.issue = String(blocked);
    status.textContent = blocked
      ? t(
          '문이 열리지 않아요. 추가 후 점검에서 방해물을 조정할 수 있습니다.',
          'Door is blocked. Adjust the obstruction under Check after applying.',
          'Tür blockiert. Hindernis nach dem Einfügen unter Prüfen anpassen.'
        )
      : t('90°로 열 수 있습니다.', 'Clear 90° swing.', 'Öffnet um 90°.');
  }
  form.oninput = preview;
  preview();
}
