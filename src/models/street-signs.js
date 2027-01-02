import * as THREE from 'three';
import { cityHeight } from './site-plan.js';
import { ashlarTexture } from '../textures/stone-textures.js';

// OSM way IDs, edge index, distance along edge and outward bearing. These
// are representative wall positions, not surveyed plaque locations.
export const streets = [
  [
    'רחוב משגב לדך',
    'طريق مسجاف لداخ',
    'MISGAV LADAKH ST.',
    [
      [1393310551, 5, 6, 4.829],
      [1393310555, 1, 9.0, 1.542], // adjacent standing lane facade; archaeological ruins cannot support a 2.45m plaque
      [1393351608, 2, 24.22, 0.076],
      [1544667240, 4, 11.28, 6.05],
    ],
  ],
  [
    'רחוב השלשלת',
    'طريق باب السلسلة',
    'BAB EL-SILSILA ST.',
    [
      [1393371471, 0, 8.18, 3.309],
      [1393364241, 2, 0.85, 0.109],
      [1393388455, 4, 5.34, 0.207],
    ],
  ],
  [
    'רחוב דוד',
    'طريق داود',
    'DAVID ST.',
    [
      [1393364219, 2, 0.85, 0.07],
      [126781854, 4, 5.25, -3.125],
    ],
  ],
  [
    'רחוב הנוצרים',
    'طريق النصارى',
    'CHRISTIAN QUARTER ST.',
    [
      [1393928810, 1, 7.06, 1.609],
      [1392903886, 1, 2.78, 1.651],
      [620317528, 1, 14.25, -1.558],
    ],
  ],
  [
    'רחוב הגיא',
    'طريق الواد',
    'EL-WAD ST.',
    [
      [1393135551, 3, 6.32, 5.48],
      [1394466520, 7, 0.85, 5.4],
    ],
  ],
  [
    'ויה דולורוזה',
    'طريق الآلام',
    'VIA DOLOROSA',
    [
      [1548485164, 0, 33.94, 3.292],
      [744679915, 2, 21.33, 0.172],
      [1392900998, 3, 4.41, 4.865],
    ],
  ],
  [
    'רחוב שער האריות',
    'طريق باب الأسباط',
    'LIONS’ GATE ST.',
    [
      [288395736, 0, 7.35, 1.583],
      [1393165953, 2, 1.22, 0.038],
    ],
  ],
];

function tile(lines) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f3f1e7';
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#bbb7ac';
  for (let i = 1; i < 4; i++) ctx.fillRect(i * 128, 0, 2, 384);
  for (let i = 1; i < 3; i++) ctx.fillRect(0, i * 128, 512, 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#192748';
  lines.forEach((line, i) => {
    ctx.direction = i === 2 ? 'ltr' : 'rtl';
    ctx.font = ['bold 86px Arial, sans-serif', 'bold 91px Arial, sans-serif', 'bold 93px Arial, sans-serif'][
      i
    ];
    ctx.fillText(line, 256, i * 128 + 68, 472);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map });
}

export function mount(points, [, edge, t, angle]) {
  const [x, z] = points[edge];
  const [u, v] = points[(edge + 1) % points.length];
  const f = t / Math.hypot(u - x, v - z);
  return [x + (u - x) * f, z + (v - z) * f, angle];
}

export function addStreetSigns(parent, b, blocks) {
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const frame = b.material(0xe4d6ba);
  frame.map = ashlarTexture();
  const face = new THREE.PlaneGeometry(0.84, 0.63);
  const signs = new THREE.Group();
  signs.userData.noCollision = true;
  parent.add(signs);
  b.use(signs);
  for (const [he, ar, en, anchors] of streets) {
    const glaze = tile([he, ar, en]);
    for (const anchor of anchors) {
      const block = byId.get(anchor[0]);
      if (!block) continue;
      const [x, z, a] = mount(block.points, anchor);
      const y = cityHeight(x, z) + 2.45;
      const dx = Math.sin(a),
        dz = Math.cos(a);
      b.box(frame, x + dx * 0.08, y, z + dz * 0.08, 1.08, 0.88, 0.2, a);
      b.box(b.ashlar, x + dx * 0.18, y, z + dz * 0.18, 0.91, 0.7, 0.025, a);
      const plaque = new THREE.Mesh(face, glaze);
      plaque.name = en;
      plaque.position.set(x + dx * 0.195, y, z + dz * 0.195);
      plaque.rotation.y = a;
      signs.add(plaque);
    }
  }
  b.flushParts();
}
