// The editor's outer transform, selection handles and guides are screen-space
// UI. Only copy the diagram layers, whose coordinates are in centimetres.
function planSheet(svg, { w, d }) {
  const layers = svg.querySelectorAll('#walls, #pieces, #analysis');
  if (!layers.length) throw new Error('Render the plan before exporting');

  // Retain furniture that extends beyond the room, even when zoomed in.
  let left = 0,
    top = 0,
    right = w,
    bottom = d;
  for (const layer of layers) {
    const box = layer.getBBox();
    left = Math.min(left, box.x);
    top = Math.min(top, box.y);
    right = Math.max(right, box.x + box.width);
    bottom = Math.max(bottom, box.y + box.height);
  }
  const span = right - left,
    depth = bottom - top;
  const [width, height] = span >= depth ? [1200, 850] : [850, 1200];
  const scale = Math.min((width - 100) / (span + 24), (height - 240) / (depth + 24));
  const x = (width - (right + left) * scale) / 2;
  const y = (height - (bottom + top) * scale) / 2;
  const bar = [20, 50, 100, 200, 500, 1000, 2000].filter((n) => n * scale <= 160).pop() || 10;
  const measures = [w, d].map((n) => Math.round(n * 10) / 10).join(' × ');
  const notes = {
    ko: '인쇄 배율에 따라 크기가 달라집니다. 표시된 치수를 확인하세요.',
    de: 'Der Druckmaßstab variiert. Bitte die angegebenen Maße verwenden.',
    en: 'Print scale varies. Use the dimensions shown.',
  };
  const sheet = document.createElementNS(svg.namespaceURI, 'svg');
  sheet.setAttribute('viewBox', `0 0 ${width} ${height}`);
  sheet.setAttribute('width', width * 2);
  sheet.setAttribute('height', height * 2);
  sheet.setAttribute('font-family', 'system-ui, sans-serif');
  sheet.setAttribute('fill', '#1e312c');
  sheet.innerHTML = `
    <rect width="100%" height="100%" fill="white"/>
    <text x="40" y="56" font-size="26" font-weight="700">Apartment Layout Planner</text>
    <text x="${width - 40}" y="56" text-anchor="end" font-size="23">${measures} cm</text>
    <path d="M40 80H${width - 40}M40 ${height - 80}H${width - 40}" stroke="#c8d6d2"/>
    <text x="40" y="${height - 34}" font-size="16">${notes[document.documentElement.lang] || notes.en}</text>
    <g transform="translate(${width - 40} ${height - 32})">
      <path d="M0 -7V0H${-bar * scale}v-7" fill="none" stroke="#166653" stroke-width="2"/>
      <text x="${(-bar * scale) / 2}" y="-14" font-size="15" text-anchor="middle">${bar} cm</text>
    </g>
    <g transform="translate(${x} ${y}) scale(${scale})">
      <rect x="-4.5" y="-4.5" width="${w + 9}" height="${d + 9}" fill="url(#timber)" stroke="#364441" stroke-width="9"/>
    </g>`;
  const drawing = sheet.lastElementChild;
  sheet.prepend(svg.querySelector('defs').cloneNode(true));
  const grid = svg.querySelector('rect[fill="url(#grid)"]');
  if (grid) {
    sheet.querySelector('#grid path').setAttribute('stroke-width', 1 / scale);
    drawing.append(grid.cloneNode());
  }
  for (const layer of layers) drawing.append(layer.cloneNode(true));
  for (const wall of sheet.querySelectorAll('#walls polygon')) wall.setAttribute('fill', '#364441');
  for (const node of sheet.querySelectorAll('image, feImage, foreignObject, script, style, use'))
    node.remove();
  return sheet;
}

function printSheet(image) {
  const page = document.createElement('div');
  page.id = 'plan-print';
  const orientation = image.naturalWidth >= image.naturalHeight ? 'landscape' : 'portrait';
  page.innerHTML = `<style>
    #plan-print { display: none; }
    @media print {
      @page { size: ${orientation}; margin: 10mm; }
      body > :not(#plan-print) { display: none !important; }
      #plan-print { display: block; }
      #plan-print img { display: block; width: 100%; height: 98vh; object-fit: contain; }
    }
  </style>`;
  page.append(image);
  document.body.append(page);
  // Safari can return from print() before the preview closes.
  const cleanup = () => {
    window.removeEventListener('afterprint', cleanup);
    page.remove();
  };
  window.addEventListener('afterprint', cleanup);
  try {
    window.print();
  } catch (error) {
    cleanup();
    throw error;
  }
}

async function downloadPng(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d').drawImage(image, 0, 0);
  const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!png) throw new Error('PNG encoding failed');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(png);
  a.download = 'apartment-layout.png';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6000);
}

/**
 * Export a rendered 2D plan locally, excluding project names and reference images.
 * @param {SVGSVGElement} svg @param {{w:number, d:number}} plan
 * @param {'png'|'print'} mode
 */
export async function exportPlan(svg, plan, mode) {
  if (mode !== 'png' && mode !== 'print') throw new Error('Unknown export mode');
  const xml = new XMLSerializer().serializeToString(planSheet(svg, plan));
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  try {
    await image.decode();
    if (mode === 'print') printSheet(image);
    else await downloadPng(image);
  } finally {
    URL.revokeObjectURL(image.src);
  }
}
