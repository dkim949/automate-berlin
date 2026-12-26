import { limit, tenth, valid_image } from './project.js';

const formats = new Set(['image/jpeg', 'image/png', 'image/webp']);
const max_photos = 8;

/** Decode a local raster, honour its orientation, and re-encode only pixels.
 * @param {File} file Local image.
 * @param {boolean} is_plan Prefer sharp lines in floor plans.
 * @returns {Promise<{image:string, ratio:number}>} Embedded image and aspect ratio.
 */
async function read_image(file, is_plan) {
  if (!formats.has(file.type)) throw new Error('format');
  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reader.onabort = () => reject(new Error('read'));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = source;
  await image.decode();
  const { naturalWidth: w, naturalHeight: d } = image;
  if (!w || !d || Math.max(w / d, d / w) > 100) throw new Error('size');
  const scale = Math.min(1, 2000 / Math.max(w, d));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(d * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  let data = is_plan ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.82);
  if (data.length > 3000000) data = canvas.toDataURL('image/jpeg', is_plan ? 0.92 : 0.72);
  if (!valid_image(data)) throw new Error('encoding');
  return { image: data, ratio: w / d };
}

/** Connect the local image controls to the shared plan and edit history.
 * @param {HTMLElement} root Sidebar section.
 * @param {object} api Editor callbacks. Calibration is owned by the plan tool.
 * @returns {{sync:Function,choose_plan:Function,choose_photos:Function}} Panel commands.
 */
export function create_references(root, api) {
  const t = (...labels) => api.t(...labels);
  const el = (selector) => root.querySelector(selector);
  const accept = [...formats].join(',');
  const dialog = document.createElement('dialog');
  dialog.className = 'ref-dialog';
  dialog.innerHTML =
    '<header><strong></strong><button type="button" autofocus>×</button></header><img alt="">';
  document.body.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.onclose = () => dialog.querySelector('img').removeAttribute('src');

  root.classList.add('ref-panel');
  root.innerHTML = `
    <input type="file" id="ref-plan-input" accept="${accept}" hidden>
    <input type="file" id="ref-photo-input" accept="${accept}" multiple hidden>
    <div class="ref-body"></div>`;
  const plan_input = el('#ref-plan-input');
  const photo_input = el('#ref-photo-input');
  const body = el('.ref-body');
  let active = 0,
    busy = false,
    previous = null;
  const choose_plan = () => {
    if (!busy) plan_input.click();
  };
  const choose_photos = () => {
    if (!busy) photo_input.click();
  };

  function preview(data, label) {
    if (!valid_image(data)) return;
    const image = dialog.querySelector('img');
    image.src = data;
    image.alt = label;
    dialog.setAttribute('aria-label', label);
    dialog.querySelector('strong').textContent = label;
    dialog.querySelector('button').setAttribute('aria-label', t('닫기', 'Close', 'Schließen'));
    dialog.showModal();
  }
  function commit(change) {
    api.history();
    change(api.state());
    api.finish();
  }
  async function add(files, is_plan) {
    if (!files.length || busy) return;
    const { plan, underlay, photos } = api.state();
    const available = is_plan ? 1 : max_photos - photos.length;
    const accepted = [];
    let invalid = false;
    busy = true;
    root.setAttribute('aria-busy', 'true');
    try {
      for (const file of Array.from(files).slice(0, available)) {
        try {
          accepted.push(await read_image(file, is_plan));
        } catch {
          invalid = true;
        }
      }
      // Never append to a different project if the user switched mid-decode.
      if (api.state().plan !== plan || api.state().underlay !== underlay || api.state().photos !== photos)
        return;
      if (accepted.length) {
        commit((s) => {
          if (is_plan) {
            const { image, ratio } = accepted[0];
            const w = Math.min(plan.w, plan.d * ratio),
              d = w / ratio;
            s.underlay = {
              image,
              w: tenth(w),
              d: tenth(d),
              x: tenth((plan.w - w) / 2),
              y: tenth((plan.d - d) / 2),
              opacity: 0.72,
            };
            s.show_image = true;
          } else {
            active = photos.length;
            s.photos = [...photos, ...accepted.map((v) => v.image)];
          }
        });
        if (is_plan) api.fit();
      }
      if (invalid)
        api.toast(
          t(
            'JPG, PNG, WebP 이미지를 선택하세요.',
            'Choose a JPG, PNG or WebP image.',
            'JPG, PNG oder WebP wählen.'
          )
        );
      else if (!is_plan && files.length > available)
        api.toast(t('사진은 최대 8장입니다.', 'Up to 8 photos.', 'Höchstens 8 Fotos.'));
    } finally {
      busy = false;
      root.removeAttribute('aria-busy');
    }
  }
  for (const input of [plan_input, photo_input]) {
    input.onchange = () => {
      const files = Array.from(input.files);
      input.value = '';
      add(files, input === plan_input);
    };
  }
  body.ondragover = (e) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    const zone = e.target.closest('[data-drop]');
    body.querySelectorAll('[data-drop]').forEach((node) => node.classList.toggle('ref-over', node === zone));
  };
  function end_drop() {
    body.querySelectorAll('.ref-over').forEach((node) => node.classList.remove('ref-over'));
  }
  body.ondragleave = (e) => {
    if (!body.contains(e.relatedTarget)) end_drop();
  };
  body.ondrop = (e) => {
    e.preventDefault();
    end_drop();
    const zone = e.target.closest('[data-drop]');
    if (zone) add(e.dataTransfer.files, zone.dataset.drop === 'plan');
  };
  const floor_title = () => t('평면도 이미지', 'Floor plan', 'Grundriss');
  const photo_title = (n) => t('참고 사진', 'Reference photo', 'Referenzfoto') + ' ' + (n + 1);
  function sync() {
    const { photos, underlay: p, show_image } = api.state();
    const token = [
      photos.length,
      ...photos,
      p?.image,
      p?.w,
      p?.d,
      p?.x,
      p?.y,
      p?.opacity,
      show_image,
      floor_title(),
      active,
    ];
    if (previous && token.length === previous.length && token.every((v, i) => v === previous[i])) return;
    previous = token;
    active = limit(active, 0, Math.max(0, photos.length - 1));
    const button = (cmd, label, cls = '') =>
      `<button type="button" data-ref="${cmd}" class="${cls}">${label}</button>`;
    const drop = (cmd, label) => button(cmd, `<b>＋ ${label}</b><small>JPG · PNG · WebP</small>`, 'ref-drop');
    const remove = t('삭제', 'Remove', 'Entfernen');
    const field = (name, label) =>
      `<label>${label}<input type="number" step="0.1" data-prop="${name}" value="${tenth(p[name])}"></label>`;
    const opacity = Math.round(p?.opacity * 100);
    body.innerHTML = `
      <div data-drop="plan" class="ref-section">
        <p class="note">${t('이미지는 자동 저장되지 않습니다. 다시 열려면 파일에서 이미지 포함 저장을 선택하세요.', 'Images are temporary. Use File → Save with images to keep them.', 'Bilder sind temporär. Unter Datei → Mit Bildern speichern sichern.')}</p>
        <h3>${floor_title()}</h3>
        ${
          p
            ? `
          <div class="ref-row">
            <button type="button" class="ref-plan" data-ref="zoom-plan"><img alt="${floor_title()}"></button>
            ${button('plan', t('교체', 'Replace', 'Ersetzen'))}${button('clear', remove)}
          </div>
          <div class="ref-row">
            <label class="ref-toggle"><input type="checkbox" data-show ${show_image ? 'checked' : ''}>${t('표시', 'Show', 'Zeigen')}</label>
            <input type="range" min="0" max="100" value="${opacity}" aria-label="${t('불투명도', 'Opacity', 'Deckkraft')}" data-opacity>
            <output>${opacity}%</output>
          </div>
          <div class="ref-fields">${field('w', t('너비 cm', 'Width cm', 'Breite cm'))}${field('x', 'X (cm)')}${field('y', 'Y (cm)')}</div>
          ${button('calibrate', t('두 점으로 축척 맞추기', 'Set scale from two points', 'Mit zwei Punkten skalieren'), 'ref-calibrate')}
        `
            : drop('plan', t('평면도 가져오기', 'Load floor plan', 'Grundriss laden'))
        }
      </div>
      <div data-drop="photos" class="ref-section">
        <h3>${t('참고 사진', 'Room photos', 'Raumfotos')}<span>${photos.length} / ${max_photos}</span></h3>
        ${
          photos.length
            ? `
          <button type="button" data-ref="zoom-photo" class="ref-photo"><img alt="${photo_title(active)}"><span>⤢</span></button>
          <div class="ref-thumbs">${photos.map((_, i) => `<button type="button" data-index="${i}" aria-pressed="${i === active}"><img alt="${photo_title(i)}"></button>`).join('')}</div>
          <div class="ref-row">${photos.length < max_photos ? button('photos', t('사진 추가', 'Add photos', 'Fotos hinzufügen')) : ''}${button('delete', remove)}</div>
        `
            : drop('photos', t('사진 추가', 'Add photos', 'Fotos hinzufügen'))
        }
      </div>`;
    if (p) el('.ref-plan img').src = p.image;
    if (photos.length) el('.ref-photo img').src = photos[active];
    body.querySelectorAll('.ref-thumbs img').forEach((img, i) => {
      img.src = photos[i];
    });
  }
  body.onclick = (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const s = api.state();
    if (btn.dataset.index !== undefined) {
      active = Number(btn.dataset.index);
      sync();
      el(`[data-index="${active}"]`).focus({ preventScroll: true });
      return;
    }
    switch (btn.dataset.ref) {
      case 'plan':
        choose_plan();
        break;
      case 'photos':
        choose_photos();
        break;
      case 'zoom-plan':
        preview(s.underlay.image, floor_title());
        break;
      case 'zoom-photo':
        preview(s.photos[active], photo_title(active));
        break;
      case 'clear':
        commit((state) => {
          state.underlay = null;
        });
        break;
      case 'delete':
        commit((state) => {
          state.photos = s.photos.filter((_, i) => i !== active);
        });
        break;
      case 'calibrate':
        if (!s.show_image)
          commit((state) => {
            state.show_image = true;
          });
        api.calibrate();
        break;
    }
  };
  body.oninput = (e) => {
    if (!e.target.matches('[data-opacity]')) return;
    const p = api.state().underlay,
      before = p.opacity;
    el('output').textContent = e.target.value + '%';
    p.opacity = e.target.valueAsNumber / 100;
    try {
      api.preview();
    } finally {
      p.opacity = before;
    }
  };
  body.onchange = (e) => {
    const field = e.target,
      key = field.dataset.prop;
    if (field.matches('[data-show]'))
      return commit((s) => {
        s.show_image = field.checked;
      });
    if (field.matches('[data-opacity]'))
      return commit((s) => {
        s.underlay.opacity = field.valueAsNumber / 100;
      });
    if (!['x', 'y', 'w'].includes(key)) return;
    const p = api.state().underlay;
    const n = tenth(field.valueAsNumber);
    if (!Number.isFinite(n)) {
      field.value = tenth(p[key]);
      return;
    }
    commit(() => {
      if (key === 'w') {
        const ratio = p.w / p.d;
        p.w = limit(n, Math.max(1, ratio), Math.min(20000, 20000 * ratio));
        p.d = p.w / ratio;
      } else p[key] = limit(n, -20000, 20000);
      field.value = tenth(p[key]);
    });
  };
  sync();
  return { sync, choose_plan, choose_photos };
}
