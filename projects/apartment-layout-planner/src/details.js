import * as THREE from 'three';

/**
 * Draw an oak counter stool in the object's local centimetre coordinates.
 * @param {{w:number, d:number, h:number, color:string}} o Stool dimensions and seat colour.
 * @param {object} kit Mesh factories for this stool.
 * @returns {void}
 */
export function build_stool(o, kit) {
  const { w, d, h, color = '#c99058' } = o;
  const { cylinder, rod, box, tint } = kit;
  const iron = '#393937',
    brass = '#bd9256';
  const unit = Math.min(w, d, h);
  function disk(y0, y1, top, base, paint) {
    const mesh = cylinder(w / 2, ((y0 + y1) * h) / 2, d / 2, top * unit, base * unit, (y1 - y0) * h, paint);
    mesh.scale.x = w / unit;
    mesh.scale.z = d / unit;
  }

  // Underside mounting plate, turned oak edge and a bevel around the seat.
  disk(0.903, 0.944, 0.385, 0.353, iron);
  disk(0.942, 0.965, 0.5, 0.452, tint(color, -0.25));
  disk(0.965, 0.988, 0.5, 0.5, tint(color, -0.11));
  disk(0.988, 0.999, 0.477, 0.5, color);
  for (const offset of [-0.22, 0.06, 0.287]) {
    const chord = 2 * Math.sqrt(0.474 ** 2 - offset ** 2);
    box(w * (0.5 + offset), 0.999 * h, d / 2, 0.005 * w, 0.002 * h, d * chord, tint(color, -0.115));
  }

  // Rails meet each splayed leg at the same height, even after resizing.
  const joints = [];
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const x = w * (0.5 + sx * 0.318),
      z = d * (0.5 + sz * 0.318);
    const dx = -sx * 0.11 * w,
      dz = -sz * 0.11 * d,
      dy = 0.91 * h;
    const leg = cylinder(
      x + dx / 2,
      0.478 * h,
      z + dz / 2,
      0.035 * unit,
      0.021 * unit,
      Math.hypot(dx, dy, dz),
      iron
    );
    leg.rotation.x = Math.atan2(dz, dy);
    leg.rotation.z = Math.atan2(-dx, Math.hypot(dy, dz));
    cylinder(x, 0.014 * h, z, 0.023 * unit, 0.023 * unit, 0.028 * h, brass);
    const t = (0.31 - 0.023) / 0.91;
    joints.push([x + t * dx, 0.31 * h, z + t * dz]);
  }
  for (let i = 0; i < 4; i++) rod(joints[i], joints[(i + 1) % 4], 0.019 * unit, brass);
}

/**
 * Return the plan-view seat with the same three stave joints as the 3D stool.
 * @param {number} w Width in centimetres.
 * @param {number} d Depth in centimetres.
 * @param {string} color Seat colour.
 * @returns {string} SVG fragment in the item's local frame.
 */
export function stool_svg(w, d, color = '#c99058') {
  return `<g transform="scale(${w / 100} ${d / 100})">
        <circle cx="50" cy="50" r="48.5" fill="${color}" stroke="#554231" stroke-width="3"/>
        <circle cx="50" cy="50" r="45" fill="none" stroke="#fff1d2" stroke-opacity=".52" stroke-width="2.5"/>
        <path d="M28 11V89 M56 6V94 M78.7 16V84" fill="none" stroke="#623c21" stroke-opacity=".38" stroke-width="1.7"/>
        <path d="M17 25Q21 39 17 64 M35 20Q43 35 37 79 M51 52Q49 70 50 86 M65 15Q61 34 66 44T68 84 M85 33V59"
            fill="none" stroke="#ffedc5" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".44"/>
    </g>`;
}

/**
 * Draw a spindle frame with a padded seat, facing local positive Z.
 * @param {{w:number,d:number,h:number,color:string}} o Dimensions in cm and wood colour.
 * @param {object} kit Mesh factories in the chair's frame.
 * @returns {void}
 */
export function build_wood_armchair(o, kit) {
  const { w, d, h, color = '#a43729' } = o;
  const { box, rod, cylinder, tint } = kit;
  const sx = w / 69,
    sy = h / 84,
    sz = d / 70,
    unit = Math.min(sx, sy, sz);
  const shade = tint(color, -0.13),
    light = tint(color, 0.055);
  const point = (x, y, z) => [x * sx, y * sy, z * sz];
  function board(x, y, z, a, b, c, finish, r) {
    return box(...point(x, y, z), a * sx, b * sy, c * sz, finish, r * unit);
  }
  function spindle(a, b, r, finish = color) {
    return rod(point(...a), point(...b), unit * r, finish);
  }
  function leg(x, z, bx, bz) {
    const dx = (bx - x) * sx,
      dz = (bz - z) * sz,
      dy = 28.3 * sy;
    const post = cylinder(
      ...point((bx + x) / 2, 15.65, (bz + z) / 2),
      1.94 * unit,
      1.42 * unit,
      Math.hypot(dx, dy, dz),
      shade
    );
    post.rotation.x = Math.atan2(dz, dy);
    post.rotation.z = Math.atan2(-dx, Math.hypot(dy, dz));
    cylinder(...point(x, 0.86, z), 1.41 * unit, 1.34 * unit, 1.72 * sy, shade);
  }
  // The stretcher lies 8 cm above the floor.
  for (const sign of [-1, 1]) {
    const foot = 34.5 + sign * 29.8,
      joint = 34.5 + sign * 28.3;
    leg(foot, 5.5, joint, 17.1);
    leg(foot, 66.1, joint, 61.1);
    const at_rail = 34.5 + sign * 29.33;
    spindle([at_rail, 9.3, 9], [at_rail, 9.3, 64.6], 1.3, shade);
    board(joint, 27.3, 39, 4, 5.5, 49, shade, 0.7);
  }
  spindle([5.17, 9.3, 38], [63.83, 9.3, 38], 1.3, shade);
  board(34.5, 28.6, 39.8, 61.5, 3.8, 56.5, shade, 0.95);
  board(34.5, 30.2, 39, 66.5, 3.1, 60, color, 1.43);

  // In plan, the laminated crest sweeps gently forwards at both ends.
  const top_z = (x) => 1.5 + 5.9 * ((x - 34.5) / 31) ** 2;
  const base_z = (x) => 11.8 + 2.7 * ((x - 34.5) / 31) ** 2;
  const n = 11;
  for (let i = 0; i < n; i++) {
    const x = 34.5 + (i - 5) * 5.15;
    spindle([x, 31, base_z(x)], [x, 79.7, top_z(x)], 0.86);
  }
  for (let i = 0; i < 13; i++) {
    const x0 = 2 + 5 * i,
      x1 = x0 + 5,
      z0 = top_z(x0),
      z1 = top_z(x1);
    const rail = box(
      ...point(x0 + 2.5, 80.8, (z0 + z1) / 2),
      Math.hypot(5 * sx, (z1 - z0) * sz) + 0.56 * unit,
      6.4 * sy,
      2.96 * unit,
      color,
      0.46 * unit
    );
    rail.rotation.y = -Math.atan2((z1 - z0) * sz, 5 * sx);
  }
  for (const x of [3.7, 65.3]) {
    spindle([x, 30.5, base_z(x)], [x, 82, top_z(x)], 1.92);
    const at_arm = base_z(x) + (top_z(x) - base_z(x)) * 0.49;
    // The narrow arm rails are supported by an open row of turned balusters.
    for (const z of [19.8, 28.1, 36.4, 44.7, 53]) {
      spindle([x, 31, z], [x, 55.5, z], 0.84);
    }
    spindle([x, 30.6, 61.5], [x, 55.9, 61.5], 1.54);
    const arm_x = x < 34.5 ? 3.1 : 65.9;
    board(arm_x, 55.5, (at_arm + 65.5) / 2, 6.2, 3, 65.5 - at_arm, light, 1.44);
  }
  // Rounded cushion with thin welt cords around the seat.
  board(34.5, 37.25, 42.5, 58, 11.5, 55, '#bdb5a9', 3.65);
  for (const y of [34.25, 40.5]) {
    spindle([9.1, y, 69.8], [59.9, y, 69.8], 0.145, '#a69d90');
    for (const x of [5.66, 63.34]) {
      spindle([x, y, 18.6], [x, y, 66.4], 0.145, '#a69d90');
    }
  }
}

/**
 * Draw a top-down armchair with an open, arched wooden spindle back.
 * @param {number} w Width in cm.
 * @param {number} d Depth in cm.
 * @param {string} color Frame finish.
 * @returns {string} SVG fragment in the chair's local frame.
 */
export function wood_armchair_svg(w, d, color = '#a43729') {
  const spindles = Array.from({ length: 11 }, (_, i) => {
    const x = 34.5 + (i - 5) * 5.15,
      t = ((x - 34.5) / 31) ** 2;
    return `M${x} ${1.5 + 5.9 * t}V${12.4 + 2.7 * t}`;
  }).join('');
  const arms = [0.44, 63.24]
    .map(
      (x) =>
        `<g transform="translate(${x} 0)">
            <path d="M2.64 6.7V14 M2.64 60V66" stroke="${color}" stroke-width="3.3" stroke-linecap="round"/>
            <rect y="10.1" width="5.32" height="55.4" rx="1.7" fill="${color}" stroke="#4d160e" stroke-opacity=".62" stroke-width=".8"/>
            <path d="M1.3 63V12" stroke="#fff1d8" stroke-opacity=".28" stroke-width=".7"/>
        </g>`
    )
    .join('');
  return `<g transform="scale(${w / 69} ${d / 70})">
        <path d="${spindles}" stroke="${color}" stroke-width="1.8"/>
        <rect x="1.25" y="10.2" width="66.5" height="58.8" rx="4" fill="${color}" stroke="#47150f" stroke-opacity=".5" stroke-width=".6"/>
        <path d="M3.3 7.5Q34.5 -4.4 65.7 7.5" stroke="${color}" stroke-width="3.3" stroke-linecap="round" fill="none"/>
        <path d="M4.6 6.5Q34.5 -4.7 64.4 6.5" stroke="#ffe2c8" stroke-opacity=".35" stroke-width=".65" fill="none"/>
        <rect x="5.5" y="15" width="58" height="54.55" rx="4" fill="#bcb4a8" stroke="#7f766c" stroke-width=".78"/>
        <rect x="6.9" y="16.4" width="55.2" height="51.6" rx="3.4" fill="#c9c1b6" stroke="#ede8df" stroke-width=".7"/>
        <rect x="8" y="17.5" width="53" height="49.4" rx="3.1" fill="none" stroke="#948a7c" opacity=".75" stroke-dasharray=".8 .65" stroke-width=".42"/>
        ${arms}
    </g>`;
}

/**
 * Draw an open shelf or a low divider in the editable local box. Positive Z is the front.
 * @param {{type:string,w:number,d:number,h:number,color:string}} o Dimensions in cm.
 * @param {object} kit Mesh factories.
 * @returns {void}
 */
export function build_divider(o, kit) {
  const bamboo = o.type === 'divider';
  const { box, tint } = kit;
  const wood = o.color || (bamboo ? '#dec597' : '#c8a47a');
  const sx = o.w / (bamboo ? 95 : 80);
  const sy = o.h / (bamboo ? 71 : 52);
  const sz = o.d / (bamboo ? 30 : 31);
  const unit = Math.min(sx, sy, sz);
  const edge = tint(wood, -0.105);
  function board(x0, x1, y0, y1, z0, z1, paint = wood, round = 0.15) {
    return box(
      ((x0 + x1) * sx) / 2,
      ((y0 + y1) * sy) / 2,
      ((z0 + z1) * sz) / 2,
      (x1 - x0) * sx,
      (y1 - y0) * sy,
      (z1 - z0) * sz,
      paint,
      round * unit
    );
  }
  // Fine seams on the working surface keep the grain visible at eye level.
  function grain(x0, x1, top, z0, z1) {
    const n = bamboo ? 11 : 7;
    for (let i = 1; i < n; i++) {
      const z = z0 + ((z1 - z0) * i) / n;
      const start = x0 + 1 + ((i * 17) % 19);
      const end = x1 - 1 - ((i * 11) % 21);
      board(start, end, top - 0.018, top, z - 0.042, z + 0.042, tint(wood, i % 3 ? -0.065 : 0.105), 0);
    }
  }
  if (bamboo) {
    const metal = wood.toLowerCase() === '#30312f' ? '#232424' : '#f7f6f0';
    const panel = tint(wood, -0.045);
    for (const y of [10, 46.15, 68.8]) {
      const hi = y + 1.15;
      board(1.35, 93.65, y, hi, 1.35, 28.65, wood, 0.56);
      grain(1.35, 93.65, hi + 0.012, 1.35, 28.65);
    }
    // The two partial backboards are on opposite sides of the unit.
    for (const [x0, lo, hi] of [
      [15, 11.15, 46.15],
      [54, 47.3, 68.8],
    ]) {
      board(x0, x0 + 26, lo, hi, 1.7, 3.05, panel, 0.2);
      for (const k of [3, 8, 14, 21]) {
        board(x0 + k, x0 + k + 0.075, lo + 0.45, hi - 0.45, 3.045, 3.065, edge, 0);
      }
    }
    // Slender, flat uprights have diagonally oriented cross sections.
    const leg_angle = Math.atan2(sz, sx);
    const span = (3.55 * Math.hypot(sx, sz)) / Math.SQRT2;
    const gauge = 1.1 * Math.min(sx, sz);
    const inset_x = (span * Math.cos(leg_angle) + gauge * Math.sin(leg_angle)) / 2;
    const inset_z = (span * Math.sin(leg_angle) + gauge * Math.cos(leg_angle)) / 2;
    for (const ix of [-1, 1])
      for (const iz of [-1, 1]) {
        const x = ix < 0 ? inset_x : o.w - inset_x;
        const z = iz < 0 ? inset_z : o.d - inset_z;
        box(x, o.h / 2, z, span, o.h, gauge, metal, 0.26 * unit, ix * iz * leg_angle);
      }
  } else {
    // Left bay opens to the end. Right bay has a short upper shelf.
    board(0, 80, 50.5, 51.988, 0, 31, wood, 0.17);
    grain(0, 80, 52, 0, 31);
    board(0, 78.5, 16.5, 18, 0, 31);
    board(25.5, 78.5, 38.5, 40, 0, 31);
    board(0, 1.5, 0, 16.5, 0, 31, edge);
    board(78.5, 80, 0, 50.5, 0, 31, wood);
    board(24, 25.5, 18, 50.5, 0, 31, wood);
    board(14, 24, 18, 50.5, 14.75, 16.25, edge);
    board(1.5, 78.5, 7, 16.5, 14.75, 16.25, edge);
    for (const x of [24, 78.5]) {
      for (const z of [0, 30.96]) {
        board(x + 0.2, x + 1.3, 18.18, 18.3, z, z + 0.04, tint(wood, -0.19), 0);
      }
    }
  }
}

/**
 * Plan view of the top and the supporting frame in the same orientation.
 * @param {{type:string,w:number,d:number,color:string}} o Furniture entry.
 * @returns {string} SVG fragment, without the outer SVG element.
 */
export function divider_svg(o) {
  const bamboo = o.type === 'divider';
  const paint = o.color || (bamboo ? '#dec597' : '#c8a47a');
  const black = paint.toLowerCase() === '#30312f';
  const ink = black ? '#e5e5e2' : '#65482e';
  const metal = black ? '#28282a' : '#fffefa';
  const w = bamboo ? 95 : 80,
    d = bamboo ? 30 : 31;
  const border = bamboo ? 1.35 : 0.48;
  let marks = '';
  if (bamboo) {
    for (const x of [2.15, 92.85])
      for (const y of [2.15, 27.85]) {
        const degrees = x < 40 === y < 15 ? -45 : 45;
        marks += `<rect transform="translate(${x} ${y}) rotate(${degrees})" x="-2.22" y="-.9" width="4.44" height="1.8" rx=".45" fill="${metal}" stroke="#564c43" stroke-width=".58"/>`;
      }
    marks += `<path d="M15 3H41 M54 3H80" stroke="${ink}" stroke-opacity=".48" stroke-width="1.25"/>`;
  } else {
    marks = `<path d="M1 1V30 M79 1V30 M24.8 1V30 M14.5 15.5H24.8" stroke="${ink}" stroke-width="1.15" stroke-opacity=".62" stroke-dasharray="3 1.4"/>`;
  }
  return `<g transform="scale(${o.w / w} ${o.d / d})" fill="none" stroke-linecap="round">
      <rect x="${border}" y="${border}" width="${w - 2 * border}" height="${d - 2 * border}" rx="${bamboo ? 1.14 : 0.4}" stroke="#49382a" stroke-width=".95" fill="${paint}"/>
      <path d="M4 5H27 M31 5H${w - 5} M9 13H46 M28 20H${w - 12} M6 26H34" stroke="${ink}" stroke-opacity=".23" stroke-width=".6"/>
      <path d="M5 8H39 M44 10H${w - 5} M12 18H36 M4 ${d - 2.7}H${w - 4}" stroke="white" stroke-opacity=".35" stroke-width=".65"/>
      ${marks}</g>`;
}

/**
 * Draw a four-string bass and its padded tripod at the requested dimensions.
 * @param {{w:number,d:number,h:number,color:string}} o Dimensions in centimetres.
 * @param {object} kit The planner's primitive mesh factories.
 * @param {object} parent Local group with its origin on the back left.
 * @returns {void}
 */
export function build_bass_gear(o, kit, parent) {
  const frame = new THREE.Group(),
    instrument = new THREE.Group();
  frame.scale.set(o.w / 44, o.h / 125, o.d / 40);
  parent.add(frame);
  instrument.position.set(22, 7.8, 29.5);
  instrument.rotation.x = -0.165;
  frame.add(instrument);
  const rubber = '#242328',
    steel = '#45454a',
    nickel = '#ccc7b9',
    maple = '#e1b273',
    rose = '#4c3227',
    ivory = '#f6ead0';
  const stand = kit.for_parent(frame);
  for (const [x, z] of [
    [1.5, 38.5],
    [42.5, 38.5],
    [22, 1.5],
  ]) {
    stand.rod([22, 7, 17], [x, 1.5, z], 1, steel);
    stand.cylinder(x, 0.85, z, 1.5, 1.5, 1.7, rubber);
  }
  stand.cylinder(22, 7, 17, 2, 2, 6, rubber);
  stand.rod([22, 7, 17], [22, 62, 13], 1.22, steel);
  stand.rod([22, 62, 13], [22, 62, 18], 1.08, rubber);
  stand.rod([17.6, 62, 18], [26.4, 62, 18], 1.08, rubber);
  stand.rod([14, 8, 17], [30, 8, 17], 0.9, steel);
  for (const s of [-1, 1]) {
    const x = 22 + 8 * s,
      grip = 22 + 4.4 * s;
    stand.rod([x, 8, 17], [x, 8, 34], 1.1, rubber);
    stand.rod([x, 8, 34], [x, 12, 34], 1.1, rubber);
    stand.rod([grip, 62, 18], [grip, 62, 26], 0.93, rubber);
    stand.ball(grip, 62, 26, 1, 1, 1, steel);
  }
  const { box, rod, ball, cylinder } = kit.for_parent(instrument);
  // Clip ears of the concave outline to keep the cutaways open on both faces.
  function profile(points, back, front, color) {
    const vertices = [],
      indices = [],
      n = points.length;
    for (const z of [back, front]) for (const [x, y] of points) vertices.push(x, y, z);
    const turn = (a, b, c) =>
      (points[b][0] - points[a][0]) * (points[c][1] - points[a][1]) -
      (points[b][1] - points[a][1]) * (points[c][0] - points[a][0]);
    const ring = points.map((_, i) => i);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      indices.push(i, j, j + n, i, j + n, i + n);
    }
    while (ring.length > 2) {
      const i = ring.findIndex((b, k) => {
        const a = ring.at(k - 1),
          c = ring[(k + 1) % ring.length];
        return (
          turn(a, b, c) > 0 &&
          !ring.some(
            (p) =>
              p !== a && p !== b && p !== c && turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0
          )
        );
      });
      if (i < 0) break;
      const a = ring.at(i - 1),
        b = ring[i],
        c = ring[(i + 1) % ring.length];
      indices.push(c, b, a, a + n, b + n, c + n);
      ring.splice(i, 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices), 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    mesh.castShadow = mesh.receiveShadow = true;
    instrument.add(mesh);
  }
  profile(
    [
      [0, 0],
      [5, 0.32],
      [9, 1.36],
      [12.3, 3],
      [14.5, 5],
      [16, 8],
      [16.5, 11],
      [16, 14],
      [14.5, 17],
      [12, 20],
      [10.9, 23],
      [11.3, 25.6],
      [13, 30],
      [13.2, 32.4],
      [12.6, 33.5],
      [11.4, 33.7],
      [10, 32.6],
      [8.6, 30],
      [6.4, 28.5],
      [4.4, 29],
      [2.8, 32],
      [-2.8, 32],
      [-4.6, 33],
      [-6.3, 35],
      [-8.3, 40.5],
      [-10, 43.6],
      [-11.3, 44.2],
      [-12.6, 43.6],
      [-13.3, 41],
      [-13.2, 37.5],
      [-12, 32],
      [-11.4, 28],
      [-12, 24.3],
      [-14.5, 19],
      [-16.4, 15],
      [-17, 11],
      [-16.5, 8],
      [-15, 5.4],
      [-12, 3],
      [-8, 1.2],
      [-4, 0.3],
    ],
    -2.35,
    2.35,
    o.color || '#bc6129'
  );
  profile(
    [
      [-6, 13],
      [5, 11],
      [10.2, 6.6],
      [11.8, 7.6],
      [12, 10],
      [9, 15],
      [7.3, 19],
      [7.1, 23],
      [8.6, 27.5],
      [5, 26.8],
      [2.7, 29.4],
      [-3, 29.4],
      [-6.6, 32.8],
      [-9.9, 39.6],
      [-10.5, 37],
      [-9, 30],
      [-9.2, 23],
      [-11.1, 16],
      [-10, 14],
    ],
    2.34,
    2.6,
    ivory
  );
  profile(
    [
      [-3.2, 28],
      [3.2, 28],
      [2.1, 96],
      [-2.1, 96],
    ],
    0.1,
    2.77,
    maple
  );
  profile(
    [
      [-3.2, 28],
      [3.2, 28],
      [2.1, 96],
      [-2.1, 96],
    ],
    2.76,
    3.35,
    rose
  );
  profile(
    [
      [-2.1, 95.9],
      [2.1, 95.9],
      [2.8, 100],
      [2.1, 111],
      [3.3, 115],
      [3, 117.2],
      [1.3, 118.4],
      [-1.4, 118.4],
      [-3, 117.4],
      [-4.5, 101],
    ],
    0.18,
    2.17,
    maple
  );
  box(0, 96, 3.28, 4.35, 0.47, 0.68, ivory);
  const fret_y = (i) => 9.6 + 86.4 * 2 ** (-i / 12);
  for (let i = 1; i <= 21; i++) {
    const y = fret_y(i);
    box(0, y, 3.385, 4.16 + (96 - y) * 0.032, 0.125, 0.095, nickel);
    if ([3, 5, 7, 9, 12, 15, 17, 19, 21].includes(i)) {
      for (const x of i === 12 ? [-1.16, 1.16] : [0])
        ball(x, (y + fret_y(i - 1)) / 2, 3.349, 0.32, 0.32, 0.036, ivory);
    }
  }
  box(0, 9.5, 2.9, 8.8, 3.8, 1.2, nickel, 0.2);
  for (const [x, y] of [
    [-2.22, 21],
    [2.22, 19.5],
  ])
    box(x, y, 2.97, 4.85, 2.63, 0.8, rubber, 0.25);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.84,
      nut = (i - 1.5) * 1.08,
      y = 101 + 4.45 * i;
    const radius = 0.106 - 0.014 * i;
    rod([x, 9, 3.78], [nut, 96, 3.78], radius, nickel);
    rod([nut, 96, 3.78], [-1.68, y, 2.82], radius, nickel);
    box(x, 9, 3.56, 1.13, 1.4, 0.46, steel);
    rod([-1.68, y, 0.98], [-5.7, y, 0.98], 0.32, nickel);
    ball(-6.19, y, 1, 1.15, 1.43, 0.43, nickel);
    cylinder(-1.68, y, 2.34, 0.73, 0.73, 0.89, nickel).rotation.x = Math.PI / 2;
  }
  for (const [x, y] of [
    [7.4, 12.7],
    [10.2, 9],
  ]) {
    cylinder(x, y, 3.3, 1.1, 1.2, 1.5, steel).rotation.x = Math.PI / 2;
    box(x, y + 0.67, 4.07, 0.15, 0.65, 0.1, ivory);
  }
}

/**
 * Show the tripod footprint and an abbreviated instrument silhouette in plan.
 * @param {{w:number,d:number,color:string}} o Top-down dimensions and finish.
 * @returns {string} Scaled inner SVG markup.
 */
export function bass_gear_art(o) {
  return `<g transform="scale(${o.w / 44} ${o.d / 40})" stroke-linecap="round" stroke-linejoin="round">
    <path d="M1.6 38.4L22 16V1.6M22 16L42.4 38.4M15 17H29" fill="none" stroke="#363336" stroke-width="2.8"/>
    <path d="M1.6 38.4L22 16V1.6M22 16L42.4 38.4" fill="none" stroke="#858187" stroke-width=".58"/>
    <path d="M22 33C11 33 4 31 5 27Q6 24 10 23Q12 22 9 19Q8 16 11 16Q13 16 17 20L25 21Q30 24 33 20Q37 19 34 24C45 30 33 33 22 33Z" fill="${o.color || '#bc6129'}" stroke="#63391e" stroke-width="1.25"/>
    <path d="M9 29Q20 33 35 29" fill="none" stroke="#542f21" opacity=".55"/>
    <path d="M12 19L19 22L30 23L32 27L27 25L14 26Z" fill="#faeacb"/>
    <path d="M14 31V34M30 31V34" stroke="#282528" stroke-width="2.5"/>
    <path d="M19 24L20 9L24 9L25 24Z" fill="#4a332a" stroke="#c89d6d" stroke-width=".9"/>
    <path d="M19 8H25M18 5H25M17.5 2H25" stroke="#665f55" stroke-width="1.35"/>
    <path d="M20 10L18.6 1.4Q22 -.6 25 1.7L24 10Z" fill="#e1af77" stroke="#725335" stroke-width=".9"/>
    <path d="M17 25H27M18 28H26" stroke="#383335" stroke-width="1.55"/>
    <path d="M20.5 8L19.5 28M23.5 8L24.5 28M21.5 8L21.2 28M22.5 8L22.8 28" stroke="#eadfcc" stroke-width=".38"/>
    <circle cx="31" cy="27.9" r="1.05" fill="#3c3026"/>
  </g>`;
}

/**
 * Build a speaker or a bass combo facing local positive Z.
 * @param {{type:string,w:number,d:number,h:number,color:string}} o Dimensions in cm.
 * @param {object} kit Mesh constructors in the local frame.
 * @param {object} parent The item's dedicated back-left group.
 * @returns {void}
 */
export function build_audio_object(o, kit, parent) {
  const speaker = o.type === 'speaker';
  const [w, h, d] = speaker ? [35, 20.3, 18.8] : [38, 40, 28];
  const { box, cylinder, ball, tint } = kit;
  const shell = o.color || (speaker ? '#eee5d5' : '#303032');
  const brass = '#c29b61',
    gold = '#e7c68c',
    rubber = '#242326',
    black = '#141518';
  parent.scale.set(o.w / w, o.h / h, o.d / d);
  const face = (x, y, z, r, depth, paint) => {
    const disc = cylinder(x, y, z, r, r, depth, paint);
    disc.rotation.x = Math.PI / 2;
  };
  const foot = speaker ? 0.6 : 1.6;
  for (const x of [3, w - 3])
    for (const z of [3, d - 3]) {
      const r = speaker ? 1.05 : 1.6;
      cylinder(x, foot / 2, z, r, r * 0.9, foot, rubber);
    }
  if (speaker) {
    box(17.5, 10.05, 9.25, 35, 18.9, 18.5, shell, 1.3);
    box(17.5, 10.05, 18.42, 33.6, 17.4, 0.48, tint(shell, -0.32), 0.23);
    box(17.5, 10.35, 18.7, 33, 16.3, 0.12, '#b2a287', 0.04);
    for (let i = 0; i < 17; i++) box(17.5, 2.7 + 0.95 * i, 18.78, 32.8, 0.22, 0.04, '#d7c6a9');
    box(17.5, 1.93, 18.63, 33, 0.52, 0.34, brass, 0.15);
    box(17.5, 19.5, 11.9, 25, 0.32, 5.25, '#977448', 0.15);
    box(17.5, 19.65, 11.9, 24.5, 0.1, 4.85, brass);
    for (const x of [11.5, 16, 20.5]) {
      cylinder(x, 19.75, 11.9, 1.38, 1.38, 0.2, rubber);
      cylinder(x, 20, 11.9, 1.09, 1.16, 0.54, gold);
      box(x, 20.28, 11.27, 0.13, 0.04, 0.68, '#614a34');
    }
    cylinder(7, 19.75, 11.9, 0.45, 0.45, 0.2, black);
    cylinder(24, 19.95, 11.9, 0.63, 0.63, 0.64, rubber);
    box(27.5, 19.93, 11.9, 1.02, 0.58, 2.1, '#eee4c9', 0.23);
    return;
  }
  // The woofer, inset control panel, and arched handle fit inside the footprint.
  box(19, 19.55, 13.3, 38, 35.9, 26.6, shell, 1.05);
  box(19, 19.55, 26.6, 35.8, 33.9, 0.75, '#18191c', 0.32);
  box(19, 16.35, 26.98, 34.2, 26.1, 0.22, '#36383a');
  face(19, 16.35, 27.15, 12.4, 0.32, black);
  face(19, 16.35, 27.33, 11.75, 0.28, '#646464');
  face(19, 16.35, 27.5, 11.33, 0.24, rubber);
  face(19, 16.35, 27.66, 9.95, 0.18, '#45464a');
  ball(19, 16.35, 27.78, 4.35, 4.35, 0.22, black);
  for (const x of [4, 34]) for (const y of [5, 27.5]) face(x, y, 27.25, 0.32, 0.34, '#999490');
  box(19, 33, 27, 34, 5.4, 0.22, black);
  box(19, 30.45, 27.2, 34, 0.32, 0.28, brass);
  for (const x of [9, 13, 17, 21, 25, 29]) {
    face(x, 33.2, 27.48, 1.1, 0.88, '#8a8981');
    face(x, 33.2, 27.94, 0.86, 0.12, '#353435');
    box(x, 33.75, 27.99, 0.16, 0.59, 0.02, '#faf2d8');
  }
  face(4.5, 33.2, 27.4, 0.84, 0.72, '#b5b3ac');
  face(4.5, 33.2, 27.8, 0.52, 0.12, black);
  box(33.3, 33.2, 27.48, 1.15, 1.8, 0.85, '#ae4e38', 0.19);
  for (const x of [1.32, 36.68])
    for (const z of [1.6, 25.9]) {
      box(x, 36.48, z, 2.64, 2.4, 3.2, tint(shell, -0.33), 0.45);
    }
  for (const x of [10.5, 27.5]) {
    box(x, 37.7, 13.5, 3.6, 0.65, 4.6, '#888782', 0.24);
    box(x, 38.67, 13.5, 1.78, 2.16, 2.8, rubber, 0.47);
  }
  box(19, 39.3, 13.5, 18.8, 1.4, 2.9, black, 0.66);
}

/**
 * Draw the local top view. The gold strip marks the front edge.
 * @param {{type:string,w:number,d:number,color:string}} o Equipment in the plan.
 * @returns {string} An SVG fragment in plan units.
 */
export function audio_object_art(o) {
  const light = o.type === 'speaker';
  const paint = o.color || (light ? '#eee5d5' : '#303032');
  const d = light ? 54 : 74;
  const details = light
    ? `
    <rect x="14" y="24" width="72" height="16" rx="3" fill="#c59e63" stroke="#7f6136" stroke-width="1.5"/>
    <circle cx="20" cy="32" r="1.9" fill="#393027"/>
    ${[33, 46, 59].map((x) => `<circle cx="${x}" cy="32" r="4.25" fill="#f3d9a5" stroke="#654c2b" stroke-width="1.75"/><path d="M${x} 28v3" stroke="#77542a" stroke-width="1.4"/>`).join('')}
    <circle cx="69" cy="32" r="2.4" fill="#463427"/>
    <rect x="77" y="28" width="3" height="8" rx="1" fill="#fff5da"/>
    <path d="M4 49H96" stroke="#937042" stroke-width="2.8"/>`
    : `
    ${[2, 91].map((x) => [2, 60].map((y) => `<rect x="${x}" y="${y}" width="7" height="9" rx="2" fill="#17181a" stroke="#66686c"/>`).join('')).join('')}
    ${[23, 68].map((x) => `<rect x="${x}" y="29" width="9" height="13" rx="1" fill="#bbb7ae"/>`).join('')}
    <rect x="26" y="32" width="48" height="7" rx="3.5" fill="#121216" stroke="#79787a" stroke-width="1.5"/>
    <path d="M8 67H92" stroke="#cead74" stroke-width="3"/>
    ${[24, 34, 44, 55, 66, 76].map((x) => `<circle cx="${x}" cy="68.5" r="2.7" fill="#ece6d0" stroke="#1b1917"/>`).join('')}`;
  return `<g transform="scale(${o.w / 100} ${o.d / d})"><rect x="1.5" y="1.5" width="97" height="${d - 3}" rx="5" fill="${paint}" stroke="${light ? '#8f8271' : '#171719'}" stroke-width="3"/><rect x="4" y="4" width="92" height="${d - 8}" rx="3" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.2"/>${details}</g>`;
}
