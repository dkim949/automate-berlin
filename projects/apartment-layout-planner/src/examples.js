import { empty, id, item_for } from './project.js';

// Original teaching layouts, in centimetres. German room counts exclude kitchens,
// bathrooms and halls. The dimensions describe the full rectangular envelope.
function home(w, d, h, floor, start, end) {
  const plan = empty(w, d, h);
  plan.floor = floor;
  plan.route = { start, end, width: 70 };

  // Walls run from left to right or top to bottom. Offset starts at (x1, y1).
  function wall(x1, y1, x2, y2, offset, width, side = 1, hinge = 1) {
    const segment = { id: id(), x1, y1, x2, y2, thickness: 12 };
    if (offset != null) segment.door = { offset, width, side, hinge };
    plan.walls.push(segment);
  }
  function windowAt(edge, offset, width, sill = 105) {
    plan.windows.push({ id: id(), edge, offset, width, sill });
  }
  function put(type, x, y, angle = 0, options = {}) {
    plan.items.push({ ...item_for(type, x, y, angle), ...options });
  }
  // Locked fixtures reserve their footprint. The bathroom uses simple solids
  // so its dimensions can be adjusted with the standard item editor.
  function kitchen(x, y, length, angle = 0) {
    put('island', x, y, angle, { name: 'Küchenzeile', locked: true, w: 60, d: length, color: '#819697' });
  }
  function bath([sx, sy], [wx, wy], [bx, by]) {
    const fixed = { locked: true, color: '#edf2f2' };
    put('rectangle', sx, sy, 0, { ...fixed, name: 'Dusche', w: 82, d: 82, h: 12, color: '#bbd7da' });
    put('ellipse', wx, wy, 0, { ...fixed, name: 'WC', w: 60, d: 40, h: 44 });
    put('cabinet', bx, by, 180, { ...fixed, name: 'Waschtisch', w: 68, d: 44, h: 85 });
  }
  return { plan, wall, windowAt, put, kitchen, bath };
}

function studio() {
  const { plan, wall, windowAt, put, kitchen, bath } = home(500, 640, 255, '#eee1c9', [315, 535], [303, 260]);
  wall(0, 420, 500, 420, 279, 96, -1, -1);
  wall(210, 420, 210, 640, 20, 90);
  windowAt('top', 80, 130);
  windowAt('right', 260, 100);
  windowAt('left', 485, 65, 155);

  put('bed', 110, 75, 0, { w: 200, d: 130 });
  put('nightstand', 246, 30);
  put('desk', 350, 35, 0, { w: 130, d: 62 });
  put('office', 350, 105);
  put('rug', 156, 286, 0, { w: 190, d: 178, color: '#92aba6' });
  put('sofa', 50, 275, 270, { w: 170, d: 82, color: '#ddaf8b' });
  put('round', 161, 287, 0, { w: 55, d: 55 });
  put('shelf', 161, 394, 180);
  put('plant', 465, 370);
  kitchen(468, 150, 166);
  put('fridge', 466, 33);
  bath([46, 470], [33, 603], [154, 614]);
  put('wardrobe', 465, 538, 90, { w: 172, clearance: 50 });
  put('shoes', 278, 620, 180);
  return plan;
}

function separateKitchen() {
  const { plan, wall, windowAt, put, kitchen, bath } = home(750, 640, 290, '#e1c4a4', [345, 510], [322, 225]);
  wall(398, 0, 398, 400);
  wall(0, 400, 398, 400, 290, 96, -1);
  wall(398, 400, 750, 400, 57, 92, -1);
  wall(240, 400, 240, 640, 30, 90);
  wall(574, 400, 574, 640, 32, 80, -1);
  windowAt('top', 81, 190);
  windowAt('right', 185, 114);
  windowAt('bottom', 80, 88);

  put('rug', 170, 163, 0, { w: 218, d: 248, color: '#eed9c0' });
  put('sofa', 55, 169, 270, { color: '#517a80' });
  put('round', 180, 155);
  put('console', 371, 88, 90, { d: 40 });
  put('plant', 49, 340);
  put('shelf', 169, 371, 180, { w: 130 });
  put('bed', 641, 92, 0, { d: 156 });
  put('nightstand', 719, 206);
  put('wardrobe', 652, 356, 180, { w: 174, clearance: 65 });

  kitchen(31, 552, 162);
  put('fridge', 33, 437);
  put('dining', 144, 594, 0, { w: 75, d: 74 });
  put('stool', 210, 598);
  bath([707, 454], [714, 585], [619, 616]);
  put('bench', 454, 612, 180);
  put('shoes', 304, 621, 180);
  return plan;
}

function family() {
  const { plan, wall, windowAt, put, kitchen, bath } = home(850, 800, 265, '#e5d8c4', [349, 566], [310, 161]);
  wall(445, 0, 445, 332);
  wall(0, 332, 445, 332, 301, 96, -1, -1);
  wall(445, 332, 850, 332, 45, 96, -1);
  wall(625, 570, 850, 570);
  wall(625, 570, 625, 800, 24, 90, -1);
  windowAt('top', 119, 181);
  windowAt('top', 497, 138);
  windowAt('left', 414, 195);
  windowAt('bottom', 106, 170);
  windowAt('right', 682, 78, 140);

  put('bed', 110, 138, 0, { d: 164 });
  put('nightstand', 34, 27);
  put('nightstand', 34, 251);
  put('wardrobe', 174, 292, 180, { w: 174, clearance: 34 });
  put('plant', 403, 39);
  put('bed', 734, 65, 0, { w: 200, d: 100, color: '#b3c8cc' });
  put('desk', 804, 224, 90, { w: 144, d: 69 });
  put('office', 736, 224, 90);
  put('wardrobe', 645, 291, 180, { w: 106, d: 54, clearance: 40 });
  put('rug', 609, 176, 0, { w: 90, d: 86, color: '#e4b575' });

  kitchen(819, 455, 204);
  put('fridge', 744, 372);
  put('dining', 550, 456, 90, { w: 80, d: 150 });
  for (const x of [496, 606])
    for (const y of [372, 540]) put('chair', x, y, y === 372 ? 0 : 180, { w: 48, d: 48 });
  bath([805, 622], [817, 747], [676, 772]);
  put('shoes', 566, 778, 180);
  put('shelf', 458, 778, 180);
  put('sofa', 192, 744, 180, { w: 255, d: 90, color: '#7d9490' });
  put('rug', 196, 630, 0, { w: 267, d: 208, color: '#cfb39c' });
  put('armchair', 60, 544, 245, { color: '#dfae73' });
  put('round', 195, 604);
  put('console', 160, 362, 0, { w: 185 });
  put('floorlamp', 34, 750);
  return plan;
}

function shared() {
  const { plan, wall, windowAt, put, kitchen, bath } = home(
    800,
    1100,
    305,
    '#d6be9e',
    [630, 608],
    [155, 570]
  );
  // Three private rooms on one side of the hall, shared rooms on the other.
  wall(0, 373, 325, 373);
  wall(0, 735, 325, 735);
  wall(325, 0, 325, 373, 200, 95, 1, -1);
  wall(325, 373, 325, 735, 162, 96);
  wall(325, 735, 325, 1100, 57, 95);
  wall(472, 500, 800, 500);
  wall(472, 850, 800, 850);
  wall(472, 0, 472, 500, 270, 100, -1);
  wall(472, 500, 472, 850, 40, 98, -1);
  wall(472, 850, 472, 1100, 30, 91, -1);
  windowAt('left', 142, 128);
  windowAt('left', 465, 140);
  windowAt('bottom', 75, 141);
  windowAt('top', 530, 150);
  windowAt('right', 306, 147);
  windowAt('right', 620, 102, 125);
  windowAt('bottom', 615, 86, 145);

  put('bed', 65, 118, 90, { d: 120 });
  put('desk', 221, 38, 0, { w: 120 });
  put('office', 222, 106);
  put('wardrobe', 81, 338, 180, { w: 140, d: 55, clearance: 46 });
  put('rug', 175, 227, 0, { w: 143, d: 110, color: '#91b4ad' });
  put('bed', 112, 432, 0, { w: 200, d: 96, color: '#c4d2df' });
  put('desk', 84, 695, 180, { w: 136, d: 60 });
  put('office', 73, 629, 180, { w: 55, d: 55 });
  put('wardrobe', 294, 685, 90, { w: 80, d: 50, clearance: 40 });
  put('bed', 115, 1038, 0, { w: 200, d: 104, color: '#c9b8a6' });
  put('desk', 38, 829, 270, { w: 131, d: 60 });
  put('office', 101, 827, 270);
  put('wardrobe', 288, 1000, 90, { w: 157, d: 52, clearance: 40 });

  put('shoes', 398, 20);
  put('sofa', 748, 147, 90, { w: 218, d: 87, color: '#a55942' });
  put('rug', 636, 139, 0, { w: 187, d: 245, color: '#ebdfbf' });
  put('round', 615, 144);
  put('console', 507, 103, 270, { d: 40 });
  put('dining', 662, 393, 90, { w: 75, d: 161 });
  for (const x of [620, 705])
    for (const y of [339, 459]) put('chair', x, y, y === 339 ? 0 : 180, { w: 45, d: 45 });
  kitchen(765, 642, 217);
  put('fridge', 766, 806);
  put('cabinet', 588, 802, 180, { w: 122, d: 70 });
  bath([744, 906], [759, 1036], [533, 1074]);
  put('washer', 644, 1067, 180);
  return plan;
}

export const examples = [
  {
    id: 'studio',
    rooms: 1,
    title: ['현관이 분리된 원룸', 'Studio with a hall', 'Studio mit Diele'],
    description: [
      '한 공간에 침대, 책상, 작은 주방이 있고 현관 옆에 욕실이 있어요.',
      'A bed, desk and kitchenette share one room. The bathroom opens off the hall.',
      'Bett, Schreibtisch und Küchenzeile teilen sich einen Raum. Das Bad liegt an der Diele.',
    ],
    prompt: [
      '통행 폭을 120cm로 바꾸고 현관에서 방으로 들어가는 문을 확인하세요.',
      'Set the route width to 120 cm and check the door from the hall.',
      'Stelle die Wegbreite auf 120 cm und prüfe die Tür von der Diele ins Zimmer.',
    ],
    create: studio,
  },
  {
    id: 'separate-kitchen',
    rooms: 2,
    title: ['분리형 주방', 'Separate kitchen', 'Separate Küche'],
    description: [
      '중앙 현관에서 거실, 침실, 주방, 욕실로 각각 들어갈 수 있어요.',
      'The living room, bedroom, kitchen and bathroom all open onto a central hall.',
      'Vom zentralen Flur gehen Wohnzimmer, Schlafzimmer, Küche und Bad ab.',
    ],
    prompt: [
      '현관 벤치를 거실 문 앞으로 옮기고 통로가 막히는지 확인하세요.',
      'Move the hall bench in front of the living room door and check the route.',
      'Schiebe die Flurbank vor die Wohnzimmertür und prüfe den Weg.',
    ],
    create: separateKitchen,
  },
  {
    id: 'family',
    rooms: 3,
    title: ['아이 방이 있는 집', 'Family living space', 'Offene Wohnküche'],
    description: [
      '거실과 주방이 이어지고, 안방과 아이 방이 나란히 있어요.',
      'The main bedroom and the child’s room open onto the living and dining area.',
      'Vom offenen Wohn- und Essbereich geht es ins Schlafzimmer und ins Kinderzimmer.',
    ],
    prompt: [
      '안락의자를 안방 문 안쪽에 놓고 문이 끝까지 열리는지 확인하세요.',
      'Place the armchair just inside the main bedroom and check the door swing.',
      'Stelle den Sessel hinter die Schlafzimmertür und prüfe, ob sie ganz aufgeht.',
    ],
    create: family,
  },
  {
    id: 'shared',
    rooms: 4,
    title: ['셰어하우스', 'Shared flat', 'Wohngemeinschaft'],
    description: [
      '긴 복도를 사이에 두고 개인실 세 개와 공용 거실, 주방, 욕실이 마주 봐요.',
      'Three private rooms face the shared lounge, kitchen and bathroom across a long hall.',
      'Drei WG-Zimmer liegen gegenüber von Wohnzimmer, Küche und Bad an einem langen Flur.',
    ],
    prompt: [
      '통행 폭을 바꿔 가며 주방에서 가운데 개인실까지 문 두 개를 통과해 보세요.',
      'Try different widths through both doors from the kitchen to the middle bedroom.',
      'Teste verschiedene Wegbreiten durch beide Türen von der Küche ins mittlere WG-Zimmer.',
    ],
    create: shared,
  },
];
