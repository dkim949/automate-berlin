import { overlay } from './analysis.js';
import { structure } from './engine/structure.js';
import { art } from './furniture.js';
import { wall_polygon, conflict } from './engine/geometry.js';
import { limit, tenth, rotate } from './project.js';

const points = (polygon) => polygon.map((pt) => pt.join(',')).join(' ');

/** Bind pointer tools to a dimensioned SVG. Geometry is stored in cm.
 * @param {SVGSVGElement} svg Plan surface. @param {object} api Callbacks and shared state.
 * @returns {object} View and tool commands.
 */
function create_plan(svg, api) {
  const s = api.state();
  let zoom = 1,
    scale = 1,
    ox = 0,
    oy = 0,
    px = 0,
    py = 0,
    drag = null,
    anchor = null,
    end = null;
  const pos = (e) => {
    const rect = svg.getBoundingClientRect();
    return [(e.clientX - rect.left - ox) / scale, (e.clientY - rect.top - oy) / scale];
  };
  const clamp_point = ([x, y]) => [limit(tenth(x), 0, s.plan.w), limit(tenth(y), 0, s.plan.d)];
  function snapped(e) {
    const [x, y] = pos(e);
    const step = e.altKey ? 0.1 : s.snap;
    if (s.tool === 'route' || s.tool === 'window') return clamp_point([x, y]);
    if (s.tool !== 'wall') return [x, y];
    const pt = clamp_point([Math.round(x / step) * step, Math.round(y / step) * step]);
    if (anchor && !e.altKey) {
      if (Math.abs(pt[0] - anchor[0]) < 10 / scale) pt[0] = anchor[0];
      if (Math.abs(pt[1] - anchor[1]) < 10 / scale) pt[1] = anchor[1];
    }
    return pt;
  }
  function guide() {
    if (!anchor) return '';
    const [x, y] = anchor,
      [u, v] = end || anchor;
    const length = tenth(Math.hypot(u - x, v - y)),
      mid = (x + u) / 2;
    const mark = (a, b) =>
      `<circle cx="${a}" cy="${b}" r="${4 / scale}" fill="#fff" stroke="#cf601e" stroke-width="${2 / scale}"/>`;
    return `<g pointer-events="none"><path d="M${x} ${y}L${u} ${v}" stroke="#c95828" stroke-width="${s.tool === 'wall' ? 12 : 2 / scale}" stroke-opacity=".85"/>
      ${mark(x, y)}${mark(u, v)}${
        length
          ? `<g transform="translate(${mid} ${(y + v) / 2}) scale(${1 / scale})">
        <rect x="-44" y="-32" width="88" height="22" rx="6" fill="#a94a20"/>
        <text text-anchor="middle" y="-17" font-size="12" fill="white">${length} cm</text></g>`
          : ''
      }</g>`;
  }
  function scaleFor(w, h) {
    const reserve = h < 315 ? Math.min(115, h * 0.46) : 189;
    return zoom * Math.max(0.015, Math.min((w - 92) / s.plan.w, (h - reserve) / s.plan.d));
  }
  function sync() {
    if (s.mode !== 'flat' || !svg.clientWidth) return;
    const { w, d, items, floor } = s.plan;
    const { doors, solid: walls, physical } = structure(s.plan);
    const sw = svg.clientWidth,
      sh = svg.clientHeight;
    scale = scaleFor(sw, sh);
    ox = sw / 2 - (w / 2 - px) * scale;
    oy = (sh - 8) / 2 - (d / 2 - py) * scale;
    const unit = 1 / scale,
      edge = Math.max(9, 4 * unit);
    const def = `<defs>
      <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#495e58" stroke-opacity=".23" stroke-width="${unit * 1.3}"/></pattern>
      <pattern id="timber" width="42" height="252" patternUnits="userSpaceOnUse">
        <rect width="42" height="252" fill="${floor}"/><rect width="21" height="252" fill="#fff" opacity=".08"/>
        <path d="M.6 0V252M21 0V252M0 80H21M21 190H42" stroke="#5b452c" stroke-opacity=".16" stroke-width=".7"/>
        <path d="M4 35L3 143M35 41L36 202M12 234L12 184" stroke="#fff" stroke-opacity=".28" stroke-width=".7"/>
      </pattern>
      <filter id="piece-shadow" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#392614" flood-opacity=".19"/></filter>
    </defs>`;
    const img = s.underlay;
    const image =
      img && s.show_image
        ? `<image id="underlay" href="${img.image}" x="${img.x}" y="${img.y}" width="${img.w}" height="${img.d}" preserveAspectRatio="none" opacity="${img.opacity}"/>`
        : '';
    const walls_svg = walls
      .map(
        (seg) =>
          `<polygon points="${points(wall_polygon(seg))}" data-id="${seg.id}" fill="${seg.id === s.selected ? '#158469' : '#364441'}"/>`
      )
      .join('');
    const layers = items.filter((o) => !o.hidden).sort((a, b) => (b.type === 'rug') - (a.type === 'rug'));
    const furniture = layers
      .map(
        (
          o
        ) => `<g data-id="${o.id}" transform="translate(${o.x} ${o.y}) rotate(${o.a}) scale(${o.flip ? -1 : 1} 1) translate(${-o.w / 2} ${-o.d / 2})">
      <g ${o.type === 'rug' ? '' : 'filter="url(#piece-shadow)"'}>${art(o)}</g></g>`
      )
      .join('');
    const selected = layers.find((o) => o.id === s.selected);
    let box = '';
    if (selected) {
      const o = selected,
        c = conflict(physical, o) ? '#b44b20' : '#08735f',
        half = o.d / 2;
      box = `<g transform="translate(${o.x} ${o.y}) rotate(${o.a})">
        <rect pointer-events="none" x="${-o.w / 2}" y="${-half}" width="${o.w}" height="${o.d}" fill="none" stroke="${c}" stroke-width="${2 * unit}" stroke-dasharray="${o.locked ? '5 3' : 'none'}"/>
        ${
          o.locked
            ? ''
            : `<line y1="${-half}" y2="${-half - unit * 26}" stroke="${c}" stroke-width="${unit * 2}"/>
        <g data-spin="1" transform="translate(0 ${-half - unit * 27}) scale(${unit})" style="cursor:grab"><circle r="11" fill="white" stroke="${c}" stroke-width="1.7"/><path d="M4 -2a5 5 0 1 0 0 5M0 -2H5V-7" fill="none" stroke="${c}" stroke-width="1.8"/></g>`
        }</g>`;
    }
    const dimension = (
      a,
      b,
      n,
      v
    ) => `<g transform="translate(${a} ${b})${v ? ' rotate(-90)' : ''}"><path d="M0 -5V5M0 0H${n * scale}M${n * scale} -5V5" stroke="#68817c"/>
      <rect x="${(n * scale) / 2 - 39}" y="-10" width="78" height="20" rx="7" fill="#eef2ef"/><text x="${(n * scale) / 2}" y="4" text-anchor="middle" font-weight="600" font-size="12" fill="#335b51">${n} cm</text></g>`;
    svg.innerHTML = `${def}<g transform="translate(${ox} ${oy}) scale(${scale})">
      <rect x="${-edge / 2}" y="${-edge / 2}" width="${w + edge}" height="${d + edge}" fill="url(#timber)" stroke="#364441" stroke-width="${edge}"/>
      ${image}${s.grid ? `<rect width="${w}" height="${d}" fill="url(#grid)" pointer-events="none"/>` : ''}
      <g id="walls">${walls_svg}</g><g id="pieces">${furniture}</g>${overlay(s.plan, doors, api.report())}${box}<g id="guide">${guide()}</g></g>
      ${s.dimensions ? dimension(ox, oy - 28, w, false) + dimension(ox - 28, oy + d * scale, d, true) : ''}`;
    svg.style.cursor = drag
      ? 'grabbing'
      : s.tool === 'select'
        ? 'default'
        : s.tool === 'pan'
          ? 'grab'
          : 'crosshair';
    api.zoom_label(Math.round(zoom * 100));
  }
  function clear() {
    anchor = null;
    end = null;
  }
  function fit() {
    zoom = 1;
    px = py = 0;
    clear();
    sync();
  }
  function zoom_by(factor, event) {
    const old = scale,
      pt = event ? pos(event) : null;
    zoom = limit(zoom * factor, 0.45, 10);
    if (pt) {
      const r = svg.getBoundingClientRect();
      const next = scaleFor(r.width, r.height);
      px += (pt[0] - s.plan.w / 2 + px) * (old / next - 1);
      py += (pt[1] - s.plan.d / 2 + py) * (old / next - 1);
    }
    sync();
  }
  function commit_line(e) {
    const pt = snapped(e);
    if (!anchor) {
      anchor = pt;
      end = null;
      sync();
      return;
    }
    const len = Math.hypot(pt[0] - anchor[0], pt[1] - anchor[1]);
    if (len < 1) return;
    end = pt;
    if (s.tool === 'measure') {
      sync();
      anchor = null;
      end = null;
      return;
    }
    const from = anchor;
    clear();
    api.segment(s.tool, from, pt);
    sync();
  }
  // Defer touch taps until release. A second finger can take over a drag or
  // a half-drawn tool without placing a point or committing a furniture edit.
  const fingers = new Map();
  let pinch = null,
    pending = null;
  function pair() {
    const [a, b] = [...fingers.values()];
    return {
      clientX: (a.clientX + b.clientX) / 2,
      clientY: (a.clientY + b.clientY) / 2,
      length: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    };
  }
  function touchStart(e) {
    fingers.set(e.pointerId, e);
    svg.setPointerCapture(e.pointerId);
    if (fingers.size > 1 || pinch) {
      pending = null;
      if (drag?.started) api.finish_edit(true);
      drag = null;
      if (fingers.size === 2) {
        const middle = pair();
        pinch = { zoom, origin: pos(middle), length: middle.length };
      }
      return true;
    }
    if (s.tool !== 'select' && s.tool !== 'pan') {
      pending = e.pointerId;
      return true;
    }
    return false;
  }
  function touchMove(e) {
    if (!fingers.has(e.pointerId)) return false;
    fingers.set(e.pointerId, e);
    if (!pinch) return false;
    if (fingers.size !== 2) return true;
    const middle = pair();
    const rect = svg.getBoundingClientRect();
    zoom = limit((pinch.zoom * middle.length) / pinch.length, 0.45, 10);
    const next = scaleFor(rect.width, rect.height);
    px = s.plan.w / 2 - pinch.origin[0] + (middle.clientX - rect.left - rect.width / 2) / next;
    py = s.plan.d / 2 - pinch.origin[1] + (middle.clientY - rect.top - (rect.height - 8) / 2) / next;
    sync();
    return true;
  }
  function release(e, cancel) {
    if (fingers.delete(e.pointerId)) {
      if (pinch) {
        if (!fingers.size) pinch = null;
        return;
      }
      if (pending === e.pointerId) {
        pending = null;
        if (!cancel) {
          if (s.tool === 'walk') api.walk_at(...pos(e));
          else commit_line(e);
        }
        return;
      }
    }
    if (drag?.ptr === e.pointerId) finish(cancel);
  }
  svg.onpointerdown = (e) => {
    if (e.pointerType === 'touch') {
      e.preventDefault();
      if (touchStart(e)) return;
    }
    if (drag || e.button === 2) return;
    e.preventDefault();
    if (s.tool === 'walk' && e.button === 0) {
      api.walk_at(...pos(e));
      return;
    }
    if (s.tool !== 'select' && s.tool !== 'pan' && e.button === 0) {
      commit_line(e);
      return;
    }
    const spin = e.target.closest('[data-spin]');
    const pick = spin ? s.selected : e.target.closest('[data-id]')?.dataset.id;
    const pan = s.tool === 'pan' || e.button === 1;
    if (!pan) api.select(pick || null);
    const obj = pan ? null : s.plan.items.find((o) => o.id === pick);
    if (!pan && pick && (!obj || obj.locked)) return;

    drag = { ptr: e.pointerId, x: e.clientX, y: e.clientY, px, py, obj: obj && { ...obj }, spin: !!spin };
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = (e) => {
    if (e.pointerType === 'touch' && touchMove(e)) return;
    if (!drag) {
      if (anchor) {
        end = snapped(e);
        svg.querySelector('#guide').innerHTML = guide();
      }
      return;
    }
    if (e.pointerId !== drag.ptr) return;
    const dx = (e.clientX - drag.x) / scale,
      dy = (e.clientY - drag.y) / scale;
    const o = drag.obj;
    if (o) {
      if (!drag.started) {
        if (Math.hypot(dx, dy) * scale < (e.pointerType === 'touch' ? 6 : 2)) return;
        drag.started = true;
        api.start_edit();
      }
      const snap = e.altKey ? 0.1 : s.snap;
      const [x, y] = pos(e),
        step = e.shiftKey ? 1 : 15;
      const delta = drag.spin
        ? { a: rotate(Math.round((90 + (Math.atan2(y - o.y, x - o.x) * 180) / Math.PI) / step) * step) }
        : {
            x: tenth(limit(o.x + Math.round(dx / snap) * snap, 0, s.plan.w)),
            y: tenth(limit(o.y + Math.round(dy / snap) * snap, 0, s.plan.d)),
          };
      api.edit(o.id, delta);
    } else {
      px = drag.px + dx;
      py = drag.py + dy;
    }
    sync();
  };
  function finish(cancel) {
    if (!drag) return;
    const { obj, ptr, started } = drag;
    drag = null;
    if (svg.hasPointerCapture(ptr)) svg.releasePointerCapture(ptr);
    if (obj && started) api.finish_edit(cancel);
    sync();
  }
  svg.onpointerup = (e) => release(e, false);
  svg.onpointercancel = svg.onlostpointercapture = (e) => release(e, true);
  svg.onwheel = (e) => {
    e.preventDefault();
    if (!drag) zoom_by(Math.exp(limit(-e.deltaY * 0.002, -0.5, 0.5)), e);
  };
  svg.ondragover = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };
  svg.ondrop = (e) => {
    e.preventDefault();
    api.drop(e.dataTransfer.getData('text/plain'), clamp_point(pos(e)));
  };
  new ResizeObserver(sync).observe(svg);
  return {
    sync,
    fit,
    zoom: zoom_by,
    clear,
    cancel() {
      fingers.clear();
      pending = pinch = null;
      clear();
      finish(true);
      sync();
    },
  };
}

export { create_plan };
