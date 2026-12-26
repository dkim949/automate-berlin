import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Share geometry and materials within each disposable group.
 * @param {THREE.Group} root Local origin for mesh coordinates.
 * @returns {object} Primitive mesh constructors.
 */
export function make_kit(root) {
  const geometries = new Map(),
    materials = new Map();
  function geometry(id, create) {
    if (!geometries.has(id)) geometries.set(id, create());
    return geometries.get(id);
  }
  function material(color) {
    if (!materials.has(color))
      materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0 }));
    return materials.get(color);
  }
  function tint(hex, amount) {
    const value = parseInt(hex.slice(1), 16);
    const rgb = [16, 8, 0].map((shift) => (value >> shift) & 255);
    return (
      '#' +
      rgb
        .map((c) =>
          Math.round(c + ((amount > 0 ? 255 : 0) - c) * Math.min(1, Math.abs(amount)))
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    );
  }
  function for_parent(parent) {
    function add(mesh, x, y, z) {
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function box(x, y, z, w, h, d, color, radius = 0, rotation = 0) {
      const r = Math.max(0, Math.min(radius, w / 2, h / 2, d / 2));
      const shape =
        r > 0.1
          ? geometry([w, h, d, r].join(','), () => new RoundedBoxGeometry(w, h, d, r >= 4 ? 3 : 1, r))
          : geometry('cube', () => new THREE.BoxGeometry(1, 1, 1));
      const m = add(new THREE.Mesh(shape, material(color)), x, y, z);
      if (r <= 0.1) m.scale.set(w, h, d);
      m.rotation.y = rotation;
      return m;
    }
    function ball(x, y, z, rx, ry, rz, color) {
      const m = add(
        new THREE.Mesh(
          geometry('ball', () => new THREE.SphereGeometry(1, 18, 12)),
          material(color)
        ),
        x,
        y,
        z
      );
      m.scale.set(rx, ry, rz);
      return m;
    }
    function cylinder(x, y, z, top, bottom, h, color) {
      const count = Math.max(top, bottom) > 8 ? 36 : 14;
      const shape = geometry(
        `cyl:${top}:${bottom}:${count}`,
        () => new THREE.CylinderGeometry(top, bottom, 1, count)
      );
      const m = add(new THREE.Mesh(shape, material(color)), x, y, z);
      m.scale.y = h;
      return m;
    }
    function rod(a, b, r, color) {
      const start = new THREE.Vector3(...a),
        end = new THREE.Vector3(...b);
      const delta = end.clone().sub(start);
      const center = end.add(start).multiplyScalar(0.5);
      const m = cylinder(center.x, center.y, center.z, r, r, delta.length(), color);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
      return m;
    }
    return { box, ball, cylinder, rod, tint, for_parent };
  }
  return for_parent(root);
}

/**
 * Build soft furnishings at the origin of the object's rectangular footprint.
 * @param {{type: string, w: number, d: number, h: number, color: string}} o
 * @param {object} kit Primitive constructors bound to this object's group.
 * @returns {void}
 */
export function build_soft(o, kit) {
  const { box, ball, cylinder, rod, tint } = kit;
  const { w, d, h, color } = o;
  const shade = tint(color, -0.115);
  const seam = tint(color, -0.235);
  const face = tint(color, 0.075);
  const light = tint(color, 0.32);
  const wood = '#a36d42';
  const bronze = '#b68b49';
  const iron = '#353438';

  // Positions and sizes below are percentages of each editable dimension.
  const x = w / 100,
    y = h / 100,
    z = d / 100;
  const short = Math.min(x, z);
  function pad(cx, cy, cz, width, height, depth, paint, radius) {
    const rounding = Math.min(radius * short, width * x * 0.49, height * y * 0.49, depth * z * 0.49);
    return box(cx * x, cy * y, cz * z, width * x, height * y, depth * z, paint, rounding);
  }
  function oval(cx, cy, cz, rx, ry, rz, paint) {
    return ball(cx * x, cy * y, cz * z, rx * x, ry * y, rz * z, paint);
  }
  function drum(cy, top, base, height, paint) {
    const mesh = cylinder(w / 2, cy * y, d / 2, top * short, base * short, height * y, paint);
    mesh.scale.x *= x / short;
    mesh.scale.z *= z / short;
    return mesh;
  }
  function strut(ax, ay, az, bx, by, bz, radius, paint) {
    return rod([ax * x, ay * y, az * z], [bx * x, by * y, bz * z], radius * short, paint);
  }
  function feet(inset, top, spread, radius, paint) {
    for (const a of [inset, 100 - inset]) {
      for (const b of [inset, 100 - inset]) {
        const dx = a < 50 ? spread : -spread;
        const dz = b < 50 ? spread : -spread;
        const horizontal = Math.hypot(dx * x, dz * z);
        const lift = (radius * short * horizontal) / Math.hypot(horizontal, top * y - radius * short);
        strut(a, lift / y, b, a + dx, top, b + dz, radius, paint);
      }
    }
  }
  // Limit upholstery rake on unusually narrow or tall user-sized objects.
  const lean = Math.min(1, short / y);

  switch (o.type) {
    case 'sectional': {
      // The western run is 95/195 of the width, the return 95/270 of the depth.
      pad(24.4, 3.5, 50, 44, 7, 96, seam, 1);
      pad(73, 3.5, 17.6, 50, 7, 31, seam, 1);
      pad(24.35, 18, 50, 48.7, 28, 100, shade, 2.8);
      pad(74.35, 18, 17.6, 51.3, 28, 35.2, shade, 2.8);
      pad(5.2, 54, 46, 10.4, 76, 92, color, 3.6);
      pad(44, 54, 3.4, 73, 76, 6.8, color, 2.8);
      for (let i = 0; i < 3; i++) {
        pad(8.2, 70.7, 15.7 + 30.2 * i, 11.6, 58, 30, color, 4.1).rotation.z = 0.085 * lean;
      }
      for (const cx of [30.1, 62.3]) {
        pad(cx, 70.7, 5.7, 32, 58, 8.6, color, 4).rotation.x = -0.088 * lean;
      }
      pad(30.7, 39.5, 22.1, 35.8, 24, 25.8, face, 3.9);
      pad(73.9, 39.5, 22.1, 50.2, 24, 25.8, face, 3.9);
      pad(89.6, 39.5, 5.9, 20.8, 24, 11.8, face, 3.7);
      for (const cz of [49.4, 78]) {
        pad(30.7, 39.5, cz, 35.8, 24, 28.45, face, 3.7);
      }
      pad(24.35, 50, 96.2, 48.7, 59, 7.6, color, 3.2);
      pad(21.8, 80.4, 95, 23, 3.8, 7.5, '#cc8626', 1.4);
      pad(22.5, 83, 95.1, 23, 3, 7.1, '#e4a63c', 1.4);
      pad(21.8, 71, 91.9, 23, 19, 1.1, '#d18b2e', 0.5);
      for (let i = 0; i < 7; i++) {
        strut(12 + i * 3.2, 62, 91.9, 12 + i * 3.2, 57 + (i % 2), 91.6, 0.29, '#f5c162');
      }
      break;
    }
    case 'sofa': {
      feet(7, 15, 1, 2.6, wood);
      pad(50, 25, 50, 98, 26, 98, shade, 6);
      pad(50, 58, 8, 97, 72, 16, color, 5);
      for (const cx of [4.5, 95.5]) {
        pad(cx, 45, 50, 9, 61, 98, color, 7);
      }
      for (const cx of [22.7, 50, 77.3]) {
        pad(cx, 43, 61.5, 27.1, 20, 77, face, 8);
        pad(cx, 70, 19, 27.1, 59, 23, color, 9).rotation.x = -0.12 * lean;
      }
      break;
    }
    case 'rocker': {
      // A curved pair of timber runners supports the black wire cradle.
      const runner = [
        [3, 9],
        [22, 3.5],
        [50, 1.6],
        [78, 3.5],
        [97, 9],
      ];
      for (const cx of [15, 85]) {
        for (let i = 1; i < runner.length; i++) {
          const [az, ay] = runner[i - 1],
            [bz, by] = runner[i];
          strut(cx, ay, az, cx, by, bz, 2.2, wood);
        }
        strut(cx, 4, 21, cx, 38, 65, 1.3, iron);
        strut(cx, 4, 79, cx, 37, 32, 1.3, iron);
        strut(cx, 4, 21, 100 - cx, 36, 34, 1, iron);
        strut(cx, 4, 79, 100 - cx, 36, 62, 1, iron);
      }
      pad(50, 39, 47, 86, 13, 69, shade, 8);
      pad(50, 47, 54, 72, 12, 55, face, 8);
      pad(50, 69, 20, 78, 61, 17, color, 10).rotation.x = -0.22 * lean;
      for (const cx of [9.5, 90.5]) {
        pad(cx, 54, 42, 17, 26, 51, color, 9).rotation.x = 0.18 * lean;
        pad(cx, 80, 19, 14, 33, 24, color, 7).rotation.x = -0.15 * lean;
      }
      break;
    }
    case 'armchair': {
      feet(12, 14, 1, 3.3, wood);
      pad(50, 24, 50, 96, 27, 96, shade, 13);
      pad(50, 57, 14, 88, 85, 24, color, 11).rotation.x = -0.04 * lean;
      for (const cx of [9.5, 90.5]) {
        pad(cx, 44, 51, 19, 60, 84, color, 10);
      }
      pad(50, 43, 59, 64, 21, 78, face, 10);
      pad(50, 74, 24, 64, 44, 13, color, 8).rotation.x = -0.16 * lean;
      const lumbar = pad(39, 67, 38, 34, 30, 16, light, 8);
      lumbar.rotation.x = -0.24 * lean;
      lumbar.rotation.z = 0.13 * lean;
      break;
    }
    case 'chair': {
      feet(7, 53, 12, 3.75, wood);
      pad(50, 52, 50, 90, 11, 86, shade, 9);
      pad(50, 58, 55, 75, 9, 72, face, 7);
      pad(50, 75, 11, 80, 49, 15, color, 8).rotation.x = -0.09 * lean;
      for (const cx of [11, 89]) {
        pad(cx, 73, 39, 14, 38, 60, color, 7).rotation.x = 0.28 * lean;
      }
      break;
    }
    case 'office': {
      for (let i = 0; i < 5; i++) {
        const bearing = (i * 2 * Math.PI) / 5;
        const px = 50 + 43 * Math.sin(bearing),
          pz = 50 + 43 * Math.cos(bearing);
        strut(50, 12, 50, px, 6, pz, 3, iron);
        oval(px, 3, pz, 5.5, 3, 5, '#282a2d');
      }
      drum(19, 6.4, 6.4, 17, iron);
      drum(32, 4, 4, 17, '#b0b4b2');
      pad(50, 40, 50, 70, 7, 66, iron, 5);
      pad(50, 45, 50, 70, 8, 65, color, 6);
      pad(50, 69, 10, 73, 50, 11, iron, 6).rotation.x = -0.08 * lean;
      pad(50, 71, 14, 67, 42, 8, color, 4).rotation.x = -0.08 * lean;
      pad(50, 59, 18, 59, 9, 7, shade, 3);
      pad(50, 95, 12, 40, 10, 14, color, 6);
      for (const cx of [10, 90]) {
        strut(50, 39, 48, cx, 42, 48, 2.9, iron);
        strut(cx, 42, 48, cx, 62, 48, 2.8, iron);
        pad(cx, 63, 49, 11, 4, 38, iron, 3);
      }
      break;
    }
    case 'bed': {
      feet(6, 17, 0, 1.25, iron);
      pad(50, 23, 50, 100, 19, 100, shade, 2.5);
      pad(50, 31, 50, 99.6, 4, 99.6, color, 1.15);
      pad(96.8, 59, 50, 6.4, 79, 99.6, seam, 2.6);
      for (const cz of [25.2, 74.8]) {
        pad(96.1, 63, cz, 6.6, 74, 49.35, tint(color, -0.065), 3.1);
      }
      pad(47.8, 42.6, 50, 92, 23, 97, light, 3.6);
      pad(47.8, 39, 50, 92.4, 1.6, 97.4, face, 0.55);
      pad(35.1, 54, 50, 68.6, 8, 99, color, 3.3);
      pad(63, 58, 50, 12.4, 4.8, 98.6, light, 2.1);
      pad(57.7, 60.2, 50, 1.25, 1.3, 96, face, 0.36);
      for (const cz of [26.5, 73.5]) {
        const pillow = pad(81, 60.7, cz, 21.6, 14.8, 42.5, tint(color, 0.61), 6.2);
        pillow.rotation.z = 0.14 * lean;
      }
      break;
    }
    case 'bench': {
      pad(50, 4, 50, 91, 8, 88, seam, 3);
      pad(50, 42, 50, 99, 77, 99, color, 16);
      pad(50, 80, 50, 98, 3.5, 98, seam, 1);
      pad(50, 90.5, 50, 100, 19, 100, face, 9);
      pad(50, 78, 98, 9, 12, 3, wood, 1);
      break;
    }
    case 'cushion': {
      pad(50, 45, 50, 99, 90, 99, color, 12);
      pad(50, 55, 50, 100, 8, 100, shade, 5);
      pad(50, 81, 50, 92, 36, 92, face, 7);
      drum(98, 3.7, 4.5, 4, seam);
      break;
    }
    case 'floorlamp': {
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3;
        const dx = Math.sin(a),
          dz = Math.cos(a);
        strut(50 + 46 * dx, 0.22, 50 + 46 * dz, 50 + 3 * dx, 79, 50 + 3 * dz, 2.6, '#73432f');
        oval(50 + 46 * dx, 0.6, 50 + 46 * dz, 3, 0.6, 3, iron);
      }
      drum(78, 7, 9, 6, bronze);
      drum(88.5, 39, 40, 22, color);
      drum(78, 40.2, 40.2, 1.2, shade);
      drum(99.25, 39.5, 39.5, 1.5, shade);
      drum(99.7, 36.3, 36.3, 0.55, '#ffe6b4');
      drum(99.91, 17, 17, 0.15, '#fff3cf');
      break;
    }
    case 'round': {
      drum(2, 25.5, 25, 4, seam);
      drum(44, 24, 26, 82, color);
      drum(84, 49.5, 42, 11, shade);
      drum(92.7, 50, 49.5, 7, face);
      drum(96.3, 47, 47, 0.6, seam);
      drum(96.63, 46.5, 46.5, 0.45, color);
      pad(50, 97, 50, 50, 1.2, 38, '#f5ecd4', 3);
      for (let i = 0; i < 5; i++) {
        drum(97.6 + i * 0.5, 17 - i * 3.5, 17 - i * 3.5, 0.6, i % 2 ? '#c39a66' : '#a47d4f');
      }
      break;
    }
    case 'plant': {
      drum(15, 25, 19, 30, '#ddc6a9');
      drum(29, 26, 26, 3, '#ede2d1');
      drum(30.7, 23.8, 23.8, 0.8, '#604333');
      strut(50, 30, 50, 50, 88, 50, 1.55, '#655c35');
      for (let i = 0; i < 10; i++) {
        const a = i * 2.39996;
        const reach = 25 - i * 1.6;
        const px = 50 + reach * Math.sin(a),
          pz = 50 + reach * Math.cos(a);
        const py = 44 + i * 4.8;
        strut(50, py - 12, 50, px, py, pz, 0.9, tint(color, -0.29));
        const leaf = oval(px, py, pz, 10, 2.1, 21 - i * 0.52, tint(color, ((i % 4) - 1.4) * 0.105));
        leaf.rotation.y = a;
        leaf.rotation.x = -(0.3 + i * 0.085) * lean;
      }
      oval(50, 89, 50, 6, 11, 7, face);
      break;
    }
  }
}

/**
 * Add a piece of furniture in its original plan orientation.
 * @param {{type:string, w:number, d:number, h:number, color:string}} o Dimensions in cm, including accessories.
 * @param {object} kit Mesh factories bound to this object's local group.
 */
export function build_hard(o, kit) {
  const { box, ball, rod, cylinder, tint } = kit;
  const { type, color } = o;
  // Coordinates and dimensions below are percentages of each editable axis.
  // The local front is +Z except for appliances facing the kitchen/bath aisle.
  const x = o.w / 100,
    y = o.h / 100,
    z = o.d / 100;
  const unit = Math.min(x, y, z);
  const metal = '#343739';
  const brass = '#c69b58';
  const porcelain = '#fffbf0';
  const steel = '#b6bdbe';
  const shadow = tint(color, -0.34);
  const mid = tint(color, -0.14);
  const light = tint(color, 0.12);

  function panel(cx, cy, cz, width, height, depth, paint, bevel = 0) {
    const w = width * x,
      h = height * y,
      d = depth * z;
    const radius = Math.min(bevel, w * 0.46, h * 0.46, d * 0.46);
    return box(cx * x, cy * y, cz * z, w, h, d, paint, radius);
  }

  function post(cx, cy, cz, top, bottom, height, paint) {
    const radius = Math.min(x, z);
    return cylinder(cx * x, cy * y, cz * z, top * radius, bottom * radius, height * y, paint);
  }

  function bar(ax, ay, az, bx, by, bz, radius, paint) {
    return rod([ax * x, ay * y, az * z], [bx * x, by * y, bz * z], radius * unit, paint);
  }

  function feet(top, radius, paint) {
    for (const cx of [7, 93]) {
      for (const cz of [11, 89]) post(cx, top / 2, cz, radius, radius * 0.72, top, paint);
    }
  }

  function oak_top(top, thickness, count, grain_along_z) {
    const tones = [0.01, -0.045, 0.045, -0.012, 0.064, -0.035];
    const section = 100 / count;
    const cy = top - thickness / 2;
    for (let i = 0; i < count; i++) {
      const center = section * (i + 0.5);
      const paint = tint(color, tones[i % tones.length]);
      if (grain_along_z) panel(center, cy, 50, section, thickness, 100, paint, 0.35);
      else panel(50, cy, center, 100, thickness, section, paint, 0.35);
    }
  }

  switch (type) {
    case 'dining':
      oak_top(100, 6, 6, true);
      for (const cz of [10, 90]) {
        for (const cx of [7, 93]) panel(cx, 48, cz, 4, 92, 3.2, metal, 0.35);
        panel(50, 2, cz, 90, 4, 3.2, metal, 0.4);
      }
      panel(50, 91, 50, 5, 6, 83, metal);
      break;
    case 'desk':
      oak_top(62.5, 3, 5, false);
      for (const cx of [6, 94]) {
        panel(cx, 30, 50, 4.5, 59, 9, metal, 0.8);
        panel(cx, 1, 50, 5.5, 2, 88, metal, 0.65);
        panel(cx, 58.5, 50, 5.5, 2, 86, metal, 0.45);
      }
      panel(50, 56, 32, 87, 5, 5, metal);
      panel(50, 63, 24, 19, 1, 23, metal, 0.55);
      panel(50, 72, 21, 4, 18, 5, '#616263', 0.6);
      panel(50, 86, 23, 49, 28, 5, metal, 0.85);
      panel(50, 86.4, 25.8, 47.2, 25.5, 0.8, '#405763');
      panel(50, 63.5, 64, 34, 2, 24, '#a9aaa5', 0.6);
      for (const cz of [56, 62, 68, 74]) panel(50, 64.8, cz, 32, 0.6, 4.4, porcelain, 0.2);
      ball(76 * x, 62.5 * y, 63 * z, 3.2 * x, 2.4 * y, 9 * z, porcelain);
      break;
    case 'tv':
      panel(50, 54, 50, 100, 92, 18, color, 1.1);
      panel(50, 54.5, 59.4, 98.4, 88.5, 1.4, '#17262e', 0.15);
      panel(50, 43, 37, 52, 48, 9, tint(color, -0.2), 1.1);
      panel(50, 10, 60.5, 3.8, 0.8, 0.9, steel);
      for (const cx of [17, 83]) {
        for (const cz of [6, 94]) {
          const foot = cx + (cz < 50 ? -4 : 4);
          const height = Math.min((3.5 * unit) / y, 3.5);
          bar(cx, 11, 50, foot, height, cz, 3.5, metal);
          panel(foot, height / 2, cz, 3.5, height, 10, metal, 0.25);
        }
      }
      break;
    case 'console':
      feet(17, 4.7, mid);
      panel(50, 20, 50, 99, 6, 98, mid, 0.6);
      panel(50, 97, 50, 100, 6, 100, light, 0.6);
      panel(50, 58.5, 4, 98, 71, 6, shadow);
      for (const cx of [17, 83]) {
        panel(cx, 58.5, 47, 33, 71, 91, mid, 0.3);
        panel(cx, 58.5, 95.5, 32, 68, 6, color, 0.5);
        for (let j = -2; j <= 2; j++) panel(cx + j * 6, 58.5, 99, 0.62, 65, 2, shadow);
      }
      panel(50, 55, 48, 33, 4, 88, color, 0.4);
      panel(50, 63, 62, 24, 12, 55, metal, 0.8);
      panel(57, 63, 90, 4, 2, 1.2, '#759990');
      panel(50, 38, 48, 32, 30, 90, color, 0.5);
      panel(50, 45, 94, 10, 2, 4, brass, 0.4);
      break;
    case 'vanity':
      feet(42, 5.6, mid);
      panel(50, 46, 48, 97, 8, 94, shadow);
      panel(50, 51, 50, 100, 2, 100, light, 0.75);
      for (const cx of [18, 50, 82]) {
        panel(cx, 46, 96, 31.3, 7.3, 5, color, 0.6);
        panel(cx, 46, 99, 9, 0.8, 2, brass, 0.4);
      }
      panel(50, 58, 19, 5, 12, 6, brass, 0.6);
      ball(50 * x, 78 * y, 19 * z, 25 * x, 22 * y, 4.5 * z, brass);
      ball(50 * x, 78 * y, 21.5 * z, 23.5 * x, 20.8 * y, 3.8 * z, '#bcd2d6');
      panel(17, 52.75, 51, 23, 1.5, 43, '#f3eee1', 0.8);
      for (const [cx, cz, height, glass] of [
        [13, 44, 8, '#bd7b60'],
        [21, 58, 6, '#749482'],
      ]) {
        post(cx, 53.5 + height / 2, cz, 7, 7.5, height, glass);
        post(cx, 54.5 + height, cz, 4, 4, 2, brass);
      }
      post(85, 54, 49, 14, 11, 4, '#faf5e8');
      post(85, 56.4, 49, 14, 14, 0.8, '#ba886c');
      break;
    case 'shoes':
      panel(50, 4, 50, 93, 8, 89, mid, 0.5);
      panel(50, 53, 47, 99, 91, 93, shadow, 0.8);
      panel(50, 99, 50, 100, 2, 100, light, 0.6);
      for (const cy of [22.5, 52.5, 82.5]) {
        panel(50, cy, 95, 97, 29, 6, color, 0.7);
        panel(50, cy + 10, 99, 18, 1.4, 2, metal, 0.35);
      }
      break;
    case 'coat':
      post(50, 1.75, 50, 32, 35, 3.5, mid);
      post(50, 50, 50, 4.5, 7, 100, color);
      post(50, 7, 50, 7, 9, 7, brass);
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * i) / 3;
        const cx = 50 + 45 * Math.sin(angle),
          cz = 50 + 45 * Math.cos(angle);
        const cy = 96 - 3.65 * i;
        bar(50, cy - 13, 50, cx, cy, cz, 3.5, color);
        ball(cx * x, cy * y, cz * z, 4 * unit, 4 * unit, 4 * unit, light);
      }
      break;
    case 'rack': {
      for (const cx of [4, 96]) {
        panel(cx, 3.5, 50, 4, 3, 94, mid, 0.65);
        for (const cz of [9, 91]) post(cx, 1, cz, 4, 4, 2, metal);
        panel(cx, 52, 50, 3, 96, 8, color, 0.75);
      }
      bar(4, 97, 50, 96, 97, 50, 3, metal);
      panel(50, 8, 50, 91, 2, 84, light, 0.65);
      const fabrics = [
        light,
        '#a9b29d',
        color,
        '#666c72',
        '#c08b68',
        '#e7d8c2',
        shadow,
        '#83705f',
        '#9aa9ad',
      ];
      fabrics.forEach((fabric, i) => {
        const cx = 14 + i * 9;
        const hem = 15 + ((i * 7) % 21);
        bar(cx, 97, 50, cx, 90, 50, 1.2, brass);
        for (const cz of [10, 90]) bar(cx, 90, 50, cx, 83, cz, 1.8, mid);
        panel(cx, (85 + hem) / 2, 50, 7.8, 85 - hem, 81, fabric, 4.3);
      });
      break;
    }
    case 'nightstand':
      feet(33, 3.5, metal);
      panel(50, 44, 49, 99, 23, 97, shadow, 0.75);
      panel(50, 44, 98, 94, 18, 4, color, 0.4);
      panel(50, 56, 50, 100, 3, 100, light, 0.6);
      post(48, 59, 49, 17, 18, 3, brass);
      post(48, 71, 49, 1.8, 1.8, 23, brass);
      post(48, 90.75, 49, 23, 26, 17.5, '#2c3032');
      post(48, 99.7, 49, 21, 21, 0.4, brass);
      post(48, 99.95, 49, 12, 12, 0.1, '#ffe4b2');
      break;
    case 'wardrobe':
    case 'cabinet': {
      const tall = type === 'wardrobe';
      panel(50, 3, 50, 93, 6, 88, mid, 0.5);
      panel(50, 52, 46.5, 100, 92, 93, mid, 0.85);
      panel(50, 99, 49, 100, 2, 98, light, 0.65);
      for (const cx of [25.25, 74.75]) {
        panel(cx, 52, 95, 49, 91, 5, color, 0.7);
        panel(cx < 50 ? 46 : 54, 50, 98.75, 1.35, tall ? 32 : 20, 2.5, metal, 0.5);
      }
      break;
    }
    case 'island':
      panel(50, 5, 50, 80, 10, 89, '#999895');
      panel(48, 49, 50, 89, 80, 96, '#eae8df', 0.5);
      panel(50, 90.5, 50, 100, 3, 100, color, 0.6);
      for (const cz of [26, 74]) {
        for (const cy of [23, 49, 75]) {
          panel(94, cy, cz, 3.5, 25, 47.5, '#f4f3ec', 0.4);
          panel(96.8, cy + 9, cz, 2.4, 1.7, 30, steel, 0.4);
        }
      }
      for (const [cx, glaze] of [
        [33, '#955f44'],
        [63, '#ccba9a'],
      ]) {
        post(cx, 95.75, 11, 9, 5, 7.5, glaze);
        post(cx, 99.6, 11, 7.6, 7.6, 0.8, tint(glaze, -0.29));
      }
      break;
    case 'fridge':
      panel(55, 2, 50, 85, 4, 92, shadow);
      panel(55, 51, 50, 90, 98, 100, mid, 1.1);
      for (const [cy, height] of [
        [18, 31],
        [67, 65.5],
      ]) {
        panel(7, cy, 50, 8, height, 99.6, color, 1.4);
      }
      panel(1.5, 50, 12, 3, 21, 3.5, steel, 0.65);
      panel(2.6, 93, 52, 0.9, 1.2, 15, '#9d9b94', 0.16);
      break;
    case 'washer': {
      panel(48, 3, 50, 91, 6, 94, metal);
      panel(47, 50, 50, 94, 93, 100, color, 1.3);
      panel(48, 98, 50, 96, 4, 100, light, 0.7);
      panel(95, 86, 50, 3, 17, 98, mid, 0.4);
      panel(97, 86, 64, 2, 8, 34, metal, 0.5);
      panel(98.5, 86, 70, 1, 3, 10, '#718c88', 0.25);
      function face_disk(cx, cy, cz, size, thickness, paint) {
        const radius = size * Math.min(y, z);
        const disk = cylinder(cx * x, cy * y, cz * z, radius, radius, thickness * x, paint);
        disk.rotation.z = -Math.PI / 2;
      }
      face_disk(97.5, 86, 22, 6, 4, steel);
      face_disk(95.5, 44, 50, 34, 4, shadow);
      face_disk(98, 44, 50, 31, 3, steel);
      face_disk(99.5, 44, 50, 26, 1, '#28393d');
      break;
    }
    case 'rug':
      panel(50, 37, 50, 100, 74, 100, color, 0.4);
      panel(50, 82, 50, 97, 16, 97, tint(color, 0.47), 0.18);
      panel(50, 95, 50, 94, 10, 94, color, 0.12);
      break;
    case 'ellipse': {
      const shape = cylinder(50 * x, 50 * y, 50 * z, 50 * x, 50 * x, o.h, color);
      shape.scale.z *= z / x;
      break;
    }
    case 'rectangle':
      panel(50, 50, 50, 100, 100, 100, color, 1);
      break;
  }
}
