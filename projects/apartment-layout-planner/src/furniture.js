import { Group } from 'three';
import { make_kit, build_soft, build_hard } from './models.js';
import { extra_svg, furniture_svg } from './illustrations.js';
import {
  build_stool,
  stool_svg,
  build_divider,
  divider_svg,
  build_wood_armchair,
  wood_armchair_svg,
  build_audio_object,
  audio_object_art,
  build_bass_gear,
  bass_gear_art,
} from './details.js';

/**
 * @typedef {{type: string, w: number, d: number, h: number, color: string}} Piece
 * @typedef {Piece & {group: string, ko: string, en: string, de: string}} Template
 */

/** Editable starter dimensions in centimetres, including the accessories shown.
 * @type {Template[]}
 */
export const catalog = [
  ['living', 'sofa', '소파', 'Sofa', 'Sofa', 210, 92, 83, '#d7c9b9'],
  ['living', 'armchair', '안락의자', 'Armchair', 'Sessel', 84, 85, 88, '#89a69a'],
  ['living', 'round', '원형 테이블', 'Coffee table', 'Couchtisch', 75, 75, 40, '#ab8569'],
  ['living', 'sectional', '코너 소파', 'Corner sofa', 'Ecksofa', 200, 275, 82, '#e0cfb7'],
  ['living', 'dining', '식탁', 'Dining table', 'Esstisch', 85, 155, 75, '#d8a87a'],
  ['living', 'chair', '식탁 의자', 'Dining chair', 'Esszimmerstuhl', 52, 55, 82, '#947668'],
  ['living', 'console', 'TV장', 'TV bench', 'TV-Bank', 150, 42, 48, '#ba956c'],
  ['living', 'tv', '텔레비전', 'Television', 'Fernseher', 112, 24, 70, '#333738'],
  ['living', 'rocker', '흔들의자', 'Rocking chair', 'Schaukelstuhl', 73, 98, 102, '#e8dbca'],
  ['living', 'spindle', '나무 팔걸이의자', 'Spindle chair', 'Holzsessel', 72, 76, 82, '#955b41'],
  ['work', 'desk', '업무용 책상', 'Work desk', 'Schreibtisch', 140, 70, 120, '#c79869'],
  ['work', 'office', '사무용 의자', 'Office chair', 'Bürostuhl', 65, 65, 114, '#525e65'],
  ['work', 'shelf', '낮은 책장', 'Low shelf', 'Niedriges Regal', 90, 35, 55, '#c49f7d'],
  ['work', 'divider', '파티션 선반', 'Room divider', 'Raumteiler', 110, 32, 90, '#c7ae89'],
  ['work', 'cabinet', '수납장', 'Cabinet', 'Schrank', 90, 42, 100, '#c2b9a7'],
  ['bed', 'bed', '더블 침대', 'Double bed', 'Doppelbett', 205, 165, 100, '#eadfce'],
  ['bed', 'nightstand', '협탁', 'Bedside table', 'Nachttisch', 45, 40, 90, '#736658'],
  ['bed', 'wardrobe', '옷장', 'Wardrobe', 'Kleiderschrank', 150, 60, 220, '#e5e0d6'],
  ['bed', 'vanity', '화장대', 'Dressing table', 'Schminktisch', 95, 50, 140, '#d6a886'],
  ['bed', 'rack', '행거', 'Clothes rack', 'Kleiderständer', 100, 50, 160, '#a58063'],
  ['bed', 'bench', '수납 벤치', 'Storage bench', 'Sitzbank', 105, 45, 42, '#cec1b5'],
  ['utility', 'island', '주방 아일랜드', 'Kitchen island', 'Kücheninsel', 90, 160, 98, '#656866'],
  ['utility', 'stool', '바 스툴', 'Bar stool', 'Barhocker', 40, 40, 65, '#cc9263'],
  ['utility', 'fridge', '냉장고', 'Fridge', 'Kühlschrank', 65, 60, 180, '#e2e4e6'],
  ['utility', 'washer', '세탁기', 'Washer', 'Waschmaschine', 60, 60, 85, '#e1e2dd'],
  ['utility', 'towelbar', '수건걸이', 'Towel rail', 'Handtuchstange', 60, 7, 120, '#484947'],
  ['utility', 'shoes', '신발장', 'Shoe cabinet', 'Schuhschrank', 75, 32, 95, '#b29074'],
  ['utility', 'coat', '스탠드 옷걸이', 'Coat stand', 'Garderobe', 46, 46, 175, '#a67e59'],
  ['utility', 'rectangle', '직사각형', 'Box', 'Quader', 100, 50, 75, '#bd9a79'],
  ['utility', 'ellipse', '타원형', 'Cylinder', 'Zylinder', 50, 50, 50, '#a8b7b0'],
  ['decor', 'rug', '러그', 'Rug', 'Teppich', 160, 230, 1, '#e0d2b9'],
  ['decor', 'plant', '화분', 'Plant', 'Pflanze', 45, 45, 90, '#74926a'],
  ['decor', 'floorlamp', '장스탠드', 'Floor lamp', 'Stehlampe', 52, 52, 155, '#be7652'],
  ['decor', 'cushion', '방석', 'Floor cushion', 'Sitzkissen', 50, 50, 10, '#9bae9c'],
  ['decor', 'speaker', '스피커', 'Speaker', 'Lautsprecher', 40, 21, 22, '#e8dec9'],
  ['decor', 'bass', '베이스기타', 'Bass on stand', 'Bass mit Ständer', 45, 42, 122, '#bb6532'],
  ['decor', 'bassamp', '악기 앰프', 'Amplifier', 'Verstärker', 40, 30, 42, '#39383d'],
].map(([group, type, ko, en, de, w, d, h, color]) => ({ group, type, ko, en, de, w, d, h, color }));

const templates = new Map(catalog.map((o) => [o.type, o]));
const upholstered = new Set([
  'sectional',
  'sofa',
  'rocker',
  'armchair',
  'chair',
  'office',
  'bed',
  'bench',
  'cushion',
  'floorlamp',
  'round',
  'plant',
]);
const additional_icons = new Set(['armchair', 'office', 'vanity', 'tv', 'console', 'shoes', 'coat', 'rack']);

// Only finite numeric geometry and literal colour tokens can reach markup and mesh constructors.
function normalise(piece) {
  const base = templates.get(piece?.type) ?? templates.get('rectangle');
  function length(value, fallback) {
    return Number.isFinite(value) && value > 0 && value <= 10000 ? value : fallback;
  }
  return {
    type: base.type,
    w: length(piece?.w, base.w),
    d: length(piece?.d, base.d),
    h: length(piece?.h, base.h),
    color: typeof piece?.color === 'string' && /^#[a-f0-9]{6}$/i.test(piece.color) ? piece.color : base.color,
  };
}

/**
 * Draw a top-down symbol for the specified footprint.
 * @param {Piece} piece Dimensions and finish.
 * @returns {string} SVG fragment in the local box [0, w] by [0, d].
 */
export function art(piece) {
  const o = normalise(piece);
  const { type, w, d, color } = o;
  switch (type) {
    case 'stool':
      return stool_svg(w, d, color);
    case 'spindle':
      return wood_armchair_svg(w, d, color);
    case 'shelf':
    case 'divider':
      return divider_svg(o);
    case 'bass':
      return bass_gear_art(o);
    case 'speaker':
    case 'bassamp':
      return audio_object_art(o);
    case 'towelbar':
      return `<g transform="scale(${w / 60} ${d / 7})"><rect width="60" height="7" fill="transparent"/>
        <path d="M2 0V5H58V0" fill="none" stroke="${color}" stroke-width="2.8"/>
        <rect x="7" y="3" width="46" height="4" rx=".7" fill="#809d93" stroke="#344941" stroke-width=".6"/></g>`;
    default:
      return additional_icons.has(type)
        ? extra_svg(type, w, d, color)
        : furniture_svg(type === 'cabinet' ? 'wardrobe' : type, w, d, color);
  }
}

// Height is the top edge of the rail above the floor, including the hanging textile.
function towel_rail(o, kit) {
  const { w, d, h, color } = o;
  const r = Math.min(1, d / 7, w / 24, h / 12);
  for (const x of [w * 0.04, w * 0.96]) {
    kit.rod([x, h - r, 0], [x, h - r, d * 0.68], r, color);
  }
  kit.rod([w * 0.02, h - r, d * 0.68], [w * 0.98, h - r, d * 0.68], r, color);
  const length = Math.min(h * 0.68, 75);
  kit.box(w / 2, h - length / 2, d * 0.74, w * 0.76, length, d * 0.36, '#809d93', 0.4);
  for (const fraction of [0.86, 0.9]) {
    kit.box(w / 2, h - fraction * length, d * 0.94, w * 0.75, length * 0.014, d * 0.06, '#bfcec4');
  }
}

/**
 * Create a disposable, unrotated furniture model centered at the origin on the floor.
 * @param {Piece} piece Dimensions and finish. Placement is applied by the caller.
 * @returns {Group} Mesh group in centimetres with Y up.
 */
export function build_piece(piece) {
  const requested = normalise(piece);
  // Build tilted components in their native frame before stretching the entire model.
  // A towel rail keeps its physical hanging length as the mounting height changes.
  const o =
    requested.type === 'towelbar' ? requested : { ...templates.get(requested.type), color: requested.color };
  const group = new Group();
  const local = new Group();
  local.position.set(-requested.w / 2, 0, -requested.d / 2);
  group.add(local);
  const kit = make_kit(local);
  switch (o.type) {
    case 'stool':
      build_stool(o, kit);
      break;
    case 'spindle':
      build_wood_armchair(o, kit);
      break;
    case 'divider':
    case 'shelf':
      build_divider(o, kit);
      break;
    case 'speaker':
    case 'bassamp':
      build_audio_object(o, kit, local);
      break;
    case 'bass':
      build_bass_gear(o, kit, local);
      break;
    case 'towelbar':
      towel_rail(o, kit);
      break;
    default:
      (upholstered.has(o.type) ? build_soft : build_hard)(o, kit);
  }
  local.scale.x *= requested.w / o.w;
  local.scale.y *= requested.h / o.h;
  local.scale.z *= requested.d / o.d;
  return group;
}
