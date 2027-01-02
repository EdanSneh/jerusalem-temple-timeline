import { placements } from '../data/landmark-years.js';
import * as THREE from 'three';
import { cisternGroundCut } from '../models/deir-sultan.js';
import {cutJaffaMoat,cutGroundPolygon} from '../models/jaffa-entry.js';

export function addTerrainTiles(parent, reference, columns, rows, detail, grading) {
  const positions = reference.attributes.position;
  const colors = reference.attributes.color;
  const normals = reference.attributes.normal;
  const surface = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const rowLength = columns + 1;
  const tileSize = 28;

  function makeTile(xMin, xMax, zMin, zMax, stride, height) {
    const vertices = [];
    const shades = [];
    const directions = [];
    const indices = [];
    const lookup = new Map();

    function vertex(x, z) {
      const key = z * rowLength + x;
      if (lookup.has(key)) return lookup.get(key);
      const index = vertices.length / 3;
      lookup.set(key, index);
      const px = positions.getX(key), py = positions.getY(key), pz = positions.getZ(key);
      vertices.push(px, height ? height(px, py, pz) : py, pz);
      shades.push(colors.getX(key), colors.getY(key), colors.getZ(key));
      directions.push(normals.getX(key), normals.getY(key), normals.getZ(key));
      return index;
    }

    for (let z = zMin; z < zMax; z += stride) {
      const south = Math.min(z + stride, zMax);
      for (let x = xMin; x < xMax; x += stride) {
        const east = Math.min(x + stride, xMax);
        // Keep the original boundary samples so adjacent terrain levels join without cracks.
        if (stride > 1 && (x === xMin || east === xMax || z === zMin || south === zMax)) {
          const border = [vertex(x, z)];
          if (x === xMin) for (let step = z + 1; step < south; step++) border.push(vertex(x, step));
          border.push(vertex(x, south));
          if (south === zMax) for (let step = x + 1; step < east; step++) border.push(vertex(step, south));
          border.push(vertex(east, south));
          if (east === xMax) for (let step = south - 1; step > z; step--) border.push(vertex(east, step));
          border.push(vertex(east, z));
          if (z === zMin) for (let step = east - 1; step > x; step--) border.push(vertex(step, z));
          if (east - x > 1 && south - z > 1) {
            const middle = vertex(Math.floor((x + east) / 2), Math.floor((z + south) / 2));
            for (let i = 0; i < border.length; i++) indices.push(middle, border[i], border[(i + 1) % border.length]);
          } else {
            // A one-cell-wide remainder has no interior grid point.
            const middle = vertices.length / 3;
            const corner = vertex(x, z);
            const opposite = vertex(east, south);
            for (const source of [vertices, shades, directions]) {
              for (let i = 0; i < 3; i++) source.push((source[corner * 3 + i] + source[opposite * 3 + i]) / 2);
            }
            for (let i = 0; i < border.length; i++) indices.push(middle, border[i], border[(i + 1) % border.length]);
          }
        } else {
          const northwest = vertex(x, z);
          const southwest = vertex(x, south);
          const northeast = vertex(east, z);
          const southeast = vertex(east, south);
          indices.push(northwest, southwest, northeast, southwest, southeast, northeast);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(directions, 3));
    geometry.setIndex(indices);
    if (height) geometry.computeVertexNormals();
    const tile = new THREE.Mesh(height?cutGroundPolygon(cutJaffaMoat(geometry),cisternGroundCut):geometry, surface);
    tile.receiveShadow = true;
    return tile;
  }

  const gradeTiles = [];
  for (let z = 0; z < rows; z += tileSize) {
    const south = Math.min(z + tileSize, rows);
    for (let x = 0; x < columns; x += tileSize) {
      const east = Math.min(x + tileSize, columns);
      const center = Math.floor((z + south) / 2) * rowLength + Math.floor((x + east) / 2);
      const anchor = [positions.getX(center), positions.getY(center), positions.getZ(center)];
      // Preserve the reference triangles beneath landmarks at every zoom.
      const westEdge = x, northEdge = z;
      const covered = placements.some(({ x, z, span }) =>
        x + span >= positions.getX(westEdge) && x - span <= positions.getX(east) &&
        z + span >= positions.getZ(northEdge * rowLength) && z - span <= positions.getZ(south * rowLength));
      const intersectsGrade = grading && (grading.regions ?? [grading]).some(region =>
        region.x + region.radius >= positions.getX(westEdge)
        && region.x - region.radius <= positions.getX(east)
        && region.z + region.radius >= positions.getZ(northEdge * rowLength)
        && region.z - region.radius <= positions.getZ(south * rowLength));
      if (intersectsGrade) {
        const earlier = makeTile(x, east, z, south, 1);
        const modern = makeTile(x, east, z, south, 1, grading.height);
        modern.visible = false;
        gradeTiles.push({ earlier, modern });
        parent.add(earlier, modern);
        continue;
      }
      if (covered) {
        parent.add(makeTile(x, east, z, south, 1));
        continue;
      }
      detail.add(parent, anchor, [[530, makeTile(x, east, z, south, 1)],
        [1150, makeTile(x, east, z, south, 2)], [Infinity, makeTile(x, east, z, south, 4)]]);
    }
  }
  return enabled => {
    for (const { earlier, modern } of gradeTiles) {
      earlier.visible = !enabled;
      modern.visible = enabled;
    }
  };
}
