import * as THREE from 'three';
import { mountBedrock, terrainHeight } from '../core/background.js';
import { pavedSurface, pavingTexture } from '../core/stone-textures.js';
import { templeMountOutline } from './site-plan.js';

export function createFoundationSection(builder) {
  const { use, box, solid, slab, boxBetween, material, flushParts, limestone } = builder;
  const section = new THREE.Group();
  section.name = 'Interpretive Temple Mount bedrock section';
  use(section);
  const rock = material(0xac9166);
  const fill = material(0xc2aa84);
  const cutX = 19;
  const remainingDeck = [];
  const cutEnds = [];
  for (let i = 1; i < templeMountOutline.length; i++) {
    const [ax, az] = templeMountOutline[i - 1];
    const b = templeMountOutline[i];
    const [bx, bz] = b;
    if ((ax < cutX) !== (bx < cutX)) {
      const z = THREE.MathUtils.lerp(az, bz, (cutX - ax) / (bx - ax));
      remainingDeck.push([cutX, z]);
      cutEnds.push(z);
    }
    if (bx >= cutX) remainingDeck.push(b);
  }
  slab(remainingDeck, 0, 2.35, limestone);
  pavedSurface(section, remainingDeck, 0.012, 0xd0c3aa, pavingTexture(), 9.7);
  const north = Math.min(...cutEnds);
  const south = Math.max(...cutEnds);
  const contour = [];
  const samples = Math.ceil((south - north) / 6);
  for (let i = 0; i <= samples; i++) {
    const z = THREE.MathUtils.lerp(north, south, i / samples);
    contour.push([z, mountBedrock(cutX, z)]);
  }
  function earthSection(points, top, surface, offset, depth) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], top);
    points.forEach(([z, y]) => shape.lineTo(z, y));
    shape.lineTo(points.at(-1)[0], top);
    shape.closePath();
    solid(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), surface, offset, 0, 0, -Math.PI / 2);
  }
  earthSection(contour, -2.35, fill, cutX + 12, 12);
  const limestoneSurface = new THREE.PlaneGeometry(147, 457, 30, 65);
  limestoneSurface.rotateX(-Math.PI / 2);
  limestoneSurface.translate(-49, 0, 0);
  const points = limestoneSurface.attributes.position;
  const colors = [];
  const soil = new THREE.Color(0xaaa278);
  const exposed = new THREE.Color(0xc2ac83);
  const tint = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const z = points.getZ(i);
    const edges = Math.min((x + 122.5) / 21, (228.5 - Math.abs(z)) / 39, 1);
    const stone = 0.5 + 0.48 * Math.sin(z * 0.16 + Math.cos(x * 0.055) * 0.8);
    const ledges = Math.sin(x * 0.11 + z * 0.09) * 0.65 + Math.cos(x * 0.17 - z * 0.08) * 0.34;
    points.setY(i, terrainHeight(x, z) + edges * (2 + ledges) - 0.31);
    tint.copy(soil).lerp(exposed, THREE.MathUtils.clamp(stone * edges, 0, 1));
    colors.push(tint.r, tint.g, tint.b);
  }
  limestoneSurface.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  limestoneSurface.computeVertexNormals();
  const outcrop = new THREE.Mesh(limestoneSurface, new THREE.MeshStandardMaterial({ vertexColors: true }));
  outcrop.receiveShadow = true;
  section.add(outcrop);

  // Open-ended vaults illustrate supports beneath the southern esplanade.
  shapeVaults(154, 17, 4);
  function shapeVaults(z, span, count) {
    const height = 11.8;
    const spring = 5.15;
    const radius = (span - 2.4) / 2;
    const outline = new THREE.Shape();
    outline.moveTo(-span / 2, 0);
    outline.lineTo(-radius, 0);
    outline.lineTo(-radius, spring);
    outline.absarc(0, spring, radius, Math.PI, 0, true);
    outline.lineTo(radius, 0);
    outline.lineTo(span / 2, 0);
    outline.lineTo(span / 2, height + 1.25);
    outline.lineTo(-span / 2, height + 1.25);
    outline.closePath();
    const archway = new THREE.ExtrudeGeometry(outline, { depth: 36.0, bevelEnabled: false, curveSegments: 13 });
    for (let i = 0; i < count; i++) solid(archway, limestone, 38 + i * span, -16.3, z);
    for (let i = 0; i < count; i++) box(rock, 38 + i * span, -21.2, z + 17.7, span, 9.8, 36);
  }
  for (let i = 0; i < remainingDeck.length; i++) {
    const a = remainingDeck[i];
    const b = remainingDeck[(i + 1) % remainingDeck.length];
    // Retain the eastern wall and leave the southern vault mouths exposed.
    if (a[0] > 105 && b[0] > 105) boxBetween(limestone, a, b, -15.35, 28.3, 2.1);
  }
  flushParts();
  return section;
}
