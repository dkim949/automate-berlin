/**
 * Draw an object in its unrotated bounding box, with the origin at top left.
 * @param {string} type Catalogue key.
 * @param {number} w Width in centimetres.
 * @param {number} d Depth in centimetres.
 * @param {string} color Base paint in #rrggbb format.
 * @returns {string} Inline SVG group, suitable for both the plan and the catalogue.
 */
export function furniture_svg(type, w, d, color) {
  if (![w, d].every((n) => Number.isFinite(n) && n > 0)) return '';
  if (!/^#[0-9a-f]{6}$/i.test(color)) color = '#c5ac90';
  const parts = [];
  const channels = color
    .slice(1)
    .match(/../g)
    .map((hex) => parseInt(hex, 16));
  const ink = '#453c32';
  const brass = '#c69a55';
  const ivory = '#fffdf3';
  const metal = '#373735';

  // Keep material shading relative to the selected swatch.
  function tint(amount) {
    const target = amount > 0 ? [255, 254, 250] : [44, 37, 32];
    const rgb = channels.map((n, i) => Math.round(n + (target[i] - n) * Math.abs(amount)));
    return 'rgb(' + rgb.join(',') + ')';
  }
  const edge = tint(-0.49);
  const seam = tint(-0.28);
  const light = tint(0.52);
  const mid = tint(0.2);
  const shade = tint(-0.12);

  function rect(x, y, width, height, radius, fill, stroke = 'none', weight = 1) {
    parts.push(
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
    );
  }
  function oval(x, y, rx, ry, fill, stroke = 'none', weight = 1) {
    parts.push(
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
    );
  }
  function path(data, stroke, weight = 1, fill = 'none') {
    parts.push(`<path d="${data}" stroke="${stroke}" stroke-width="${weight}" fill="${fill}"/>`);
  }
  function group(transform, draw) {
    parts.push(`<g transform="${transform}">`);
    draw();
    parts.push('</g>');
  }
  function pad(x, y, width, height, radius, fill = mid) {
    rect(x, y, width, height, radius, shade, seam, 1.15);
    rect(x + 1, y + 1, width - 2, height - 3, radius - 1, fill);
    const right = x + width;
    const bottom = y + height;
    path(
      `M${x + 3} ${bottom - radius} V${y + radius} Q${x + 3} ${y + 3} ${x + radius} ${y + 3} H${right - radius}`,
      light,
      1.6
    );
    path(
      `M${right - 3} ${y + radius} V${bottom - radius} Q${right - 3} ${bottom - 3} ${right - radius} ${bottom - 3} H${x + radius}`,
      tint(-0.06),
      1.2
    );
  }
  function throw_blanket() {
    rect(0, 0, 45, 22, 3, '#be7a21', '#9d6324', 1.1);
    path('M0 4 Q10 0 23 2 T45 3 L45 19 Q31 17 20 20 T0 19Z', '#c18a32', 0.9, '#e5aa3a');
    path('M3 5 Q15 2 24 4 T43 5 M4 8 Q14 6 21 7', '#f7c467', 1.6);
    for (let x = 2; x < 45; x += 3) {
      path(`M${x} 21 l1 4`, '#ac732e', 1);
    }
  }
  function oak(width, height, count) {
    rect(1, 1, width - 2, height - 2, 2, color, edge, 2);
    const board = (width - 4) / count;
    const tones = [0.07, -0.02, 0.12, -0.04, 0.04, 0.16];
    for (let i = 0; i < count; i++) {
      const x = 2 + i * board;
      rect(x, 2, board, height - 4, 0, tint(tones[i % tones.length]));
      if (i) path(`M${x} 2 V${height - 2}`, tint(-0.19), 0.8);
      group(`scale(1 ${height / 180})`, () => {
        for (let j = 0; j < 3; j++) {
          const start = x + (board * (j + 1)) / 4;
          const y = 6 + ((i * 13 + j * 7) % 29);
          path(`M${start} ${y} c-3 27 3 39 0 63 s-1 35 0 61`, tint(j === 1 ? 0.33 : -0.1), 0.6);
        }
      });
    }
    for (const [x, y] of [
      [0.24, 0.34],
      [0.55, 0.72],
      [0.91, 0.19],
    ]) {
      oval(width * x, height * y, 1.7, 5, 'none', tint(-0.18), 0.8);
    }
    path(`M2 3 H${width - 3} M3 3 V${height - 3}`, tint(0.4), 1.3);
  }

  // Draw in local units first, then fit the requested footprint.
  let width = 100;
  let depth = 100;
  switch (type) {
    case 'sectional':
      width = 195;
      depth = 270;
      path(
        'M1 10 Q1 1 11 1 H185 Q194 1 194 10 V85 Q194 94 185 94 H94 V260 Q94 269 85 269 H10 Q1 269 1 260Z',
        edge,
        2,
        shade
      );
      pad(25, 24, 69, 70, 8);
      pad(95, 4, 98, 90, 8);
      pad(25, 95, 69, 77, 8);
      pad(25, 173, 69, 77, 8);
      for (let i = 0; i < 3; i++) pad(3, 4 + 82 * i, 25, 81, 8, color);
      for (let i = 0; i < 2; i++) pad(29 + 63 * i, 3, 62, 24, 7, color);
      pad(3, 250, 90, 18, 5, color);
      group('translate(20 239) rotate(5)', throw_blanket);
      break;
    case 'sofa':
      width = 210;
      depth = 90;
      rect(1, 1, 208, 88, 8, shade, edge, 1.8);
      for (let i = 0; i < 3; i++) {
        pad(18 + i * 58, 21, 58, 67, 8);
        pad(18 + i * 58, 3, 58, 23, 8, color);
      }
      for (const x of [2, 193]) pad(x, 3, 15, 85, 6, color);
      break;
    case 'rocker':
      width = 72;
      depth = 94;
      for (const x of [11, 61]) {
        path(`M${x} 2 V92`, '#865831', 4);
        path(`M${x - 0.5} 2 V92`, '#d8a368', 1.7);
      }
      path('M11 12 L61 83 M61 12 L11 83', metal, 1.8);
      path('M5 22 C9 3 63 3 67 22 Q74 49 67 66 C61 86 11 86 5 66 Q-2 49 5 22Z', edge, 1.5, shade);
      pad(11, 27, 50, 49, 18, mid);
      path(
        'M7 64 Q-2 23 11 15 C22 6 50 6 61 15 Q74 23 65 64 Q58 69 57 56 C58 31 56 24 36 24 S14 31 15 56 Q14 69 7 64Z',
        seam,
        1.2,
        color
      );
      path('M7 51 Q1 8 36 12 Q67 10 66 40', light, 2.6);
      break;
    case 'chair':
      width = depth = 58;
      path('M2 3 L56 55 M56 3 L2 55', '#865831', 4);
      rect(3, 2, 52, 53, 12, shade, edge, 1.5);
      pad(7, 10, 44, 44, 10);
      path(
        'M3 40 V14 Q3 2 15 2 H43 Q55 2 55 14 V40 Q50 48 48 39 V20 Q48 11 40 11 H18 Q10 11 10 20 V39 Q8 48 3 40Z',
        edge,
        1,
        color
      );
      path('M5 24 Q3 4 16 4 H42 Q52 4 52 16', tint(0.31), 1.6);
      break;
    case 'round':
      width = depth = 70;
      oval(35, 35, 34, 34, shade, edge, 1.8);
      oval(35, 34, 32.5, 32.5, mid);
      oval(35, 35, 30, 30, color, seam, 1.3);
      path('M6 38 A29 29 0 0 0 60 49', light, 1.4);
      oval(35, 36, 18, 14, '#f7edd6', '#a58b60');
      oval(35, 36, 12, 10, '#9d7953');
      for (const r of [3, 6, 9]) oval(35, 36, r, r * 0.84, 'none', '#d0ad76', 0.95);
      break;
    case 'dining':
      width = 90;
      depth = 180;
      oak(width, depth, 6);
      break;
    case 'floorlamp':
      width = depth = 62;
      for (const angle of [0, 120, 240]) {
        group(`rotate(${angle} 31 31)`, () => {
          path('M31 31 V60', '#703d2a', 3.8);
          path('M30 31 V59', '#b5734e', 1.3);
        });
      }
      oval(31, 31, 23, 23, color, edge, 1.5);
      oval(31, 31, 20, 20, tint(0.49), tint(0.73));
      oval(31, 31, 16, 16, '#fed89d');
      oval(31, 31, 12, 12, '#ffe8bb');
      oval(31, 31, 6, 6, ivory, brass);
      break;
    case 'bed':
      width = 200;
      depth = 160;
      rect(1, 1, 198, 158, 6, shade, edge, 2);
      rect(5, 4, 185, 152, 5, light, seam);
      pad(186, 2, 12, 156, 5, tint(-0.05));
      path('M187 80 H197', seam, 1.3);
      for (const y of [10, 85]) {
        rect(145, y + 2, 40, 66, 9, shade);
        pad(142, y, 41, 65, 8, light);
        path(`M147 ${y + 8} q5 8 1 19 M178 ${y + 36} q-5 11 0 20`, tint(-0.08), 1.3);
      }
      pad(4, 4, 133, 152, 6, color);
      path('M10 19 Q29 10 54 14 M12 148 Q31 140 38 144 M109 143 Q106 124 112 108', tint(-0.08), 1.5);
      rect(115, 5, 22, 150, 3, mid, seam, 1);
      path('M118 9 V150', light, 2);
      break;
    case 'nightstand':
      width = 48;
      depth = 45;
      rect(1, 1, 46, 43, 2, color, edge, 1.7);
      path('M3 41 V3 H45', tint(0.25), 1);
      oval(25, 24, 13, 13, tint(-0.34));
      oval(23, 22, 12, 12, metal, brass, 1.2);
      oval(23, 22, 9, 9, brass);
      oval(23, 22, 5, 5, '#ffebbe');
      break;
    case 'wardrobe':
      width = 120;
      depth = 56;
      rect(1, 1, 118, 54, 1.5, color, edge, 1.8);
      for (const x of [3, 61]) {
        rect(x, 3, 56, 45, 1, mid);
        path(`M${x} 3 h55 v44`, light, 1.3);
      }
      path('M60 2 V55 M1 49 H119', seam, 1.3);
      path('M48 53 H55 M65 53 H72', metal, 2.5);
      break;
    case 'island':
      width = 86;
      depth = 188;
      rect(1, 1, 84, 186, 2, color, edge, 2);
      path('M4 182 V4 H82', tint(0.29), 1.5);
      path('M82 6 V184 H5', tint(-0.4), 2);
      for (const x of [28, 54]) {
        oval(x + 1, 23, 9, 9, tint(-0.35));
        oval(x, 21, 8, 8, x === 28 ? '#956951' : '#c2b69a', x === 28 ? '#d09b76' : ivory, 1.6);
      }
      break;
    case 'fridge':
      width = 67;
      depth = 65;
      rect(1, 1, 65, 63, 2, color, edge, 1.8);
      rect(2, 2, 7, 61, 2, mid, seam);
      path('M3 8 V24', metal, 2);
      path('M12 4 H62', light, 1.7);
      path('M61 61 V4', seam, 1.4);
      break;
    case 'washer':
      width = 60;
      depth = 61;
      rect(1, 1, 58, 59, 2.5, color, edge, 1.8);
      rect(4, 4, 42, 53, 2, mid, seam, 0.8);
      path('M6 55 V6 H43', light, 1.4);
      rect(48, 3, 9, 55, 2, shade, seam);
      oval(52.5, 16, 3, 3, light, edge);
      rect(50, 29, 5, 16, 1, metal);
      break;
    case 'rug':
      width = 200;
      depth = 300;
      rect(1, 1, 198, 298, 4, color, seam, 2);
      rect(5, 5, 190, 290, 3, 'none', light, 3);
      rect(11, 11, 178, 278, 2, mid, tint(-0.15), 1.4);
      for (const angle of [0, 180]) {
        group(`rotate(${angle} 100 150)`, () => {
          path(
            'M19 266 C74 218 35 140 101 104 Q142 75 140 43 M51 186 Q72 164 93 164 M72 131 Q75 92 43 68',
            tint(-0.13),
            1.7
          );
          for (const [x, y, turn] of [
            [33, 249, -49],
            [43, 226, 40],
            [50, 196, -48],
            [63, 174, 49],
            [55, 161, -26],
            [73, 131, 45],
            [66, 95, -56],
            [91, 110, -6],
            [109, 96, 60],
            [131, 74, -29],
            [139, 58, 27],
          ]) {
            group(`translate(${x} ${y}) rotate(${turn})`, () => {
              path('M0 0 Q-16 -21 0 -37 Q16 -21 0 0Z', 'none', 0, tint(-0.09));
              path('M0 0 Q-16 -21 0 -37Z', 'none', 0, light);
            });
          }
        });
      }
      break;
    case 'desk':
      width = 120;
      depth = 60;
      group('translate(120 0) rotate(90)', () => oak(60, 120, 4));
      rect(49, 6, 22, 13, 2, '#7f8180', metal);
      rect(31, 10, 58, 5, 2, metal);
      rect(40, 30, 40, 15, 2, '#f4f3ee', '#71736d');
      for (let y = 33; y <= 42; y += 3) path(`M43 ${y} H77`, '#bcc0bc', 1.2);
      oval(91, 38, 4, 6, ivory, '#7f8180');
      break;
    case 'bench':
      width = 93;
      depth = 46;
      rect(1, 1, 91, 44, 13, shade, edge, 1.7);
      pad(3, 2, 87, 41, 12, color);
      for (let i = 0; i < 68; i++) {
        const x = 10 + ((i * 31) % 73);
        const y = 8 + ((i * 19) % 28);
        oval(x, y, 0.9, 0.7, i % 2 ? light : shade);
      }
      break;
    case 'plant':
      oval(50, 50, 28, 28, '#795442', '#d69d76', 4);
      for (let i = 0; i < 10; i++) {
        const scale = 1 - i * 0.055;
        group(`translate(50 50) rotate(${i * 137}) scale(${scale})`, () => {
          path('M0 0 Q-23 -19 -3 -48 Q21 -30 0 0Z', edge, 1.5, i % 3 ? color : shade);
          path('M0 0 Q-23 -19 -3 -48 Q-9 -27 0 0Z', 'none', 0, i % 3 ? mid : tint(0.06));
          path('M0 0 Q-8 -26 -3 -42', tint(0.38), 1.3);
        });
      }
      break;
    case 'cushion':
      width = depth = 45;
      pad(1, 1, 43, 43, 8, color);
      rect(5, 5, 35, 35, 6, 'none', tint(0.35), 0.85);
      oval(22.5, 22.5, 2.5, 2.5, shade, seam, 0.9);
      break;
    case 'ellipse':
      oval(50, 50, 49, 49, color, edge, 2);
      oval(50, 50, 46, 46, 'none', tint(0.32), 1.6);
      break;
    case 'rectangle':
    default:
      rect(1, 1, 98, 98, 4, color, edge, 2);
      path('M4 95 V4 H95', tint(0.35), 1.5);
      path('M96 5 V96 H5', shade, 1.5);
      break;
  }
  return `<g transform="scale(${w / width} ${d / depth})" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</g>`;
}

/**
 * Draw additional furniture. Seats face south, the TV screen faces south and
 * the dressing table mirror is on its north edge.
 * @param {string} type Catalogue key.
 * @param {number} w Width in centimetres.
 * @param {number} d Depth in centimetres.
 * @param {string} color Base paint in #rrggbb format.
 * @returns {string} Inline SVG group.
 */
export function extra_svg(type, w, d, color) {
  if (![w, d].every((n) => Number.isFinite(n) && n > 0)) return '';
  if (!/^#[0-9a-f]{6}$/i.test(color)) color = '#c5ac90';
  const rgb = color
    .slice(1)
    .match(/../g)
    .map((hex) => parseInt(hex, 16));
  const parts = [];
  const metal = '#343739';
  const brass = '#c09555';
  const white = '#fffdf3';

  function tint(amount) {
    const target = amount > 0 ? [255, 254, 250] : [37, 32, 29];
    const values = rgb.map((n, i) => Math.round(n + (target[i] - n) * Math.abs(amount)));
    return 'rgb(' + values.join(',') + ')';
  }
  const edge = tint(-0.56);
  const seam = tint(-0.26);
  const light = tint(0.52);
  const shade = tint(-0.12);

  function rect(x, y, width, height, radius, fill, stroke = 'none', weight = 1) {
    parts.push(
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
    );
  }
  function circle(x, y, r, fill, stroke = 'none', weight = 1) {
    parts.push(
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
    );
  }
  function path(data, stroke, weight = 1, fill = 'none') {
    parts.push(`<path d="${data}" stroke="${stroke}" stroke-width="${weight}" fill="${fill}"/>`);
  }
  function group(transform, draw) {
    parts.push(`<g transform="${transform}">`);
    draw();
    parts.push('</g>');
  }

  let width, depth;
  switch (type) {
    case 'armchair':
      width = 84;
      depth = 85;
      rect(1, 1, 82, 83, 18, shade, edge, 1.8);
      rect(13, 17, 58, 65, 12, tint(0.18), seam, 1.5);
      path('M17 67 V32 Q17 22 28 22 H56', light, 2);
      path('M66 31 V67 Q66 77 56 77 H26', shade, 1.5);
      for (const x of [2, 68]) {
        rect(x, 12, 14, 65, 7, color, seam, 1.2);
        path(`M${x + 3} 66 V24`, light, 1.8);
      }
      path('M9 10 Q12 2 25 2 H59 Q72 2 75 10 L70 25 Q42 19 14 25Z', seam, 1.2, color);
      path('M13 11 Q18 5 26 5 H58 Q66 5 70 11', light, 2);
      group('rotate(-12 33 32)', () => {
        rect(19, 21, 28, 22, 6, tint(-0.24), edge);
        rect(19, 19, 28, 22, 6, tint(0.4), seam);
        path('M23 35 V25 Q23 22 27 22 H40 M43 27 V36', light, 1.5);
      });
      break;
    case 'office':
      width = depth = 66;
      for (let i = 0; i < 5; i++) {
        group(`rotate(${i * 72} 33 33)`, () => {
          path('M33 33 V62', metal, 4);
          path('M32 36 V60', '#92989a', 1.1);
          rect(29, 59, 8, 6, 2, metal);
          path('M33 60 V64', '#9d9e9a', 1);
        });
      }
      rect(10, 11, 46, 44, 12, seam, metal, 1.4);
      rect(12, 13, 42, 39, 10, color, edge, 1.2);
      path('M16 42 V26 Q16 17 24 17 H42', tint(0.3), 1.5);
      path('M18 45 Q33 52 48 45', shade, 2);
      for (const x of [3, 56]) {
        rect(x, 20, 7, 24, 3.5, metal, edge, 1.1);
        path(`M${x + 2} 24 V39`, '#777876', 1.4);
      }
      path('M9 12 Q9 1 33 1 T57 12 Q57 17 53 17 Q33 9 13 17 Q9 17 9 12Z', metal, 1.6, seam);
      path('M13 10 Q33 1 53 10', tint(0.3), 2);
      path('M17 12 Q33 5 49 12', color, 1.6);
      break;
    case 'vanity':
      width = 100;
      depth = 45;
      rect(1, 1, 98, 43, 3, color, edge, 1.6);
      rect(3, 3, 94, 33, 2, tint(0.17), seam, 0.9);
      path('M3 37 H97 M34 37 V44 M66 37 V44', edge, 1.1);
      for (const x of [17, 50, 83]) {
        rect(x - 5, 39, 10, 3, 1.5, brass, '#89613a', 0.7);
      }
      rect(27, 4, 46, 14, 7, '#b6cfd1', '#8d683d', 1.8);
      rect(29, 6, 42, 10, 5, '#dce9e9', brass, 1.3);
      path('M38 14 L45 8 M44 14 L51 8 M61 14 L66 9', white, 1.8);
      rect(6, 13, 21, 20, 3, light, seam, 1);
      circle(13, 20, 4.4, '#b77969', '#814f3e');
      circle(13, 20, 2.4, '#edc2aa');
      circle(20, 27, 3.8, '#697e6e', '#475e53');
      circle(20, 27, 2.1, white);
      circle(84, 22, 8.5, '#f9e3ce', '#ad8465', 1.2);
      circle(84, 22, 5.5, '#d9937c', white, 1.2);
      path('M64 29 L72 21', '#76513e', 2);
      circle(73, 20, 2.5, '#bd876a');
      break;
    case 'tv':
      width = 123;
      depth = 26;
      for (const x of [21, 102]) {
        path(`M${x} 2 V12 l-10 12 M${x} 12 l10 12`, metal, 3.5);
        path(`M${x} 14 l-9 10`, '#717572', 1);
      }
      rect(35, 5, 53, 8, 2, seam, metal, 1.2);
      rect(1, 9, 121, 8, 1.6, color, '#1c2021', 1.7);
      path('M3 11 H120', tint(0.36), 1.1);
      rect(1, 14, 121, 3, 1, '#1a2025');
      path('M6 15.5 H30 M35 15.5 H43', '#768189', 1.1);
      circle(115, 15.5, 0.85, '#df845f');
      break;
    case 'console':
      width = 160;
      depth = 40;
      rect(1, 1, 158, 38, 2, color, edge, 1.8);
      rect(3, 3, 154, 26, 1, tint(0.09));
      path('M4 4 H156 M4 17 Q29 14 51 18 T95 19 T154 18', tint(0.36), 1.2);
      path('M4 12 Q42 10 69 12 T156 11 M9 24 Q50 21 86 24 T151 23', tint(-0.15), 0.9);
      path('M2 30 H158 M52 31 V39 M108 31 V39', edge, 1.3);
      rect(55, 32, 50, 5, 1, '#584132');
      rect(60, 33, 26, 3, 0.5, metal);
      for (let i = 0; i < 11; i++) {
        const x = 6 + 4.25 * i;
        path(`M${x} 32 V37 M${x + 106} 32 V37`, seam, 1.5);
      }
      break;
    case 'shoes':
      width = 80;
      depth = 30;
      rect(1, 1, 78, 28, 2, color, edge, 1.7);
      rect(3, 3, 74, 20, 1, shade, seam);
      path('M40 1 V29 M2 24 H78', edge, 1);
      for (const x of [20, 60]) {
        rect(x - 6, 25, 12, 2.4, 1, edge);
        const leather = x === 20 ? '#946241' : '#53605e';
        for (const turn of [-1, 1]) {
          group(`translate(${x + turn * 6} 13) rotate(${turn * 8})`, () => {
            path('M-4 5 L-5 -3 Q-5 -9 0 -9 Q5 -9 5 -3 L4 5 Q4 9 0 9 Q-4 9 -4 5Z', white, 1, leather);
            circle(0, 4, 2.7, '#322b27');
            path('M-2 -3 H2 M-2 0 H2', white, 0.9);
          });
        }
      }
      break;
    case 'coat':
      width = depth = 42;
      circle(21, 21, 13.5, shade, edge, 1.6);
      circle(21, 21, 10.5, color, light, 1);
      for (let i = 0; i < 6; i++) {
        group(`rotate(${i * 60} 21 21)`, () => {
          path('M21 21 L21 3', edge, 3.9);
          path('M20.7 18 V3', color, 2.3);
          circle(21, 3, 2.4, light, edge, 1.1);
        });
      }
      circle(21, 21, 4, shade, edge, 1);
      circle(20.5, 20.5, 2.5, light);
      break;
    case 'rack':
      width = 120;
      depth = 45;
      for (const x of [4, 116]) {
        path(`M${x} 3 V42`, edge, 4.5);
        path(`M${x - 0.5} 4 V41`, color, 2.5);
        for (const y of [4, 41]) circle(x, y, 3, metal);
      }
      path('M4 22 H116', metal, 3.8);
      path('M4 21 H116', light, 1);
      const fabrics = [light, '#a9b29d', color, '#666c72', '#c08b68', '#e7d8c2', shade, '#83705f', '#9aa9ad'];
      fabrics.forEach((fabric, i) => {
        group(`translate(${15 + i * 11} 22) rotate(${(i % 3) * 6 - 6})`, () => {
          path('M-4 -1 L-3 -17 Q-2 -22 3 -19 L5 -4 V6 L3 18 Q2 22 -3 19 L-5 5Z', '#594f46', 0.95, fabric);
          path('M-2 -16 L-3 -4 M-3 5 L-2 17', '#ffffff88', 1.1);
          rect(-3, -3, 6, 6, 2, '#f0e2d0', '#705a48', 0.9);
          path('M-1 -1 H3', '#705a48', 1);
        });
      });
      for (const x of [4, 116]) circle(x, 22, 3, color, edge, 1);
      break;
    default:
      return '';
  }
  return `<g transform="scale(${w / width} ${d / depth})" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</g>`;
}
