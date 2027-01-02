// Original repeating material studies. All maps are embedded in each standalone GLB.
import * as T from 'three';
import { PNG } from 'pngjs';

// GLTFExporter's DataTexture path copies the RGBA buffer via putImageData.
// Encode it directly with pngjs on Node, without installing a native canvas.
globalThis.ImageData ??= class {
  constructor(data, width, height) {
    Object.assign(this, { data, width, height });
  }
};
globalThis.OffscreenCanvas ??= class {
  getContext() {
    return {
      putImageData: (pixels) => {
        this.pixels = pixels;
      },
    };
  }
  async convertToBlob() {
    const { data, width, height } = this.pixels;
    const rgb = data.some((v, i) => i % 4 === 0 && v !== data[i + 1]);
    const png = PNG.sync.write(
      { data: Buffer.from(data), width, height },
      { colorType: rgb ? 2 : 0, filterType: 0 },
    );
    return new Blob([png], { type: 'image/png' });
  }
};

const maps = new Map();
function noise(x, y) {
  let h = Math.imul(x + 71, 374761393) ^ Math.imul(y + 113, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function pattern(name, x, y) {
  const grain = Math.round(noise(x, y) * 4) * 3;
  switch (name) {
    case 'qibli-limestone': {
      // Four staggered blocks by eight courses per tile, with fine weathering.
      const row = y >> 4, u = (x + 16 * (row % 2)) % 128;
      const joint = u % 32, bed = y % 16;
      const tint = (noise(u >> 5, row) - 0.5) * 24;
      const weather = (noise(x >> 2, y >> 2) - 0.5) * 10 + (grain - 6) * 0.7;
      let value = 221 + tint + weather;
      if (bed === 0 || joint === 0) value = 164 + grain;
      else if (bed === 1 || joint === 1) value += 12;
      else if (bed === 15 || joint === 31) value -= 23;
      return [value, value - 9, value - 24].map(v => Math.max(0, Math.min(255, Math.round(v))));
    }
    case 'qibli-roof': {
      // Standing lead seams and staggered horizontal sheet laps.
      const row = y >> 5, seam = y % 32;
      const lap = (x + 16 * (row % 2)) % 64;
      let value = 132 + 18 * noise(x >> 6, row) + (grain - 6) * 0.45;
      if (seam === 0) value = 94;
      else if (seam === 1) value = 176;
      else if (lap === 0) value -= 22;
      return [Math.round(value - 3), Math.round(value), Math.round(value + 3)];
    }
    case 'qibli-lead-dome': {
      // Ribbed lead sheeting runs from the base toward the crown.
      const rib = x % 16, lap = (y + 8 * ((x >> 4) % 2)) % 32;
      let value = 110 + 18 * noise(x >> 4, y >> 5) + (grain - 6) * 0.45;
      if (rib === 0) value = 85;
      else if (rib === 1) value = 165;
      else if (rib === 2) value = 147;
      else if (lap === 0) value -= 13;
      return [Math.round(value - 3), Math.round(value), Math.round(value + 5)];
    }
    case 'qibli-lattice': {
      // Restrained dark green grille behind the clerestory arches.
      const u = x % 32, v = y % 32;
      const bar = Math.min((u + v) % 32, (u - v + 32) % 32) < 3;
      const shade = (grain - 6) * 0.4;
      return bar ? [77 + shade, 85 + shade, 66 + shade] : [37 + shade, 41 + shade, 35 + shade];
    }
    case 'dressed-stone': {
      // Four broad dressed blocks by eight courses, understated joints;
      // material tint supplies the particular sandstone/limestone hue.
      const row=y>>4,u=(x+16*(row%2))%128,bed=y%16,joint=u%32;
      const shade=239+(noise(u>>5,row)-.5)*14+(noise(x>>2,y>>2)-.5)*9+(grain-6)*.3;
      if(bed===0||joint===0)return 199+grain*.35;
      if(bed===1||joint===1)return 250;
      if(bed===15||joint===31)return 224+grain*.25;
      return Math.round(shade);
    }
    case 'stone-grain': {
      return Math.round(239+(noise(x>>2,y>>2)-.5)*13+(noise(x,y)-.5)*8);
    }
    case 'marble-grain': {
      const vein=Math.abs(Math.sin((x+y*.67+12*Math.sin(y*.075))*Math.PI/64));
      return Math.round(244-(vein<.07?20:0)+(noise(x>>2,y>>2)-.5)*6);
    }
    case 'sheet-metal': {
      const rib=x%32,lap=(y+16*(x>>5)%2)%64;
      return rib===0?204:rib===1?249:lap===0?215:Math.round(235+(noise(x>>5,y>>6)-.5)*13+(grain-6)*.25);
    }
    case 'gold-grain': {
      return Math.round(241+(noise(x>>3,y>>3)-.5)*12+(noise(x,y)-.5)*5);
    }
    case 'roof-tile-soft': {
      const row=y%32,edge=(x+8*((y>>5)%2))%16;
      return row===0||edge===0?191:row===1||edge===1?250:Math.round(224+10*Math.sin(edge*Math.PI/16)+(grain-6)*.5);
    }
    case 'tesserae': {
      const grid=x%8===0||y%8===0;
      return grid?188:Math.round(235+(noise(x>>3,y>>3)-.5)*23);
    }
    case 'limestone': {
      const row = Math.floor(y / 16),
        u = (x + 16 * (row % 2)) % 128;
      const v = y % 16,
        joint = u % 32,
        tone = 210 + Math.round(noise(Math.floor(u / 32), row) * 6) * 5;
      if (!v || !joint) return 144 + grain;
      if (v === 1 || joint === 1) return 254;
      if (v === 15 || joint === 31) return 186 + grain;
      return tone + grain + (noise(x, y) < 0.03 ? -28 : 0);
    }
    case 'cedar': {
      if (x % 16 === 0) return 112;
      const line = x + 1.6 * Math.sin((y * Math.PI) / 32 + x * 0.3);
      return 188 + Math.round(7 * Math.sin(line * 2.3)) * 5 + grain;
    }
    case 'glazed-tile': {
      const u = Math.abs((x % 32) - 16),
        v = Math.abs((y % 32) - 16);
      const star = Math.min(Math.max(u, v), (u + v) * 0.707);
      if (!u || !v || star < 3) return [217, 190, 107];
      if ((star >= 9 && star < 10) || u + v === 25) return [224, 236, 214];
      return star < 9 ? [24, 86 + grain, 141] : [27, 133 + grain, 151];
    }
    case 'metal':
      return x % 16 === 0
        ? 152
        : x % 16 === 1
          ? 255
          : y % 32 === 0
            ? 190
            : 215 + Math.floor((x % 16) / 3) * 6 + grain;
    case 'water':
      return 210 + Math.round(Math.sin(y * 0.785 + Math.sin((x * Math.PI) / 16)) * 5) * 5 + grain;
    case 'terracotta':
      return y % 16 === 0 || x % 8 === 0 ? 132 : 202 + (x % 8) * 5 + grain;
    default:
      return 191 + Math.round(noise(x >> 2, y >> 2) * 5) * 9 + grain;
  }
}
export function texture(name) {
  if (!maps.has(name)) {
    const size = 128,
      pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const p = pattern(name, x, y);
        pixels.set(Array.isArray(p) ? [...p, 255] : [p, p, p, 255], (y * size + x) * 4);
      }
    const map = new T.DataTexture(pixels, size, size);
    map.name = name;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    maps.set(name, map);
  }
  return maps.get(name);
}

// Keep block sizes consistent on long walls and short piers. Curved surfaces
// retain the azimuthal UVs from Three.js with a whole number of repeats.
const scaled = new WeakMap();
export function surface(geometry, a, b, c) {
  if (!scaled.has(geometry)) scaled.set(geometry, new Map());
  const cache = scaled.get(geometry),
    key = [a, b, c].join(',');
  if (cache.has(key)) return cache.get(key);
  const copy = geometry.clone();
  const { uv, normal } = copy.attributes;
  for (let i = 0; i < uv.count; i++) {
    const flat = geometry.type === 'BoxGeometry';
    const horizontal = Math.abs(normal.getY(i)) > 0.99;
    if (horizontal && geometry.type === 'CylinderGeometry') {
      uv.setXY(i, (uv.getX(i) * a) / 2, (uv.getY(i) * c) / 2);
      continue;
    }
    const width = flat
      ? Math.abs(normal.getX(i)) > 0.99
        ? c
        : a
      : Math.max(4, Math.round((a * Math.PI) / 2) * 4);
    const height = flat && horizontal ? c : b;
    uv.setXY(i, (uv.getX(i) * width) / 4, (uv.getY(i) * height) / 4);
  }
  cache.set(key, copy);
  return copy;
}
