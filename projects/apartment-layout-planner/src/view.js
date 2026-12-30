import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { build_piece } from './furniture.js';

/** @typedef {{id:string,type:string,x:number,y:number,a:number,w:number,d:number,h:number,color:string,hidden?:boolean,locked?:boolean,flip?:boolean}} Item */
/** @typedef {{x1:number,y1:number,x2:number,y2:number,thickness:number}} Wall */
/** @typedef {{w:number,d:number,h:number,items:Item[],walls:Wall[],floor:string}} Plan */
/** @typedef {{plan:Plan,selected:string|null,mode:'flat'|'orbit'|'walk',walls:'low'|'full'|'none',eye:number,body:number}} ViewState */
/** @typedef {{state:()=>ViewState,select:(id:string|null)=>void,start_edit:()=>void,edit:(id:string,delta:Partial<Item>)=>void,finish_edit:(cancel:boolean)=>void,blocked:(x:number,y:number,r:number)=>boolean,status:(text:string)=>void}} ViewAPI */

const rad = Math.PI / 180;
const clamp = THREE.MathUtils.clamp;
const carpet = (o) => o.type === 'rug' || o.type === 'roundrug';

function discard(group) {
  if (!group) return;
  group.removeFromParent();
  const resources = new Set();
  group.traverse((mesh) => {
    if (mesh.geometry) resources.add(mesh.geometry);
    if (mesh.material) {
      resources.add(mesh.material);
      if (mesh.material.map) resources.add(mesh.material.map);
    }
  });
  for (const asset of resources) asset.dispose();
}

// Seeded grain preserves the same boards when walls are toggled or redrawn.
function floor_finish(plan) {
  const tile = document.createElement('canvas');
  const scale = Math.min(2.5, 2048 / Math.max(plan.w, plan.d));
  tile.width = Math.ceil(plan.w * scale);
  tile.height = Math.ceil(plan.d * scale);
  const c = tile.getContext('2d');
  c.scale(scale, scale);
  let seed = 41;
  const rand = () => (seed = (16807 * seed) % 2147483647) / 2147483647;
  c.fillStyle = plan.floor || '#dcb990';
  c.fillRect(0, 0, plan.w, plan.d);
  for (let z = 0; z < plan.d; z += 17) {
    for (let x = -rand() * 160; x < plan.w; x += 160) {
      c.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(90,60,30,.045)';
      c.fillRect(x, z, 160, 17);
      c.lineWidth = 0.55;
      c.strokeStyle = 'rgba(92,62,30,.2)';
      c.strokeRect(x, z, 160, 17);
      c.lineWidth = 0.35;
      for (let j = 0; j < 10; j++) {
        const a = x + 50 * rand(),
          b = z + 1 + 15 * rand();
        c.beginPath();
        c.moveTo(a, b);
        c.strokeStyle = j % 3 ? 'rgba(80,54,30,.13)' : 'rgba(255,252,238,.32)';
        c.bezierCurveTo(a + 35, b + 1, a + 55, b - 1, a + 75 * rand() + 33, b);
        c.stroke();
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    c.strokeStyle = 'rgba(55,34,13,' + (16 - i) * 0.004 + ')';
    c.lineWidth = 1.3;
    c.strokeRect(i, i, plan.w - 2 * i, plan.d - 2 * i);
  }
  const map = new THREE.CanvasTexture(tile);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.92 });
}

function room_shell(plan, level, walking) {
  const { w, d, h } = plan;
  const group = new THREE.Group();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const colors = new Map();
  function slab(x, y, z, width, height, depth, color, angle = 0) {
    if (!colors.has(color)) colors.set(color, new THREE.MeshStandardMaterial({ color }));
    const block = new THREE.Mesh(cube, colors.get(color));
    block.position.set(x, y, z);
    block.scale.set(width, height, depth);
    block.rotation.y = angle;
    block.receiveShadow = true;
    group.add(block);
    return block;
  }
  slab(w / 2, -7, d / 2, w + 18, 13.8, d + 18, '#c4b8a6');
  const boards = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floor_finish(plan));
  boards.rotation.x = -Math.PI / 2;
  boards.position.set(w / 2, 0, d / 2);
  boards.receiveShadow = true;
  group.add(boards);
  if (walking) slab(w / 2, h + 2, d / 2, w + 20, 4, d + 20, '#fffaf1');
  if (level === 'none') return group;
  const top = level === 'low' ? Math.min(h, 38) : h;
  function wall(x, z, length, t, angle) {
    if (length < 0.1) return;
    const paint = slab(x, top / 2, z, length, top, t, '#f4f0e8', angle);
    paint.castShadow = level === 'low';
    slab(x, 4, z, length, 8, t + 1.6, '#e1dace', angle);
    slab(x, top + 0.25, z, length, 0.5, t, walking ? '#f4f0e8' : '#655f56', angle);
  }
  for (const edge of ['top', 'bottom', 'left', 'right']) {
    const horizontal = edge === 'top' || edge === 'bottom';
    const side = { top: -5, bottom: d + 5, left: -5, right: w + 5 }[edge];
    const openings = (plan.entries || []).filter((o) => o.edge === edge).sort((a, b) => a.offset - b.offset);
    let at = horizontal ? -10 : 0;
    function segment(end) {
      const mid = (at + end) / 2;
      if (horizontal) wall(mid, side, end - at, 10, 0);
      else wall(side, mid, end - at, 10, Math.PI / 2);
    }
    for (const entry of openings) {
      segment(entry.offset);
      at = entry.offset + entry.width;
    }
    segment(horizontal ? w + 10 : d);
  }
  for (const win of plan.windows) {
    const horizontal = ['top', 'bottom'].includes(win.edge);
    const x = horizontal ? win.offset + win.width / 2 : win.edge === 'right' ? w : 0;
    const z = horizontal ? (win.edge === 'bottom' ? d : 0) : win.offset + win.width / 2;
    const sill = Math.min(win.sill, top - 4);
    const height = Math.min(115, top - sill);
    slab(x, sill + height / 2, z, win.width, height, 3, '#9cc9d9', horizontal ? 0 : Math.PI / 2);
  }
  for (const { x1, y1, x2, y2, thickness, leaf } of plan.walls) {
    const dx = x2 - x1,
      dz = y2 - y1;
    if (leaf) {
      const height = Math.min(top, 205);
      slab(
        (x1 + x2) / 2,
        height / 2,
        (y1 + y2) / 2,
        Math.hypot(dx, dz),
        height,
        thickness,
        '#468878',
        -Math.atan2(dz, dx)
      );
      continue;
    }
    wall((x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(dx, dz), thickness || 10, -Math.atan2(dz, dx));
  }
  return group;
}

/**
 * Create a demand-rendered 3D viewport in centimetres.
 * @param {HTMLCanvasElement} canvas The shared orbit and walk viewport.
 * @param {ViewAPI} api The application's live state and edit transaction hooks.
 * @returns {{sync:()=>void,fit:()=>void,turn:(degrees:number)=>void,zoom:(factor:number)=>void,dispose:()=>void}}
 */
export function create_view(canvas, api) {
  const events = new AbortController();
  const listen = (target, name, handler, options = {}) =>
    target.addEventListener(name, handler, { ...options, signal: events.signal });
  const world = new THREE.Scene();
  world.background = new THREE.Color('#eeefeb');
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50000);
  const eye = new THREE.PerspectiveCamera(64, 1, 1.3, 12000);
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  const renderer = gl
    ? new THREE.WebGLRenderer({ canvas, context: gl, antialias: true })
    : software_view(canvas);
  const key = new THREE.DirectionalLight(0xffefd9, 1.68);
  const fill = new THREE.DirectionalLight(0xdeefff, 0.64);
  fill.position.set(-1, 1, -1);
  world.add(key, key.target, fill, new THREE.HemisphereLight(0xfff9f1, 0xe5e2dc, 1.55));
  if (gl) {
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0002;
    key.shadow.normalBias = 0.42;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(20000, 20000),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    ground.position.y = -14.2;
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    world.add(ground);
  }
  const controls = new OrbitControls(camera, canvas);
  controls.minPolarAngle = 0.001;
  controls.maxPolarAngle = Math.PI / 2 - 0.08;
  controls.minZoom = 0.24;
  controls.maxZoom = 18;
  controls.rotateSpeed = 0.64;
  controls.zoomToCursor = true;
  controls.enabled = false;
  controls.addEventListener('change', schedule);
  const instances = new Map();
  const raycaster = new THREE.Raycaster();
  const keys = new Set();
  let mode = 'flat',
    shell,
    signature = '',
    size = '',
    frame = 0,
    last = 0;
  let gesture = null,
    feet = null,
    yaw = 0,
    pitch = 0,
    ring = null,
    disposed = false;
  const walking = () => mode === 'walk';
  const active_camera = () => (walking() ? eye : camera);

  function schedule() {
    if (!disposed && !frame && mode !== 'flat') frame = requestAnimationFrame(draw);
  }
  function shadows() {
    if (gl) renderer.shadowMap.needsUpdate = true;
    schedule();
  }
  function draw(now) {
    frame = 0;
    if (disposed || mode === 'flat' || !canvas.clientWidth || !canvas.clientHeight) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (walking() && feet) {
      if (keys.size) {
        const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
        const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
        const step = (dt * 145) / Math.max(1, Math.hypot(forward, side));
        move_camera(side * step, forward * step);
        schedule();
      }
      eye.position.set(feet.x, api.state().eye || 160, feet.y);
      eye.lookAt(feet.x + Math.sin(yaw), eye.position.y - Math.tan(pitch), feet.y - Math.cos(yaw));
    }
    renderer.render(world, active_camera());
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (mode === 'flat' || !w || !h) return;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    eye.aspect = aspect;
    eye.fov = clamp((2 * Math.atan(1.05 / aspect)) / rad, 56, 86);
    eye.updateProjectionMatrix();
    const { plan, walls } = api.state();
    const a = controls.getAzimuthalAngle(),
      e = controls.getPolarAngle();
    const s = Math.abs(Math.sin(a)),
      c = Math.abs(Math.cos(a));
    const dx = plan.w + 22,
      dz = plan.d + 22;
    const rise =
      walls === 'full'
        ? plan.h
        : Math.min(plan.h, Math.max(90, ...plan.items.filter((o) => !o.hidden).map((o) => o.h)));
    const half =
      0.56 *
      Math.max((dx * c + dz * s) / aspect, (dz * c + dx * s) * Math.cos(e) + (rise + 14) * Math.sin(e));
    camera.top = half;
    camera.bottom = -half;
    camera.right = half * aspect;
    camera.left = -half * aspect;
    camera.updateProjectionMatrix();
    schedule();
  }
  function available(x, y) {
    const { plan, body } = api.state(),
      r = (body || 50) * 0.5;
    return x >= r && x <= plan.w - r && y >= r && y <= plan.d - r && !api.blocked(x, y, r);
  }
  // Sample increasingly fine grids and choose a standing point with a view into the room.
  function find_start() {
    const { plan } = api.state(),
      { w, d } = plan;
    for (const n of [10, 23, 48]) {
      let best = null,
        score = Infinity;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const x = ((i + 0.5) * w) / n,
            y = ((j + 0.5) * d) / n;
          const cost = Math.hypot(x / w - 0.58, y / d - 0.78);
          if (cost < score && available(x, y)) {
            score = cost;
            best = { x, y };
          }
        }
      if (!best) continue;
      const center = Math.atan2(w / 2 - best.x, best.y - d / 2);
      let longest = -1;
      for (let i = 0; i < 24; i++) {
        const heading = center + (Math.PI * i) / 12;
        let free = 0;
        while (
          free < Math.max(w, d) &&
          available(best.x + Math.sin(heading) * free, best.y - Math.cos(heading) * free)
        )
          free += 14;
        const value = free * (0.72 + 0.28 * Math.cos(heading - center));
        if (value > longest) {
          longest = value;
          yaw = heading;
        }
      }
      pitch = 0.32;
      return best;
    }
    api.status('⚠ ↔ ' + api.state().body + ' cm');
    return null;
  }
  function stand_at(x, y) {
    if (!walking() || !available(x, y)) return false;
    feet = { x, y };
    const { plan } = api.state();
    yaw = Math.atan2(plan.w / 2 - x, y - plan.d / 2);
    pitch = 0.26;
    api.status('X ' + Math.round(x) + ' · Y ' + Math.round(y) + ' cm');
    schedule();
    return true;
  }
  function move_camera(side, forward) {
    if (!feet) return;
    const count = Math.max(1, Math.ceil(Math.hypot(side, forward) / 3));
    const dx = (Math.cos(yaw) * side + Math.sin(yaw) * forward) / count;
    const dz = (Math.sin(yaw) * side - Math.cos(yaw) * forward) / count;
    for (let i = 0; i < count; i++) {
      if (available(feet.x + dx, feet.y)) feet.x += dx;
      if (available(feet.x, feet.y + dz)) feet.y += dz;
    }
    api.status('X ' + Math.round(feet.x) + ' · Y ' + Math.round(feet.y) + ' cm');
  }
  function fit() {
    const { plan, walls } = api.state();
    if (walking()) {
      feet = find_start();
      schedule();
      return;
    }
    const a = canvas.clientWidth < canvas.clientHeight ? 0.2 : 0.55;
    const distance = Math.max(1300, Math.hypot(plan.w, plan.d, plan.h) * 2);
    controls.target.set(
      plan.w / 2,
      walls === 'full' ? plan.h * 0.45 : Math.min(plan.h * 0.22, 56),
      plan.d / 2
    );
    camera.position
      .set(Math.sin(a) * 0.64, 0.77, Math.cos(a) * 0.64)
      .multiplyScalar(distance)
      .add(controls.target);
    camera.zoom = 1;
    camera.lookAt(controls.target);
    controls.update();
    resize();
  }
  function zoom(factor) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    if (walking()) move_camera(0, Math.log(factor) * 110);
    else {
      camera.zoom = clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
      camera.updateProjectionMatrix();
      controls.update();
    }
    schedule();
  }
  function turn(degrees) {
    if (walking()) yaw += degrees * rad;
    else {
      camera.position
        .sub(controls.target)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), degrees * rad)
        .add(controls.target);
      controls.update();
      resize();
    }
    schedule();
  }

  function place(group, o) {
    group.rotation.y = -o.a * rad;
    group.scale.x = Math.abs(group.scale.x) * (o.flip ? -1 : 1);
    group.position.set(o.x, 0, o.y);
    group.updateMatrixWorld(true);
  }
  function indicate(id) {
    discard(ring);
    ring = null;
    const instance = instances.get(id);
    if (!instance) return;
    const { group } = instance;
    const o = api.state().plan.items.find((v) => v.id === id);
    ring = new THREE.Group();
    const paint = new THREE.MeshBasicMaterial({ color: '#148166' });
    const cube = new THREE.BoxGeometry(1, 1, 1);
    for (const sign of [-1, 1]) {
      const along = new THREE.Mesh(cube, paint),
        across = new THREE.Mesh(cube, paint);
      along.position.set(0, 0, sign * (o.d / 2 + 1));
      across.position.set(sign * (o.w / 2 + 1), 0, 0);
      along.scale.set(o.w + 3, 1.2, 1.6);
      across.scale.set(1.6, 1.2, o.d + 3);
      ring.add(along, across);
    }
    ring.position.y = carpet(o) ? o.h + 1 : 2.6;
    group.add(ring);
  }
  function sync() {
    if (disposed) return;
    const { plan, mode: next, selected, walls } = api.state();
    const changed = next !== mode;
    if (changed) {
      keys.clear();
      if (gesture) end(null, true);
    }
    mode = next;
    controls.enabled = mode === 'orbit';
    if (mode === 'flat') return;
    const next_size = [plan.w, plan.d, plan.h].join();
    const needs_fit = changed || next_size !== size;
    size = next_size;
    const level = walking() ? 'full' : walls;
    const shell_id = JSON.stringify([
      size,
      level,
      walking(),
      api.walkPlan().walls,
      plan.windows,
      plan.entries,
      plan.floor,
    ]);
    if (shell_id !== signature) {
      signature = shell_id;
      discard(shell);
      shell = room_shell(api.walkPlan(), level, walking());
      world.add(shell);
      const range = Math.hypot(plan.w, plan.d, plan.h) * 0.66 + 50;
      key.target.position.set(plan.w / 2, plan.h * 0.28, plan.d / 2);
      key.position.copy(key.target.position).add(new THREE.Vector3(-0.72, 2.1, 1.1).multiplyScalar(range));
      Object.assign(key.shadow.camera, {
        left: -range,
        right: range,
        top: range,
        bottom: -range,
        near: 1,
        far: range * 5,
      });
      key.shadow.camera.updateProjectionMatrix();
    }
    discard(ring);
    ring = null;
    const visible = new Set();
    const rugs = plan.items.filter((o) => carpet(o) && !o.hidden);
    for (const o of plan.items) {
      if (o.hidden) continue;
      visible.add(o.id);
      const shape = [o.type, o.w, o.d, o.h, o.color].join();
      let entry = instances.get(o.id);
      if (entry?.shape !== shape) {
        discard(entry?.group);
        const group = build_piece(o);
        group.userData.item = o.id;
        group.traverse((mesh) => {
          if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
        });
        world.add(group);
        entry = { shape, group };
        instances.set(o.id, entry);
      }
      place(entry.group, o);
      if (!carpet(o))
        for (const rug of rugs) {
          const a = rug.a * rad,
            x = o.x - rug.x,
            y = o.y - rug.y;
          if (
            Math.abs(x * Math.cos(a) + y * Math.sin(a)) <= rug.w / 2 &&
            Math.abs(y * Math.cos(a) - x * Math.sin(a)) <= rug.d / 2
          )
            entry.group.position.y = Math.max(entry.group.position.y, rug.h + 0.08);
        }
    }
    for (const [id, entry] of instances)
      if (!visible.has(id)) {
        discard(entry.group);
        instances.delete(id);
      }
    indicate(selected);
    if (needs_fit) fit();
    else if (walking() && (!feet || !available(feet.x, feet.y))) feet = find_start();
    resize();
    shadows();
  }

  function ray(x, y) {
    const rect = canvas.getBoundingClientRect();
    const screen = new THREE.Vector2(
      ((x - rect.left) * 2) / rect.width - 1,
      1 - ((y - rect.top) * 2) / rect.height
    );
    active_camera().updateMatrixWorld();
    raycaster.setFromCamera(screen, active_camera());
    return raycaster.ray;
  }
  function begin(e) {
    if (mode === 'flat' || e.button === 1 || e.ctrlKey || e.metaKey || gesture) return;
    canvas.focus({ preventScroll: true });
    world.updateMatrixWorld(true);
    ray(e.clientX, e.clientY);
    const hit = raycaster
      .intersectObjects(world.children, true)
      .find((v) => v.object.isMesh && !v.object.material.transparent);
    let node = hit?.object;
    while (node && !node.userData.item) node = node.parent;
    const item = node && api.state().plan.items.find((o) => o.id === node.userData.item);
    if (!item && api.state().selected) api.select(null);
    if (item) api.select(item.id);
    const editable = item && !item.locked;
    if (!editable && !walking()) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    keys.clear();
    const action = !editable ? 'look' : e.button === 2 || e.shiftKey ? 'turn' : 'move';
    gesture = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw,
      pitch,
      action,
      item: item && { ...item },
      point: hit?.point,
      editing: false,
    };
    canvas.style.cursor = 'grabbing';
  }

  function pointer_move(e) {
    const g = gesture;
    if (!g || g.pointer !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (g.action === 'look') {
      yaw = g.yaw + dx * 0.0046;
      pitch = clamp(g.pitch + dy * 0.0046, -1.34, 1.34);
      schedule();
      return;
    }
    if (!g.editing) {
      if (Math.hypot(dx, dy) < 2) return;
      g.editing = true;
      api.start_edit();
    }
    const o = g.item;
    let delta;
    if (g.action === 'turn') {
      delta = { a: ((Math.round(o.a + (dx - dy * 0.27) * 0.62) % 360) + 360) % 360 };
    } else {
      let x, y;
      if (walking()) {
        // Camera-relative translation stays bounded even for a grab near eye level.
        const depth = Math.hypot(g.point.x - feet.x, g.point.z - feet.y);
        const unit = (2 * Math.tan(eye.fov * rad * 0.5) * Math.max(65, depth)) / canvas.clientHeight;
        x = o.x + (dx * Math.cos(yaw) - dy * Math.sin(yaw)) * unit;
        y = o.y + (dx * Math.sin(yaw) + dy * Math.cos(yaw)) * unit;
      } else {
        const r = ray(e.clientX, e.clientY);
        const p = r.at((g.point.y - r.origin.y) / r.direction.y, new THREE.Vector3());
        x = o.x + p.x - g.point.x;
        y = o.y + p.z - g.point.z;
      }
      const { plan } = api.state();
      delta = { x: clamp(Math.round(x), 0, plan.w), y: clamp(Math.round(y), 0, plan.d) };
    }
    api.edit(o.id, delta);
    const entry = instances.get(o.id);
    if (!entry) return;
    const current = api.state().plan.items.find((v) => v.id === o.id);
    const altitude = entry.group.position.y;
    place(entry.group, current || { ...o, ...delta });
    entry.group.position.y = altitude;
    shadows();
  }
  function end(e, cancel = false) {
    const g = gesture;
    if (!g || (e && g.pointer !== e.pointerId)) return;
    gesture = null;
    canvas.style.cursor = '';
    if (canvas.hasPointerCapture(g.pointer)) canvas.releasePointerCapture(g.pointer);
    if (g.editing) api.finish_edit(cancel);
  }
  function key_down(e) {
    if (
      mode === 'flat' ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest?.('input,textarea,select,[contenteditable=true]') ||
      document.querySelector('dialog[open]')
    )
      return;
    if (gesture && e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      end(null, true);
      return;
    }
    if (!walking() || gesture || !['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
    schedule();
  }
  const stop = () => {
    keys.clear();
    end(null, true);
  };
  listen(window, 'blur', stop);
  listen(window, 'keydown', key_down, { capture: true });
  listen(window, 'keyup', (e) => keys.delete(e.code));
  listen(canvas, 'contextmenu', (e) => e.preventDefault());
  listen(canvas, 'pointerdown', begin, { capture: true });
  listen(canvas, 'pointermove', pointer_move);
  listen(canvas, 'pointerup', (e) => end(e));
  listen(canvas, 'pointercancel', (e) => end(e, true));
  listen(canvas, 'lostpointercapture', (e) => end(e, true));
  listen(
    canvas,
    'wheel',
    (e) => {
      if (!walking()) return;
      e.preventDefault();
      if (gesture) return;
      move_camera(0, -clamp(e.deltaY * 0.28, -42, 42));
      schedule();
    },
    { passive: false }
  );
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  function dispose() {
    stop();
    disposed = true;
    events.abort();
    observer.disconnect();
    controls.dispose();
    cancelAnimationFrame(frame);
    discard(world);
    instances.clear();
    key.shadow.dispose();
    renderer.dispose?.();
  }
  sync();
  return { sync, fit, zoom, turn, stand_at, dispose };
}

/**
 * Draw either planner camera on machines without a WebGL context.
 * @param {HTMLCanvasElement} canvas The shared model viewport.
 * @returns {{setSize: Function, render: Function}} Minimal renderer interface.
 */
function software_view(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const meshes = new WeakMap(),
    textures = new WeakMap(),
    extents = new WeakMap();
  const transform = new THREE.Matrix4(),
    proj = new THREE.Matrix4();
  const lamp = new THREE.Vector3(-0.25, 0.84, 0.48).normalize();
  let pixels,
    rgba,
    depth,
    css_w,
    css_h,
    perspective = false,
    near,
    far;
  const stride = 6;
  const corners = new Int32Array(4),
    indices = new Int32Array(3);

  function set_size(w, h) {
    css_w = w;
    css_h = h;
    const ratio = perspective
      ? Math.min(1, Math.sqrt(510000 / (w * h)))
      : Math.min(1.45, Math.sqrt(1500000 / (w * h)));
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    pixels = ctx.createImageData(canvas.width, canvas.height);
    rgba = pixels.data;
    depth = new Float32Array(canvas.width * canvas.height);
  }
  function texture_data(texture) {
    const src = texture?.image;
    if (!src?.getContext) return null;
    if (!textures.has(src)) textures.set(src, src.getContext('2d').getImageData(0, 0, src.width, src.height));
    return textures.get(src);
  }
  function attributes(mesh) {
    if (meshes.has(mesh)) return meshes.get(mesh);
    const geo = mesh.geometry,
      count = geo.attributes.position.count;
    const mat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const normal = new THREE.Vector3(),
      light = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      normal.fromBufferAttribute(geo.attributes.normal, i).applyNormalMatrix(mat);
      light[i] = 0.76 + 0.11 * normal.y + 0.2 * Math.max(0, normal.dot(lamp));
    }
    // Two extra vertices hold the intersections of a triangle and the near plane.
    const data = { light, coords: new Float64Array((count + 2) * stride), rgb: mesh.material.color.getHex() };
    meshes.set(mesh, data);
    return data;
  }
  // Reject whole meshes outside the view before shading their rounded edges.
  function outside(geo, m) {
    let b = extents.get(geo);
    if (!b) {
      const p = geo.attributes.position.array;
      b = [0, 0, 0];
      for (let i = 0; i < p.length; i += 3) {
        b[0] = Math.max(b[0], Math.abs(p[i]));
        b[1] = Math.max(b[1], Math.abs(p[i + 1]));
        b[2] = Math.max(b[2], Math.abs(p[i + 2]));
      }
      extents.set(geo, b);
    }
    const reach = Math.abs(m[3]) * b[0] + Math.abs(m[7]) * b[1] + Math.abs(m[11]) * b[2];
    if (m[15] + reach < near || m[15] - reach > far) return true;
    for (let axis = 0; axis < 2; axis++) {
      const sign = m[axis + 12] > 0 ? -1 : 1;
      if (
        m[15] +
          sign * m[axis + 12] +
          Math.abs(m[3] + sign * m[axis]) * b[0] +
          Math.abs(m[7] + sign * m[axis + 4]) * b[1] +
          Math.abs(m[11] + sign * m[axis + 8]) * b[2] <
        0
      )
        return true;
    }
    return false;
  }
  // Each projected vertex stores screen X,Y, depth, reciprocal W, and UV or light over W.
  function triangle(c, i, j, k, tex, rgb) {
    const ax = c[i],
      ay = c[i + 1],
      az = c[i + 2],
      bx = c[j],
      by = c[j + 1],
      bz = c[j + 2],
      cx = c[k],
      cy = c[k + 1],
      cz = c[k + 2];
    const w = canvas.width,
      h = canvas.height;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
      x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))),
      y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    if (x1 < x0 || y1 < y0) return;
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 0.008) return;
    const ux = (cy - ay) / area,
      uy = (ax - cx) / area,
      vx = (ay - by) / area,
      vy = (bx - ax) / area;
    const red = rgb >> 16,
      green = (rgb >> 8) & 255,
      blue = rgb & 255;
    const ia = c[i + 4],
      ib = c[j + 4],
      ic = c[k + 4],
      ta = c[i + 5],
      tb = c[j + 5],
      tc = c[k + 5];
    for (let y = y0; y <= y1; y++) {
      let u = (x0 + 0.5 - ax) * ux + (y + 0.5 - ay) * uy,
        v = (x0 + 0.5 - ax) * vx + (y + 0.5 - ay) * vy;
      for (let x = x0; x <= x1; x++, u += ux, v += vx) {
        if (u < -0.000001 || v < -0.000001 || u + v > 1.000001) continue;
        const a = 1 - u - v,
          z = a * az + u * bz + v * cz,
          p = y * w + x;
        if (z >= depth[p] || (perspective && z > -1 / far)) continue;
        depth[p] = z;
        const correction = perspective ? -1 / z : 1;
        if (tex) {
          const sx = Math.max(
            0,
            Math.min(tex.width - 1, Math.floor((a * ia + u * ib + v * ic) * correction * (tex.width - 1)))
          );
          const sy = Math.max(
            0,
            Math.min(
              tex.height - 1,
              Math.floor((1 - (a * ta + u * tb + v * tc) * correction) * (tex.height - 1))
            )
          );
          const t = 4 * (sy * tex.width + sx);
          rgba[p * 4] = tex.data[t];
          rgba[p * 4 + 1] = tex.data[t + 1];
          rgba[p * 4 + 2] = tex.data[t + 2];
        } else {
          const shade = (a * ia + u * ib + v * ic) * correction;
          rgba[p * 4] = red * shade;
          rgba[p * 4 + 1] = green * shade;
          rgba[p * 4 + 2] = blue * shade;
        }
      }
    }
  }
  function paint_mesh(mesh) {
    if (!mesh.isMesh || mesh.material.transparent) return;
    const geo = mesh.geometry,
      verts = geo.attributes.position.array,
      idx = geo.index?.array;
    const m = transform.multiplyMatrices(proj, mesh.matrixWorld).elements;
    if (perspective && outside(geo, m)) return;
    const { light, coords: c, rgb } = attributes(mesh);
    const uv = geo.attributes.uv?.array,
      tex = texture_data(mesh.material.map);
    const hw = canvas.width / 2,
      hh = canvas.height / 2,
      count = verts.length / 3;
    for (let n = 0; n < count; n++) {
      const p = n * 3,
        i = n * stride,
        x = verts[p],
        y = verts[p + 1],
        z = verts[p + 2];
      const w = perspective ? m[3] * x + m[7] * y + m[11] * z + m[15] : 1;
      // Retain homogeneous screen coordinates for edges passing through the camera.
      const sx = (w + m[0] * x + m[4] * y + m[8] * z + m[12]) * hw,
        sy = (w - m[1] * x - m[5] * y - m[9] * z - m[13]) * hh;
      const q = perspective && w >= near ? 1 / w : 1;
      c[i] = sx * q;
      c[i + 1] = sy * q;
      c[i + 2] = perspective ? -q : m[2] * x + m[6] * y + m[10] * z + m[14];
      c[i + 3] = w;
      c[i + 4] = (tex ? uv[n * 2] : light[n]) * q;
      c[i + 5] = tex ? uv[n * 2 + 1] * q : 0;
    }
    const size = idx ? idx.length : count;
    for (let n = 0; n < size; n += 3) {
      const i = (idx ? idx[n] : n) * stride,
        j = (idx ? idx[n + 1] : n + 1) * stride,
        k = (idx ? idx[n + 2] : n + 2) * stride;
      if (!perspective || (c[i + 3] >= near && c[j + 3] >= near && c[k + 3] >= near)) {
        triangle(c, i, j, k, tex, rgb);
        continue;
      }
      if (c[i + 3] < near && c[j + 3] < near && c[k + 3] < near) continue;
      // Clip crossing triangles before perspective division. The result has 3 or 4 vertices.
      indices[0] = i;
      indices[1] = j;
      indices[2] = k;
      let length = 0,
        next = count * stride;
      for (let edge = 0; edge < 3; edge++) {
        const a = indices[edge],
          b = indices[(edge + 1) % 3];
        const inside_a = c[a + 3] >= near,
          inside_b = c[b + 3] >= near;
        if (inside_a) corners[length++] = a;
        if (inside_a === inside_b) continue;
        const front = inside_a ? a : b,
          back = inside_a ? b : a;
        const fw = c[front + 3],
          bw = c[back + 3],
          t = (near - bw) / (fw - bw);
        const ca = (1 - t) / near,
          cb = (fw * t) / near;
        c[next] = c[back] * ca + c[front] * cb;
        c[next + 1] = c[back + 1] * ca + c[front + 1] * cb;
        c[next + 2] = -1 / near;
        c[next + 3] = near;
        c[next + 4] = c[back + 4] * ca + c[front + 4] * cb;
        c[next + 5] = c[back + 5] * ca + c[front + 5] * cb;
        corners[length++] = next;
        next += stride;
      }
      triangle(c, corners[0], corners[1], corners[2], tex, rgb);
      if (length === 4) triangle(c, corners[0], corners[2], corners[3], tex, rgb);
    }
  }
  return {
    setSize: set_size,
    render(world, camera) {
      if (perspective !== !!camera.isPerspectiveCamera) {
        perspective = !!camera.isPerspectiveCamera;
        set_size(css_w, css_h);
      }
      near = camera.near;
      far = camera.far;
      camera.updateMatrixWorld();
      world.updateMatrixWorld();
      proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      depth.fill(Infinity);
      new Uint32Array(rgba.buffer).fill(0xffebefee);
      world.traverseVisible(paint_mesh);
      ctx.putImageData(pixels, 0, 0);
    },
  };
}
