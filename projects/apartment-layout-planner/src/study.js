import { compareRoom, readLength, readSize, suggestPositions, withPiece } from './engine/fit.js';
import { evaluate } from './engine/evaluate.js';
import { catalog } from './furniture.js';
import { empty, item_for, tenth } from './project.js';
import { drawing } from './gallery.js';
import { message } from './analysis.js';

// Treat existing items and saved layouts as read-only while previewing. Only Apply commits a change.
export function study(
  dialog,
  { t, h, lang, icon, plan, versions, fresh, trial, current, seed, hasImages, apply }
) {
  const moving = !!current;
  let mode = !moving && fresh && !seed ? 'room' : 'plan';
  let serial = 0,
    selected = 0,
    results = [],
    draft;
  const start = current || seed || item_for('sofa', plan.w / 2, plan.d / 2);
  const title = moving
    ? t('다른 자리 찾기', 'Find another spot', 'Anderen Platz finden')
    : t('내 가구가 들어갈까요?', 'Will it fit?', 'Passt mein Möbel?');
  const width = t('가로', 'Width', 'Breite'),
    depth = t('깊이', 'Depth', 'Tiefe');
  const ceiling = t('천장', 'Ceiling', 'Raumhöhe'),
    height = t('높이', 'Height', 'Höhe');
  const reserve = t('앞쪽 여유', 'In front', 'Davor frei');
  const own = t('내 가구', 'My furniture', 'Mein Möbel');
  const roomLabel = t('빈 방', 'Empty room', 'Leerer Raum');
  const active = t('현재 도면', 'Current plan', 'Mein Plan');
  const button = (key, text, pressed) =>
    `<button type="button" data-fit="${key}" ${pressed === undefined ? '' : 'aria-pressed="' + pressed + '"'}>${text}</button>`;
  const field = (name, label, value, min, max) =>
    `<label>${label}<input name="${name}" inputmode="decimal" autocomplete="off" maxlength="40" value="${value}" data-min="${min}" data-max="${max}"></label>`;
  const size = t('치수는 cm 단위입니다.', 'Dimensions in cm.', 'Maße in cm.');
  const suffix = (n) => String(tenth(n)).replace('.', lang === 'de' ? ',' : '.');
  const unit = (n) => suffix(n) + ' cm';
  // Copy measurements, never placement, locks or any reference images.
  // A repeated snapshot should not add another identical choice.
  const copies = new Map(),
    seen = new Set();
  const saved = moving
    ? ''
    : versions
        .map(({ label, plan: p }) => {
          const options = [];
          for (const { name, type, w, d, h: height, clearance, color, flip } of p.items) {
            const size = { name, type, w, d, h: height, clearance, color, flip };
            const fingerprint = JSON.stringify(size);
            if (seen.has(fingerprint)) continue;
            seen.add(fingerprint);
            const key = 'saved-' + copies.size;
            copies.set(key, size);
            const title = name || catalog.find((o) => o.type === type)[lang];
            options.push(
              `<option value="${key}">${h(title)} · ${suffix(w)} × ${suffix(d)} × ${unit(height)}${clearance ? ' + ' + unit(clearance) : ''}</option>`
            );
          }
          return options.length
            ? `<optgroup label="${h(t('내 배치', 'Saved layout', 'Entwurf') + ' · ' + label)}">${options.join('')}</optgroup>`
            : '';
        })
        .join('');
  let base = start;
  const category = catalog
    .map((o) => `<option value="${o.type}" ${o.type === start.type ? 'selected' : ''}>${h(o[lang])}</option>`)
    .join('');
  const close = t('닫기', 'Close', 'Schließen');
  dialog.innerHTML = `<form novalidate>
    <div class="study-heading">
      <div><h2 id="study-title">${title}</h2><p>${t('이 기기에서만 계산합니다', 'Calculated on this device', 'Berechnung auf diesem Gerät')}</p></div>
      <button type="button" data-fit="close" aria-label="${close}">${icon('close')}</button>
    </div>
    <div class="study-body">
      <div class="study-inputs">
        ${moving ? '' : `<div class="study-modes">${button('room', roomLabel, mode === 'room')}${button('plan', active, mode === 'plan')}</div>`}
        <div class="study-room">
          <h3>${t('방 안쪽 치수', 'Inside room dimensions', 'Innenmaße')} <span>cm</span></h3>
          <div class="study-sizes">${field('roomW', width, 320, 150, 4000)}${field('roomD', t('세로', 'Length', 'Länge'), 260, 150, 4000)}${field('roomH', ceiling, 260, 160, 650)}</div>
        </div>
        <div class="study-existing">
          <h3>${active} · ${suffix(plan.w)} × ${unit(plan.d)}</h3>
          <p>${moving ? t('선택한 가구만 바뀝니다.', 'Only the selected item changes.', 'Nur das gewählte Möbel wird geändert.') : t('기존 가구는 그대로 둡니다.', 'Existing items stay in place.', 'Andere Möbel bleiben an ihrem Platz.')}</p>
          ${hasImages ? `<p>${t('이미지 위에 직접 그린 벽만 반영됩니다.', 'Only walls you drew on an image count.', 'Im Bild zählen nur nachgezeichnete Wände.')}</p>` : ''}
        </div>
        <div class="study-piece">
          <h3>${saved ? t('내 가구 · 저장 치수 선택 가능', 'My furniture · saved sizes available', 'Möbel · inkl. gespeicherter Maße') : own} <span>cm</span></h3>
          <select name="type" aria-label="${own}" ${moving ? 'disabled' : ''}>${saved ? saved + `<optgroup label="${t('기본 가구', 'Catalogue', 'Katalog')}">${category}</optgroup>` : category}</select>
          <div class="study-sizes">${field('w', width, suffix(start.w), 1, 4000)}${field('d', depth, suffix(start.d), 1, 4000)}${field('h', height, suffix(start.h), 0.1, 1000)}</div>
          <div class="study-extra">
            <label>${t('이름 (선택)', 'Name (optional)', 'Name (optional)')}<input name="name" value="${h(start.name)}" maxlength="100" autocomplete="off"></label>
            ${field('clearance', reserve, suffix(start.clearance), 0, 500)}
          </div>
        </div>
        <p class="study-units">${size} ${t('예시 값을 실측치로 바꾸세요. 가로 칸에 치수를 붙여넣어도 돼요.', 'Replace example sizes. Paste a set into Width.', 'Beispielmaße ersetzen. Maße in das Feld Breite einfügen.')}<br><b>210 × 92 × 83 cm</b> · <b>2,1 m</b> · <b>600 mm</b></p>
        <p id="study-error" role="alert"></p>
        <button type="button" class="solid study-search" data-fit="search">${icon('fit')}${t('자리 찾기', 'Find positions', 'Plätze suchen')}</button>
      </div>
      <div class="study-output">
        <div class="study-diagram"></div>
        <div class="study-result" role="status" aria-live="polite"></div>
        <div class="study-options"></div>
        <p class="study-scope"></p>
      </div>
    </div>
    <div class="study-bottom">
      <p class="study-warning"></p>
      <button type="submit" class="solid" disabled></button>
    </div>
  </form>`;

  const $ = (sel) => dialog.querySelector(sel);
  const form = $('form'),
    inputs = form.elements;
  const options = $('.study-options'),
    result = $('.study-result'),
    diagram = $('.study-diagram'),
    scope = $('.study-scope');
  const send = $('[type=submit]'),
    search = $('.study-search'),
    warning = $('.study-warning');
  const roomMode = () => mode === 'room';
  const text = (node, str) => {
    node.textContent = str;
  };
  function showMode() {
    const room = roomMode();
    $('.study-room').hidden = !room;
    $('.study-existing').hidden = room;
    for (const n of dialog.querySelectorAll('.study-modes button'))
      n.setAttribute('aria-pressed', String(n.dataset.fit === mode));
    search.hidden = room;
    text(
      send,
      room
        ? t('이 방으로 시작', 'Start with this room', 'Mit diesem Raum starten')
        : moving
          ? t('선택한 위치로 옮기기', 'Move this item', 'Möbel verschieben')
          : t('여기에 추가', 'Add here', 'Hier hinzufügen')
    );
    text(
      warning,
      room && !fresh
        ? t(
            '적용하면 현재 도면과 참고 이미지를 교체합니다. 실행 취소로 되돌릴 수 있습니다.',
            'Applying replaces this plan and reference images. Undo restores them.',
            'Ersetzt Plan und Bilder. Rückgängig stellt beides wieder her.'
          )
        : trial
          ? t('체험 탭은 파일로 저장하세요.', 'Save demo edits via File.', 'Demo über Datei sichern.')
          : t(
              '적용 전에는 도면이 바뀌지 않습니다.',
              'Your plan stays unchanged until you apply.',
              'Erst beim Übernehmen ändert sich Ihr Plan.'
            )
    );
    warning.classList.toggle('warn', room && !fresh);
    reset();
  }
  function read() {
    const values = {};
    let problem = '';
    for (const input of dialog.querySelectorAll('[data-min]')) {
      if (!roomMode() && input.name.startsWith('room')) continue;
      const n = readLength(input.value);
      const min = Number(input.dataset.min),
        max = Number(input.dataset.max);
      const valid = n >= min && n <= max;
      input.setAttribute('aria-invalid', String(!valid));
      if (!valid && !problem)
        problem =
          input.parentNode.textContent +
          ' · ' +
          suffix(min) +
          '–' +
          unit(max) +
          ' · ' +
          t('1 mm 단위', '1 mm steps', 'in 1-mm-Schritten');
      values[input.name] = n;
    }
    text($('#study-error'), problem);
    if (problem) return null;
    const { w, d, h, roomW, roomD, roomH, clearance } = values;
    const room = roomMode() ? empty(roomW, roomD, roomH) : plan;
    return { room, piece: { ...base, w, d, h, clearance, name: inputs.namedItem('name').value.trim() } };
  }

  function showDrawing(piece, report) {
    const p = piece ? withPiece(draft.room, piece) : draft.room;
    diagram.innerHTML =
      drawing(p, report || evaluate(p), piece, moving ? current : null) +
      `<span>${suffix(p.w)} × ${unit(p.d)} · ${suffix((p.w * p.d) / 10000)} m²</span>`;
  }
  function status(head, detail, severity = 'ok') {
    result.dataset.state = severity;
    result.innerHTML = `<strong>${h(head)}</strong>${detail ? '<span>' + h(detail) + '</span>' : ''}`;
  }
  function deficit({ gap }) {
    const list = [
      [width, gap.x],
      [t('세로', 'Length', 'Länge'), gap.y],
      [height, gap.h],
    ];
    if (gap.x >= -1e-7 && gap.y >= -1e-7) list.push([reserve, gap.front]);
    return list
      .filter(([, n]) => n < -1e-7)
      .map(([label, n]) => label + ' ' + unit(-n) + ' ' + t('부족', 'short', 'zu wenig'))
      .join(' · ');
  }
  function renderChoices() {
    const option = results[selected];
    const { piece, report } = option;
    showDrawing(piece, report);
    send.disabled = false;
    if (roomMode()) {
      send.disabled = !option.ready;
      options.innerHTML = results
        .map((r, i) =>
          button(
            String(i),
            `<b>${r.piece.a}°</b><span>${r.ready ? t('배치 가능', 'Fits', 'Passt') : deficit(r)}</span>`,
            selected === i
          )
        )
        .join('');
      const { x, y, h: head, front } = option.gap;
      const detail =
        unit(x) +
        ' × ' +
        unit(y) +
        ' ' +
        t('전체 여유', 'total spare', 'insgesamt frei') +
        ' · ' +
        t('위', 'Above', 'Oben') +
        ' ' +
        unit(head);
      if (option.ready) {
        const tight = Math.min(x, y, head, front) < 0.1;
        status(
          tight
            ? t('딱 맞습니다. 여유가 거의 없어요.', 'Exact fit. Check tolerances.', 'Sehr knapp. Nachmessen.')
            : t('들어갑니다', 'Fits in the room', 'Passt in den Raum'),
          detail +
            (piece.clearance
              ? ' · ' + t('앞쪽 추가 여유', 'Extra in front', 'Zusätzlich davor') + ' ' + unit(front)
              : ''),
          tight ? 'review' : 'ok'
        );
      } else
        status(
          option.fits
            ? t('가구는 들어가지만 앞쪽이 좁아요', 'Fits, but front space is short', 'Vorne fehlt Platz')
            : t('이 방향으로는 부족해요', 'Too large this way', 'So zu groß'),
          deficit(option),
          option.fits ? 'review' : 'fail'
        );
      text(
        scope,
        t(
          '빈 직사각형 방에서 두 방향만 비교합니다. 문과 반입 경로는 따로 확인하세요.',
          'Two orientations in an empty rectangle. Check doors and delivery access separately.',
          'Zwei Richtungen im leeren Rechteck. Türen und Transportweg separat prüfen.'
        )
      );
    } else {
      options.innerHTML = results
        .map((r, i) =>
          button(
            String(i),
            `<b>${t('후보', 'Option', 'Platz')} ${i + 1}</b><span>${r.piece.a}°</span>`,
            selected === i
          )
        )
        .join('');
      const remaining = report.violations.length + report.warnings.length;
      const place = moving
        ? t('이동 거리', 'Move', 'Verschiebung') +
          ' ' +
          unit(Math.hypot(piece.x - current.x, piece.y - current.y))
        : 'X ' + unit(piece.x) + ' · Y ' + unit(piece.y);
      status(
        t('새 충돌이 없는 위치', 'No new conflicts', 'Keine neuen Konflikte'),
        place +
          ' · ' +
          (report.passage
            ? 'A → B ' + unit(plan.route.width) + ' · ' + message({ code: report.passage.status }, t)
            : t('통행 경로 미설정', 'No route set', 'Kein Weg festgelegt'))
      );
      text(
        scope,
        (remaining
          ? t('기존 점검 항목', 'Existing issues', 'Bestehende Hinweise') + ' ' + remaining + ' · '
          : '') +
          t(
            '녹색 윤곽이 새 위치입니다. 실제 치수와 반입 경로도 확인하세요.',
            'Green marks the new position. Check measurements and delivery access on site.',
            'Grün zeigt die neue Position. Maße und Transportweg vor Ort prüfen.'
          )
      );
    }
  }

  function reset() {
    serial++;
    selected = 0;
    results = [];
    draft = read();
    send.disabled = true;
    search.disabled = !draft;
    options.replaceChildren();
    diagram.replaceChildren();
    result.replaceChildren();
    text(scope, '');
    if (!draft) return;
    if (roomMode()) {
      results = compareRoom(draft.room, draft.piece);
      selected = results.findIndex((r) => r.ready);
      if (selected < 0)
        selected = Math.max(
          0,
          results.findIndex((r) => r.fits)
        );
      renderChoices();
    } else {
      showDrawing(moving ? current : null);
      status(
        t('도면에 맞춰 보기', 'Check against your plan', 'Am Plan prüfen'),
        t(
          '문, 창문, 가구 앞 공간과 지정한 통로를 함께 확인합니다.',
          'Checks drawn doors, windows, front space and any route you set.',
          'Prüft Türen, Fenster, Freiraum und den gewählten Weg.'
        ),
        'idle'
      );
    }
  }
  async function searchPlan(auto = false) {
    if (!draft || roomMode() || search.disabled) return;
    const token = ++serial;
    const open = () => dialog.open && serial === token;
    search.disabled = true;
    send.disabled = true;
    results = [];
    options.replaceChildren();
    text(scope, '');
    status(t('자리 확인 중…', 'Checking positions…', 'Suche läuft…'), '', 'idle');
    if (!auto && innerWidth <= 700) result.scrollIntoView({ block: 'nearest' });
    // Yield to painting and let typing or closing the dialog cancel stale results.
    const pause = async () => {
      await new Promise((r) => setTimeout(r, 0));
      return open();
    };
    if (!(await pause())) return;
    const answers = await suggestPositions(plan, draft.piece, pause);
    if (!open()) return;
    results = answers;
    if (results.length) {
      selected = 0;
      renderChoices();
    } else {
      const o = draft.piece;
      const over = o.h > plan.h;
      const locked = plan.items.length >= 240 && !moving;
      status(
        locked
          ? t('가구는 최대 240개입니다.', 'Limit of 240 items', 'Höchstens 240 Möbel')
          : over
            ? message({ code: 'height', cm: o.h - plan.h }, t)
            : t('확인된 자리가 없어요', 'No position verified', 'Kein Platz bestätigt'),
        over || locked
          ? ''
          : t(
              '치수와 앞쪽 여유, 점검 중인 통로를 확인하거나 도면에서 직접 옮겨 보세요.',
              'Check sizes, front space and your route, or try placing by hand.',
              'Maße, Freiraum und Weg prüfen oder von Hand platzieren.'
            ),
        'review'
      );
      text(
        scope,
        t(
          '일부 위치와 각도만 탐색합니다. 다른 배치가 가능할 수 있습니다.',
          'A limited search can miss a valid position.',
          'Die Suche prüft nur eine Auswahl. Andere Positionen sind möglich.'
        )
      );
    }
    if (!auto && innerWidth <= 700) $('.study-output').scrollIntoView({ block: 'nearest' });
  }
  form.oninput = (e) => {
    if (e.target.name === 'type') {
      const copy = copies.get(inputs.type.value);
      const copied = base.name && inputs.namedItem('name').value === base.name;
      base = item_for(copy?.type || inputs.type.value, plan.w / 2, plan.d / 2);
      if (copy) Object.assign(base, copy);
      if (copy || copied) inputs.namedItem('name').value = base.name;
      for (const key of ['w', 'd', 'h', 'clearance']) inputs[key].value = suffix(base[key]);
    }
    if (e.target.name === 'name' && draft) {
      draft.piece.name = e.target.value.trim();
      for (const entry of results) entry.piece.name = draft.piece.name;
      return;
    }
    reset();
  };
  form.onpaste = (e) => {
    const names =
      e.target.name === 'w'
        ? ['w', 'd', 'h']
        : e.target.name === 'roomW'
          ? ['roomW', 'roomD', 'roomH']
          : null;
    if (!names) return;
    const dims = readSize(e.clipboardData?.getData('text') || '');
    if (!dims) return;
    e.preventDefault();
    dims.forEach((v, i) => {
      inputs[names[i]].value = suffix(v);
    });
    reset();
  };
  form.onclick = (e) => {
    const key = e.target.closest('[data-fit]')?.dataset.fit;
    if (!key) return;
    if (key === 'close') dialog.close();
    else if (key === 'room' || key === 'plan') {
      if (mode !== key) {
        mode = key;
        showMode();
      }
    } else if (key === 'search') searchPlan();
    else if (results[+key]) {
      selected = +key;
      renderChoices();
      options.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    }
  };
  form.onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) {
      e.preventDefault();
      if (!roomMode() && !results.length) searchPlan();
      else if (!send.disabled) send.focus();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!results[selected] || send.disabled) return;
    const room = roomMode() ? draft.room : null;
    const item = { ...results[selected].piece, name: inputs.namedItem('name').value.trim() };
    dialog.close();
    apply(item, room);
  };
  dialog.onclose = () => {
    serial++;
    dialog.replaceChildren();
  };
  showMode();
  dialog.showModal();
  dialog.scrollTop = 0;
  if (moving || seed) searchPlan(true);
}
