import { modelPath } from '../src/models/catalog/path.js';
// Freestanding architectural studies. Dimensions are compositional units, not surveys.
import * as T from 'three';
import { decorateNativeMaterials } from './native-material-textures.mjs';
import { texture, surface } from './model-textures.mjs';
import { actorScenes } from './actors.mjs';
import { nativeScenes } from './native-scenes.mjs';
import { passageScene } from './passage-scenes.mjs';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const dir = new URL('../src/models/catalog/', import.meta.url);
const { models } = JSON.parse(await readFile(new URL('index.json', dir)));
// GLTFExporter uses the browser FileReader interface for binary exports.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const stone = 0xd8bd92,
  cream = 0xf6e4be,
  sand = 0xb99b71,
  iron = 0x394952;
const gold = 0xe9ac35,
  blue = 0x21678b,
  cedar = 0x895532,
  red = 0xab5940;
const green = 0x567143,
  water = 0x4e99a3,
  shadow = 0x483b33;
const pi = Math.PI;
const cube = new T.BoxGeometry();
const cap = new T.SphereGeometry(1, 24, 10, 0, 2 * pi, 0, pi / 2);
const onion = new T.LatheGeometry(
  [
    [0.72, 0],
    [1, 0.4],
    [0.94, 0.76],
    [0.57, 1.1],
    [0.17, 1.45],
    [0, 1.8],
  ].map(([x, y]) => new T.Vector2(x, y)),
  20,
);
const cylinders = new Map(),
  materials = new Map();
function repeat(n, fn) {
  for (let i = 0; i < n; i++) fn(i, i - (n - 1) / 2);
}

function study(id, { form, count: n }, phase) {
  const scene = new T.Scene();
  scene.name = phase;
  scene.userData = { landmark: id, interpretation: 'Schematic study, not to scale' };
  // Vary the palette and proportions of repeated vernacular forms deterministically.
  const seed = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);
  const ashlar = [stone, 0xe5cba2, 0xecd7b6, 0xcdae87, 0xdec7a8][seed % 5];
  const w = 7 + (seed % 6) + (seed % 17) / 20,
    d = 5 + ((seed >> 4) & 3) + (seed % 23) / 20;
  const reduced = phase === 'reduced',
    extended = phase === 'extended';
  function mesh(geometry, color, x, y, z, a, b, c) {
    const finish =
      color === blue
        ? 'glazed-tile'
        : color === gold || color === iron
          ? 'metal'
          : color === red
            ? 'terracotta'
            : color === cedar
              ? 'cedar'
              : color === water
                ? 'water'
                : color === green
                  ? 'foliage'
                  : 'limestone';
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({
          color: color === blue ? 0xffffff : color,
          name: finish,
          map: texture(finish),
          roughness: color === gold ? 0.32 : 0.85,
          metalness: color === gold ? 0.55 : 0,
        }),
      );
    const m = new T.Mesh(surface(geometry, a, b, c), materials.get(color));
    m.position.set(x, y, z);
    m.scale.set(a, b, c);
    scene.add(m);
    return m;
  }
  function box(x, y, z, a, b, c, color = ashlar) {
    return mesh(cube, color, x, y + b / 2, z, a, b, c);
  }
  function drum(x, y, z, r, h, color = stone, sides = 20, taper = 1) {
    const key = sides + ':' + taper;
    if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(taper, 1, 1, sides));
    return mesh(cylinders.get(key), color, x, y + h / 2, z, r, h, r);
  }
  function dome(x, y, z, r, color = iron, h = r) {
    drum(x, y, z, r * 1.04, 0.25, cream);
    mesh(cap, color, x, y + 0.25, z, r, h, r);
    drum(x, y + h + 0.2, z, 0.07, 0.5, gold);
  }
  function pillar(x, y, z, h) {
    drum(x, y, z, 0.24, h, cream, 12);
    for (const offset of [0, h - 0.24]) box(x, y + offset, z, 0.7, 0.24, 0.7, sand);
  }
  function arcade(x, y, z, bays, span = 3, depth = 0.8) {
    const r = span / 2;
    repeat(bays + 1, (_, j) => pillar(x + j * span, y, z, 2.5));
    repeat(bays, (_, j) =>
      repeat(11, (i) => {
        const angle = (pi * (i + 0.5)) / 11;
        box(
          x + j * span + r * Math.cos(angle),
          y + 2.5 + r * Math.sin(angle) - span * 0.082,
          z,
          0.38,
          span * 0.164,
          depth,
          i === 5 ? cream : ashlar,
        ).rotation.z = angle;
      }),
    );
    if (phase !== 'memorial-arch') box(x, y + 2.6 + r, z, bays * span + 0.6, 0.24, depth + 0.2, cream);
  }
  function facade(x, y, z, width, depth, floors, bays = 3) {
    const h = 3 * floors;
    box(x, y, z, width, h, depth);
    if (phase !== 'roofless') box(x, y + h, z, width + 0.34, 0.27, depth + 0.34, cream);
    repeat(floors, (i) => {
      box(x, y + 3 * i, z, width + 0.15, 0.18, depth + 0.15, sand);
      repeat(bays, (b, j) => {
        const door = i === 0 && b === Math.floor(bays / 2);
        const xx = x + (j * width) / bays,
          yy = y + i * 3 + (door ? 0 : 1),
          zz = z + depth / 2;
        box(xx, yy, zz, 0.85, door ? 2 : 1, 0.12, door ? cedar : iron);
        box(xx, y + i * 3 + 2, zz, 1.06, 0.17, 0.28, cream);
      });
      for (const side of [-1, 1])
        repeat(Math.max(1, Math.floor(depth / 2.4)), (_, j) => {
          box(x + (side * width) / 2, y + i * 3 + 1, z + j * 2.2, 0.1, 1, 0.76, iron);
        });
    });
    return y + h + 0.27;
  }
  function tower(x, z, h, r = 1.6) {
    box(x, 0, z, 2 * r, h, 2 * r);
    box(x, h - 0.5, z, 2 * r + 0.4, 0.5, 2 * r + 0.4, cream);
    for (const side of [-1, 1]) {
      repeat(3, (_, j) => box(x + j * r * 0.8, h, z + side * (r - 0.23), 0.55, 0.68, 0.55));
      box(x + side * (r - 0.23), h, z, 0.55, 0.68, 0.55);
      box(x, h * 0.65, z + side * r, 0.24, 1.12, 0.1, shadow);
    }
  }
  function stairs(x, z, steps, width, rise = 0.25) {
    repeat(steps, (i) => box(x, 0, z - i * 0.48, width, (i + 1) * rise, 0.5, i % 2 ? cream : stone));
  }
  function tree(x, y, z) {
    drum(x, y, z, 0.13, 1.4, cedar, 7);
    drum(x, y + 1, z, 0.58, 2.9, green, 9, 0.04);
  }
  function ruins() {
    repeat(5, (i, j) => {
      box(j * 2, 0, -3, 1.98, 1 + ((i * 7) % 5) * 0.51, 0.8);
      for (const side of [-1, 1]) box(side * 4.6, 0, j * 1.5, 0.8, 0.4 + ((i * 3) % 4) * 0.4, 1.48);
    });
    repeat(18, (i) => {
      const x = (((seed % 37) + i * 13) % 37) / 4 - 4.5;
      box(x, 0, ((i * 19) % 31) / 4 - 2, 0.83, 0.47, 0.6, i % 2 ? sand : ashlar).rotation.y = i;
    });
  }
  if (phase === 'earlier') {
    facade(0, 0, 0, w * 0.8, d, 1, 3);
    return scene;
  }
  if (phase === 'ruins') {
    ruins();
    return scene;
  }
  if (phase === 'cornerstone') {
    box(0, 0, 0, 4, 0.5, 3);
    box(0, 0.5, 0, 2.5, 1.5, 1.5, cream);
    box(0, 1, 0.76, 1.7, 0.6, 0.08, iron);
    return scene;
  }
  if (phase === 'byzantine' || phase === 'chapel') {
    const aisles = phase === 'chapel' ? 1 : 3;
    facade(0, 0, 0, aisles * 3, d, 1, aisles);
    drum(0, 0, -d / 2, 1.4, 3.2);
    arcade(0, 0, d / 2 + 1, aisles);
    box(0, 3.27, 0, 2.8, 1.5, d, cream);
    return scene;
  }
  switch (form) {
    case 'shrine':
    case 'canopy': {
      const rock = id === 'dome-of-the-rock',
        open = form === 'canopy' || phase === 'open';
      const r = rock ? 8 : id === 'spirits' ? 2.7 : id === 'prophet' ? 2.2 : id === 'solomon-dome' ? 3.6 : 4;
      const h = rock ? 5 : id === 'kilaniyya' ? 6 : 3,
        sides = phase === 'twenty-columns' ? 14 : n;
      if (open) {
        repeat(sides, (i) =>
          pillar(r * Math.sin((i * 2 * pi) / sides), 0, r * Math.cos((i * 2 * pi) / sides), h),
        );
        if (id === 'dome-of-the-chain')
          repeat(6, (i) => pillar(2 * Math.sin((i * pi) / 3), 0, 2 * Math.cos((i * pi) / 3), h));
      } else {
        drum(0, 0, 0, r, h, ashlar, n);
        if (phase === 'lower-walls') {
          repeat(4, (i) => {
            const angle = ((i * 2 + 0.5) * pi) / 4;
            const edge = r * Math.cos(pi / 8);
            box(edge * Math.sin(angle), 0, edge * Math.cos(angle), 1.35, 2.5, 0.23, cedar).rotation.y = angle;
          });
          break;
        }
        if (rock) drum(0, 2, 0, r + 0.03, 3, phase === 'mosaic' ? green : blue, 8);
        repeat(sides, (i) => {
          const angle = ((i + 0.5) * 2 * pi) / n;
          const edge = r * Math.cos(pi / n);
          repeat(rock ? 7 : 3, (_, j) => {
            const dx = j * (rock ? 0.82 : 1.1);
            box(
              edge * Math.sin(angle) + dx * Math.cos(angle),
              h - 1.65,
              edge * Math.cos(angle) - dx * Math.sin(angle),
              0.43,
              1.14,
              0.15,
              iron,
            ).rotation.y = angle;
          });
          if (i % 2 === 0)
            box(edge * Math.sin(angle), 0, edge * Math.cos(angle), 1.35, 2.5, 0.23, cedar).rotation.y = angle;
        });
      }
      drum(0, h, 0, r + 0.22, 0.3, cream, sides);
      if (!open || phase !== 'open') {
        drum(0, h + 0.3, 0, r * 0.59, r * 0.28, rock ? blue : sand, 24);
        dome(0, h + 0.3 + r * 0.28, 0, r * 0.61, rock && phase === 'representative' ? gold : iron);
      }
      break;
    }
    case 'temple': {
      if (phase === 'altar') box(0, 0.8, 6, 2, 1, 2, stone);
      const early = phase === 'early' || phase === 'altar' || id === 'first-temple';
      box(0, 0, 0, 18, 0.8, 19, sand);
      box(0, 0.8, -3, 7, 7, 11, cream);
      box(0, 7.8, -3, 7.5, 0.5, 11.5, gold);
      box(0, 0.8, 2.5, early ? 8 : 12, early ? 8 : 10, 2, cream);
      box(0, 1, 3.53, 3, 6, 0.24, gold);
      box(0, 1, 3.7, 2.2, 5.5, 0.2, shadow);
      for (const side of [-1, 1]) {
        pillar(side * 2.4, 0.8, 4, 6);
        if (phase === 'no-porticoes') continue;
        repeat(n, (_, j) => pillar(side * 8, 0.8, (j * 15) / n, 3));
        box(side * 8, 3.8, 0, 1, 0.4, 16, stone);
      }
      box(0, early ? 8.8 : 10.8, 2.5, early ? 8.5 : 12.5, 0.42, 2.5, gold);
      stairs(0, 11, 4, 7, 0.2);
      break;
    }
    case 'mosque':
    case 'basilica':
    case 'gethsemane':
    case 'church':
    case 'onion':
    case 'synagogue':
    case 'sepulchre':
    case 'rotunda': {
      const bays =
        phase === 'fifteen-aisles'
          ? 15
          : phase === 'expanded'
            ? 9
            : phase === 'timber'
              ? 3
              : form === 'mosque'
                ? n
                : form === 'gethsemane'
                  ? 3
                  : Math.min(n, 5);
      const width = bays * 2.6 + (extended ? 6 : 2),
        depth = form === 'rotunda' ? 7 : d + 5;
      const y = facade(0, 0, 0, width, depth, reduced || phase === 'timber' ? 1 : 2, bays);
      if (phase === 'roofless') {
        if (form === 'sepulchre') drum(-5, 0, 0, 4.35, y, ashlar);
        break;
      }
      if (phase === 'timber') {
        box(0, y, 0, width + 1, 0.5, depth + 1, cedar);
        break;
      }
      if (id === 'absalom') {
        scene.clear();
        facade(0, 0, 0, 5, 5, 1, 3);
        drum(0, 3.27, 0, 2.4, 2, cream);
        drum(0, 5.27, 0, 2.6, 4.6, ashlar, 24, 0.08);
      } else if (form === 'gethsemane') {
        repeat(4, (_, j) => repeat(3, (_, k) => dome(k * 2.96, y, j * 2.83, 1.38, iron, 0.67)));
        arcade(0, 0, depth / 2 + 1, 3);
      } else if (form === 'onion') {
        repeat(n, (i) => {
          const a = (2 * pi * i) / (n - 1),
            x = i ? 4 * Math.sin(a) : 0,
            z = i ? 4 * Math.cos(a) : 0;
          const r = i ? 1.12 : 1.76,
            height = i ? 2 : 4;
          drum(x, y, z, r * 0.8, height, cream, 8);
          mesh(onion, id === 'mary-magdalene' ? gold : green, x, y + height, z, r, r, r);
          drum(x, y + height + 1.7 * r, z, 0.05, 0.7, gold);
        });
      } else if (form === 'church') {
        const height = id === 'augusta-victoria' ? (phase === 'tall-spire' ? 23 : 19) : n + 7;
        tower(-width / 2 - 1.4, depth / 3, height);
        drum(-width / 2 - 1.4, height + 0.55, depth / 3, 2, 4, red, 4, 0.01).rotation.y = pi / 4;
        box(0, y, 0, width * 0.5, 1, depth, red);
        if (id === 'augusta-victoria') facade(width / 2 + 5, 0, -3, 10, 6, reduced ? 1 : 2, 5);
      } else if (form === 'basilica') {
        box(0, y, 0, width * 0.46, 1.8, depth, cream);
        box(0, y + 1.8, 0, width * 0.5, 0.3, depth + 0.3, red);
        drum(0, 0, -depth / 2, width * 0.22, y, ashlar);
        arcade(0, 0, depth / 2 + 1, bays, width / bays);
      } else {
        const r = Math.min(4, width * 0.38);
        drum(0, y, -1, r, 1.5, stone, 16);
        dome(0, y + 1.5, -1, r, form === 'synagogue' ? cream : iron);
        if (form === 'mosque') arcade(0, 0, depth / 2 + 1, bays, 2.6);
        if (form === 'sepulchre') {
          drum(-5, 0, 0, 4.35, y, ashlar);
          if (phase !== 'lost-dome') dome(-5, y, 0, 4.35);
          if (phase !== 'early') tower(4, 3, phase === 'high-belfry' ? 15 : phase === 'shortened' ? 13 : 9);
        }
        if (id === 'dormition')
          repeat(4, (i) => tower(4.6 * Math.sin((i * pi) / 2), 4.6 * Math.cos((i * pi) / 2), 9, 1));
        if (id === 'hurva') {
          repeat(8, (i) => {
            const angle = (i * pi) / 4;
            box(r * Math.sin(angle), y + 0.23, -1 + r * Math.cos(angle), 0.64, 0.98, 0.14, iron).rotation.y =
              angle;
          });
          for (const side of [-1, 1]) {
            repeat(4, (_, j) => pillar(side * (width / 2 + 0.28), 0, (j * depth) / 4, 6));
            pillar(side * (width / 2 - 0.32), 0, depth / 2 + 0.24, 6);
          }
        }
        if (phase === 'memorial-arch') {
          scene.clear();
          arcade(0, 0, 0, 1, 11);
        }
      }
      break;
    }
    case 'gate': {
      const span = phase === 'widened' ? 5 : 2.6 + (seed % 37) / 32;
      if (phase === 'roman') {
        arcade(0, 0, 0, 3, 3, 2);
        break;
      }
      if (phase === 'outer-works') {
        arcade(0, 0, 5, 1, 4, 2);
        tower(-4, 5, 6);
      }
      if (phase === 'synagogue') facade(0, 0, -4, 6, 4, 1);
      if (phase === 'one-closed') box(span / 2, 0, 0, span, 3.6, 0.5, cedar);
      if (id === 'cotton-gate') {
        box(0, 4.7, 0, 4, 2, 2, cream);
        box(0, 5.1, 1, 0.63, 0.83, 0.15, phase === 'blocked-window' ? sand : iron);
      }
      if (id === 'ablution-gate') drum(2, 0, 3, 1, 0.65, water);
      if (id === 'barclays-gate') box(0, 0, 0, span, 4, 0.44, sand);
      if (id === 'warrens-gate') stairs(0, 4, 7, 3);
      if (id === 'zion-gate') box(0, 4.6, 0, 3, 0.7, 2.4, cream);
      arcade(0, 0, 0, n, span, 2);
      for (const side of [-1, 1]) {
        tower(side * ((n * span) / 2 + 1.9), 0, id === 'damascus-gate' ? 8 : 5.6, 1.75);
        if (phase !== 'breach' || side < 0) box(side * ((n * span) / 2 + 6), 0, 0, 5, 4, 1.6);
      }
      if (phase === 'sealed' || phase === 'barrier')
        box(0, 0, 0, n * span, 3.8, 0.5, phase === 'sealed' ? sand : iron);
      break;
    }
    case 'arch':
    case 'aqueduct':
    case 'vault':
    case 'tunnel': {
      const bays = form === 'tunnel' ? 1 : n;
      const depth = form === 'vault' || form === 'tunnel' ? d : 1;
      const span = bays === 1 ? 5 : id === 'ecce-homo' ? 4 : id === 'western-arcade' ? 3.5 : 3;
      arcade(0, 0, 0, bays, span, depth);
      if (phase === 'exit') stairs(0, depth / 2 + 4, 9, 3);
      if (depth > 1)
        for (const side of [-1, 1]) box(side * (bays === 1 ? 2.5 : 1.5 * bays), 0, 0, 0.56, 2.5, depth);
      if (id === 'robinsons-arch') stairs(4, 7, 15, 3, 0.34);
      if (id === 'wilsons-arch') box(0, 5.33, 0, 7, 0.65, 3);
      break;
    }
    case 'wall':
    case 'citadel':
    case 'platform': {
      const platform = form === 'platform';
      const width = n * 2.4,
        height = platform ? 1 : phase === 'lower-walls' ? 2 : 4;
      repeat(height, (i) =>
        repeat(
          n,
          (_, j) =>
            (phase !== 'breach' || j !== 0 || i < 2) &&
            box(j * 2.4, i, 0, 2.38, 0.98, platform ? 12 : 1.65, i % 2 ? stone : ashlar),
        ),
      );
      if (form === 'citadel' || phase === 'fortified') {
        for (const side of [-1, 1]) {
          box((side * width) / 2, 0, -4, 1, 4, 8);
          for (const z of [0, -8])
            if (phase !== 'lost-tower' || side < 0 || z < 0)
              tower((side * width) / 2, z, 6 + (side + 1), 1.38);
        }
        box(0, 0, -8, width, 4, 1.6);
        if (id === 'tower-of-david') drum(0, 0, -4, 1.1, 11, cream, 12);
      } else if (!platform && id !== 'western-wall') {
        repeat(
          n * 2,
          (_, j) => (phase !== 'breach' || Math.abs(j) > 0.5) && box(j * 1.2, 4, 0, 0.64, 0.7, 1.5),
        );
      }
      if (phase === 'lane') facade(0, 0, 6, width, 4, 1, 7);
      if (platform) stairs(0, 7.7, 4, 6);
      break;
    }
    case 'tower':
    case 'minaret':
    case 'lookout': {
      const h = 3 * n;
      if (form === 'minaret') {
        if (id === 'tribes-minaret') drum(0, 0, 0, 1.3, h, ashlar);
        else box(0, 0, 0, 2.5, h, 2.5);
        drum(0, h, 0, 1.9, 0.5, cream, 12);
        drum(0, h + 0.5, 0, 1, 2, sand, 12);
        if (phase === 'bulb') mesh(onion, iron, 0, h + 2.5, 0, 1, 1, 1);
        else dome(0, h + 2.5, 0, phase === 'canopy' ? 1.65 : 1);
      } else if (form === 'lookout') {
        drum(0, 0, 0, 1, h, ashlar, 12);
        drum(0, h, 0, 2.7, 2.5, cream, 12);
        drum(0, h + 2.5, 0, 2.9, 0.45, iron);
      } else {
        tower(0, 0, h);
        if (id === 'jaffa-clock') {
          drum(0, h - 2, 1.66, 0.9, 0.18, cream).rotation.x = pi / 2;
          box(0, h - 2, 1.8, 0.1, 0.72, 0.06, iron);
          box(0.22, h - 2, 1.8, 0.5, 0.1, 0.06, iron);
          drum(0, h + 0.6, 0, 2, 3, iron, 4, 0.01).rotation.y = pi / 4;
        }
      }
      break;
    }
    case 'tombs':
    case 'crypt':
    case 'cave':
    case 'pyramid': {
      const width = Math.max(6, n * 2);
      box(0, 0, 0, width, 3.6, d, sand);
      repeat(n, (_, j) => box((j * width) / n, 0, d / 2, 0.93, 1.76, 0.14, shadow));
      if (form === 'pyramid' && phase !== 'flat')
        drum(0, 3.6, 0, width * 0.68, 4, ashlar, 4, 0.01).rotation.y = pi / 4;
      if (form === 'crypt' && phase !== 'crypt-only') {
        const top = facade(0, 3.6, 0, width * 0.9, d * 0.9, 1, 3);
        dome(0, top, 0, 2);
      }
      if (phase === 'monolith') box(-1, 3.6, 0, 1.9, 2.5, d);
      if (form === 'tombs') {
        repeat(n + 1, (_, j) => pillar((j * width) / n, 0, d / 2 + 0.7, 3));
        box(0, 3, d / 2 + 0.7, width + 1, 0.6, 1.6, cream);
      }
      if (form === 'cave')
        repeat(6, (i, j) => box((j * width) / 6, 3.6, 0, width / 6, 0.3 + (i % 3) * 0.36, d, sand));
      break;
    }
    case 'pool':
    case 'basin':
    case 'fountain':
    case 'bath': {
      if (form === 'pool') {
        const length = id === 'sultans-pool' ? w * 2.52 : d + 4;
        box(0, 0, 0, w, 0.3, length, id === 'hezekiah-pool' ? sand : water);
        for (const side of [-1, 1]) {
          box((side * w) / 2, 0, 0, 0.65, 1.7, length);
          box(0, 0, (side * length) / 2, w + 0.65, 1.7, 0.65);
        }
        if (id === 'bethesda') box(0, 0, 0, w, 1.7, 0.72);
        stairs(0, length / 2 + 2.7, 6, 4, 0.3);
      } else if (form === 'bath') {
        facade(0, 0, 0, 10, 6, 1, 4);
        repeat(n, (_, j) => dome(j * 5, 3.27, 0, 2.45));
      } else {
        drum(0, 0, 0, 3, 0.7, ashlar, n);
        drum(0, 0.7, 0, 2.7, 0.1, water, n);
        drum(0, 0.8, 0, 0.32, 1.2, cream);
        drum(0, 2, 0, 1, 0.26, cream, n);
        if (form === 'fountain') {
          repeat(n, (i) => pillar(3 * Math.sin((i * 2 * pi) / n), 0, 3 * Math.cos((i * 2 * pi) / n), 3.6));
          drum(0, 3.6, 0, 3.7, 0.35, cream, n);
          dome(0, 3.95, 0, 2.7, id === 'qaytbay' ? sand : iron);
        }
      }
      break;
    }
    case 'windmill': {
      drum(0, 0, 0, 3.1, 9, ashlar, 20, 0.66);
      drum(0, 9, 0, 2.4, 2.6, iron, 20, 0.08);
      if (phase !== 'idle')
        repeat(4, (i) => {
          const angle = (i * pi) / 2 + 0.38;
          box(-3 * Math.sin(angle), 8.6 + 3 * Math.cos(angle) - 1.2, 2.85, 0.68, 6, 0.18, cedar).rotation.z =
            angle;
        });
      box(0, 0, 3, 0.98, 2, 0.2, cedar);
      break;
    }
    case 'pulpit': {
      stairs(0, 4, n, 2, 0.34);
      if (phase === 'replacement')
        repeat(8, (_, j) => box(0, 0.34 * (j + 4.5) - 0.21, 4.25 - (j + 3.5) * 0.48, 1.8, 0.08, 0.04, gold));
      const h = n * 0.34,
        z = 4 - n * 0.48 - 1;
      box(0, 0, z, 2, h, 2.4, cedar);
      for (const side of [-1, 1]) {
        repeat(n, (i) => box(side, 0.34 * (i + 1), 4 - i * 0.48, 0.13, 0.86, 0.4, cedar));
        for (const s of [-1, 1]) box(side, h, z + s, 0.16, 2, 0.16, cedar);
      }
      drum(0, h + 2, z, 1.7, 2.2, cedar, 4, 0.04).rotation.y = pi / 4;
      break;
    }
    case 'bridge': {
      if (phase === 'second-span') box(-4, 3, 5, 9, 0.45, 3, cedar);
      if (phase === 'ramp') stairs(0, 5, 20, 4, 0.24);
      else
        repeat(n, (i, j) => {
          box(j * 3, 3 + i * 0.34, 0, 3, 0.35, 3, cedar);
          for (const side of [-1, 1]) {
            box(j * 3, 0, side * 1.38, phase === 'scaffold' ? 0.13 : 0.3, 5 + i * 0.34, 0.26, iron);
            box(j * 3, 3.35 + i * 0.34, side * 1.38, 3, 0.85, 0.12, cedar);
          }
          box(j * 3, 5 + i * 0.34, 0, 3, 0.19, 3.1, sand);
        });
      break;
    }
    case 'terrace':
    case 'garden':
    case 'cemetery': {
      repeat(n, (i, j) => {
        box(0, 0, -j * 2, w, 0.52 * (i + 1), 2, form === 'garden' ? green : sand);
        if (form === 'cemetery')
          repeat(6, (_, k) => box((k * w) / 6, 0.52 * (i + 1), -j * 2, 0.9, 0.43, 1.62, cream));
        if (form !== 'terrace' && i % 2 === 0) tree(-w / 2, 0.52 * (i + 1), -j * 2);
        if (form === 'garden') tree(w / 3, 0.52 * (i + 1), -j * 2);
      });
      break;
    }
    case 'theatre': {
      repeat(n, (i) =>
        repeat(16, (k) => {
          const a = ((k + 0.5) * pi) / 16,
            r = 3 + i * 0.8;
          box(Math.cos(a) * r, 0, -Math.sin(a) * r, r * 0.201, 0.52 * (i + 1), 0.8).rotation.y = a + pi / 2;
        }),
      );
      box(0, 0, 1, 11, 0.78, 2, cream);
      break;
    }
    case 'camp':
    case 'district':
    case 'campus': {
      repeat(n, (i, j) =>
        repeat(2, (k) => {
          if (phase === 'lost-block' && k === 1 && j >= 0) return;
          const x = j * 5,
            z = k * (5 + d / 3);
          if (form === 'camp') drum(x, 0, z, 2.6, 2.8, cream, 4, 0.02).rotation.y = pi / 4;
          else {
            const floors = 1 + ((seed + i * 3 + k) % (form === 'campus' ? 4 : 2));
            const h = facade(x, 0, z, 4, 4, floors, 2);
            if (form === 'district' && (i + k) % 3 === 0) dome(x, h, z, 1.7, cream, 0.83);
            if (form === 'campus') tree(x + 2.2, 0, z + 2.2);
          }
        }),
      );
      break;
    }
    case 'street':
    case 'market':
    case 'row': {
      const bays = extended ? n + 2 : n;
      box(0, 0, 0, 10, 0.18, bays * 3, sand);
      repeat(bays, (i, j) => {
        box(0, 0.18, j * 3, 4, 0.14, 2.94, cream);
        for (const side of [-1, 1]) {
          if (form === 'row' && side < 0) continue;
          if (form === 'street') pillar(side * 2.6, 0.18, j * 3, 3.4);
          else {
            box(side * 3.5, 0.18, j * 3, 3, 3, 2.97);
            box(side * 2, 0.18, j * 3, 0.13, 2.36, 1.98, cedar);
          }
        }
        if (form === 'market') {
          arcade(0, 0.18, j * 3, 1, 4, 0.57);
          for (const side of [-1, 1]) box(side * 1.55, 5.02, j * 3, 2.22, 0.23, 3, cream);
        }
      });
      if (id === 'al-wad') repeat(4, (_, j) => facade(-5, 0, j * 6, 4, 5, 2, 2));
      if (id === 'pilgrim-road') stairs(0, bays * 1.5, 2 * bays, 4, 0.12);
      if (id === 'via-dolorosa') repeat(9, (_, j) => box(-2.6, 2.25, j * 3 + 0.24, 0.55, 0.55, 0.08, red));
      if (id === 'jaffa-road')
        for (const side of [-1, 1]) box(side * 0.7, 0.32, 0, 0.14, 0.1, 3 * bays, iron);
      break;
    }
    case 'school':
    case 'cloister':
    case 'court':
    case 'hospice': {
      const floors = reduced ? 1 : Math.min(3, n);
      facade(0, 0, -d / 2, w + 6, 3, floors, 5);
      for (const side of [-1, 1])
        if (side < 0 || phase !== 'lost-wing') facade(side * (w / 2 + 1.5), 0, 1.5, 3, d, floors, 1);
      arcade(0, 0, d / 2 + 1.5, 3, w / 3);
      if (id === 'tankiziyya') drum(0, 3.8, 0, 1.3, 0.5, blue, 8);
      if (id === 'tanshaq') arcade(0, 0, -d / 2 + 1.85, 3);
      if (form === 'school') dome(-w / 2 - 1.5, floors * 3 + 0.27, 2, 1.54, sand);
      if (form === 'cloister') {
        tree(2, 0, 0);
        tree(-2, 0, 0);
        drum(0, 0, 0, 1, 0.5, cream, 8);
      }
      if (form === 'hospice') tower(w / 2 + 1.5, d / 2, 6 + n);
      break;
    }
    case 'house':
    case 'hotel':
    case 'hall': {
      if (phase === 'facade') {
        arcade(0, 0, 0, 1);
        box(3, 0, 0, 3, 3, 0.55);
        break;
      }
      const floors = extended ? n + 1 : form === 'hall' ? 1 : n;
      facade(0, 0, 0, w, d, floors, form === 'hall' ? n : 5);
      if (form === 'hotel' && phase !== 'damaged') facade(-w / 2 - 2, 0, 2, 4, d + 4, floors, 2);
      if (form === 'hall') arcade(0, 0, d / 2 + 1, n, Math.max(2, w / n));
      break;
    }
    default:
      throw Error('No geometry for ' + form);
  }
  return scene;
}

// Keep exact float32 transforms for rotated batches alongside standard glTF TRS.
// This avoids rounding at shared edges when Three.js recomposes a rotation.
const exporter = new GLTFExporter();
exporter.register(writer => ({
  writeNode(mesh, node) {
    if (!mesh.isInstancedMesh) return;
    const matrix = mesh.instanceMatrix.array;
    if (!matrix.some((value, i) => i % 16 === 2 && value !== 0)) return;
    const attributes = node.extensions.EXT_mesh_gpu_instancing.attributes;
    attributes._MATRIX = writer.processAccessor(mesh.instanceMatrix);
  },
}));

const onlyFlag = process.argv.find(arg=>arg.startsWith('--only='));
const only = onlyFlag ? new Set(onlyFlag.slice(7).split(',')) : null;
for (const [id, model] of Object.entries(models)) {
  if (only && !only.has(id)) continue;
  const names = new Set(Object.keys(model.scenes));
  if (model.distant) names.add(model.distant);
  for (const name of model.mapScenes ?? []) names.add(name);
  for (const { before, after } of model.losses ?? []) {
    names.add(before);
    if (after) names.add(after);
  }
  const scenes = Array.from(names, (name) =>
    passageScene(id,name) ?? nativeScenes[id]?.(name) ?? study(id, model, name),
  );
  for (const [i, scene] of scenes.entries()) {
    if (scene.userData.landmark) continue;
    scene.name = [...names][i];
    scene.userData = { landmark: id, reconstruction: true };
  }
  for (const scene of scenes) decorateNativeMaterials(id,scene);
  // Material IDs determine which of two coincident surfaces Three.js draws first.
  // Retain that order when the loader recreates the materials asynchronously.
  for (const scene of scenes) {
    if (!scene.userData.reconstruction) continue;
    const meshes = [];
    scene.traverse(mesh => { if (mesh.isMesh) meshes.push(mesh); });
    const first = Math.min(...meshes.map(mesh => [mesh.material].flat()[0].id));
    for (const mesh of meshes) {
      mesh.userData.renderOrder = [mesh.material].flat()[0].id - first;
      mesh.userData.castShadow = mesh.castShadow;
      mesh.userData.receiveShadow = mesh.receiveShadow;
      for (const material of [mesh.material].flat()) {
        if (!material.map || material.map.isDataTexture) continue;
        // Generated data maps are already standalone, so embed them in the GLB.
        material.userData.finish = { name: material.map.name, repeat: material.map.repeat.toArray(), rotation: material.map.rotation };
        material.map = null;
      }
    }
  }
  const bytes = await exporter.parseAsync(scenes, { binary: true, trs: true });
  const target = new URL(modelPath(id, model), dir);
  await mkdir(new URL('.', target), { recursive: true });
  await writeFile(target, new Uint8Array(bytes));
}

for (const role of only ? [] : ['workers', 'romans']) {
  const folder = new URL('../src/models/actors/', import.meta.url);
  const bytes = await exporter.parseAsync(actorScenes(role), { binary: true, trs: true });
  await writeFile(new URL(role + '.glb', folder), new Uint8Array(bytes));
}

// Regenerate phase-matched distant assets from the newly built catalogue.
await import('./build-landmark-lods.mjs');
