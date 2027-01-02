import * as THREE from 'three';

function texture(draw, repeat = true, { grain = 23, anisotropy = 4 } = {}) {
  if (typeof document === 'undefined') return new THREE.Texture();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  draw(context);
  const pixels = context.getImageData(0, 0, 256, 256);
  let seed = 971;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = (seed / 4294967296 - 0.5) * grain;
    for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] += noise;
  }
  context.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function masonryTexture() {
  const map = texture(context => {
    context.fillStyle = '#b5ada0';
    context.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      for (let column = -1; column < 5; column++) {
        const x = column * 64 + row % 2 * 32;
        const y = row * 32;
        const tint = 215 + (row * 29 + (column + 5) % 4 * 13) % 30;
        context.fillStyle = `rgb(${tint} ${tint - 3} ${tint - 8})`;
        context.fillRect(x + 1, y + 1, 62, 30);
        context.fillStyle = '#fbf8f1';
        context.fillRect(x + 2, y + 1, 58, 1.3);
        context.fillStyle = '#a9a093';
        context.fillRect(x + 1, y + 29.5, 61, 1.5);
      }
    }
  });
  map.name = 'masonry';
  return map;
}

export function ashlarTexture() {
  const map = texture(context => {
    const wash = context.createLinearGradient(0, 0, 185, 256);
    wash.addColorStop(0, '#f4efe4');
    wash.addColorStop(0.45, '#ddd6c7');
    wash.addColorStop(1, '#ebe5d9');
    context.fillStyle = '#bdb4a2';
    context.fillRect(0, 0, 256, 256);
    context.fillStyle = wash;
    context.fillRect(5, 6, 246, 243);
    for (let i = 0; i < 75; i++) {
      const x = (i * 83 + 12) % 235 + 8;
      const y = (i * 37 + 78) % 235 + 8;
      const alpha = (i % 8 + 1) * 0.019;
      context.fillStyle = `rgba(89,77,61,${alpha})`;
      context.fillRect(x, y, 1.1 + i % 5, 0.7 + i % 4 * 0.45);
    }
  }, false);
  map.name = 'ashlar';
  return map;
}

export function pavingTexture({ ground = false } = {}) {
  const map = texture(context => {
    context.fillStyle = ground ? '#c5bdb0' : '#b7b1a6';
    context.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      for (let column = -1; column < 4; column++) {
        const x = column * 85.33 + row % 2 * 42.665;
        const tint = 221 + (row * 7 + (column + 4) % 3 * 13) % 28;
        const stone = ground ? 224 + (tint - 221) * 0.52 : tint;
        context.fillStyle = `rgb(${stone} ${stone - 2} ${stone - 7})`;
        context.fillRect(x + 0.9, y + 0.85, 83.6, 62.28);
        context.fillStyle = ground ? '#e7e1d6' : '#f2ede2';
        context.fillRect(x + 1.1, y + 1.0, 82.6, 1.1);
      }
    }
  }, true, { grain: ground ? 12 : 23, anisotropy: 12 });
  map.name = ground ? 'ground' : 'paving';
  return map;
}

// Mortar-tinted grayscale tile map, colored by the existing terracotta
// roof palette. A tile is about 30 cm wide and courses overlap by design.
export function roofTileTexture() {
  const map = texture(context => {
    context.fillStyle = '#a69d8f';
    context.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 6; row++) {
      const y = row * 256 / 6;
      for (let column = -1; column < 8; column++) {
        const x = column * 32 + (row % 2) * 16;
        const tone = 207 + (row * 13 + (column + 8) % 8 * 7) % 30;
        const rib = context.createLinearGradient(x, 0, x + 32, 0);
        rib.addColorStop(0, '#a89f93');
        rib.addColorStop(0.22, `rgb(${tone} ${tone} ${tone})`);
        rib.addColorStop(0.6, '#f4f1eb');
        rib.addColorStop(1, '#b2a99e');
        context.fillStyle = rib;
        context.fillRect(x, y, 31, 256 / 6 - 1);
        context.fillStyle = '#b3a99b';
        context.fillRect(x, y + 256 / 6 - 2, 31, 1);
      }
    }
  }, true, { grain: 10, anisotropy: 12 });
  map.name = 'roof-tile';
  return map;
}

export function asphaltTexture() {
  const map = texture(context => {
    context.fillStyle = '#e6e4df';
    context.fillRect(0, 0, 256, 256);
  }, true, { grain: 26, anisotropy: 12 });
  map.name = 'asphalt';
  return map;
}

export function pavingMaterial(parameters) {
  const material = new THREE.MeshStandardMaterial(parameters);
  material.userData.paving = true;
  material.onBeforeCompile = shader => {
    // The map repeats three columns by four rows. Fade toward its average
    // as a pixel starts to cover a tile, including at grazing angles.
    const filteredMap = THREE.ShaderChunk.map_fragment.replace(
      'diffuseColor *= sampledDiffuseColor;',
      `vec2 tileFootprint = fwidth(vMapUv) * vec2(3.0, 4.0);
      float fade = smoothstep(0.20, 0.58, max(tileFootprint.x, tileFootprint.y));
      if (fade > 0.0) {
        sampledDiffuseColor = mix(sampledDiffuseColor, textureLod(map, vMapUv, 8.0), fade);
      }
      diffuseColor *= sampledDiffuseColor;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', filteredMap);
  };
  return material;
}

export function pavedSlab(builder, outline, height, depth, sides, color, map, spacing) {
  const top = pavingMaterial({ color, map, roughness: 0.95 });
  builder.slab(outline, height, depth, sides, { top, spacing });
}

export function shrineTileTexture(ottoman) {
  const map = texture(context => {
    const navy = ottoman ? '#184963' : '#43665b';
    const ocean = ottoman ? '#267591' : '#527a63';
    const pale = ottoman ? '#c5dbd4' : '#d7ba78';
    const accent = ottoman ? '#518eaa' : '#698b74';
    context.fillStyle = navy;
    context.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 4; column++) {
        const x = column * 64;
        const y = row * 64;
        context.fillStyle = (row + column) % 2 ? ocean : navy;
        context.fillRect(x + 1, y + 1, 62, 62);
        context.strokeStyle = accent;
        context.lineWidth = 1.45;
        context.strokeRect(x + 4, y + 4, 56, 56);
        const cx = x + 32;
        const cy = y + 32;
        context.beginPath();
        for (let i = 0; i < 16; i++) {
          const angle = i * Math.PI / 8;
          const radius = i % 2 === 0 ? 22 : 12.9;
          const dx = cx + Math.cos(angle) * radius;
          const dy = cy + Math.sin(angle) * radius;
          if (i === 0) context.moveTo(dx, dy);
          else context.lineTo(dx, dy);
        }
        context.closePath();
        context.fillStyle = pale;
        context.fill();
        context.beginPath();
        context.arc(cx, cy, 8, 0, Math.PI * 2);
        context.fillStyle = navy;
        context.fill();
        context.fillStyle = pale;
        context.fillRect(cx - 1.8, cy - 1.8, 3.6, 3.6);
        for (const [dx, dy] of [[9, 9], [9, 54], [54, 9], [54, 54]]) {
          context.beginPath();
          context.arc(x + dx, y + dy, 1.9, 0, 2 * Math.PI);
          context.fill();
        }
      }
    }
  });
  map.repeat.set(2, 1);
  map.name = ottoman ? 'ottoman' : 'medieval';
  return map;
}

export function shrineMarbleTexture() {
  const map = texture(context => {
    context.fillStyle = '#c1b9a7';
    context.fillRect(0, 0, 256, 256);
    for (let column = 0; column < 5; column++) {
      const x = column * 51.2 + 0.8;
      const gradient = context.createLinearGradient(x, 0, x + 51.2, 225);
      gradient.addColorStop(0, column % 2 ? '#ebe2d0' : '#e1d7c4');
      gradient.addColorStop(0.45, '#faf4e8');
      gradient.addColorStop(1, column % 2 ? '#d8d0be' : '#eee6d5');
      context.fillStyle = gradient;
      context.fillRect(x, 5, 49.5, 244);
      for (let j = 0; j < 3; j++) {
        context.beginPath();
        context.moveTo(x + 7 + j * 12, 20);
        context.bezierCurveTo(x + 39, 62 + j * 28, x + 3, 140 + j * 7, x + 36 - j * 7, 231);
        context.strokeStyle = 'rgba(132,111,87,0.19)';
        context.lineWidth = 1.35;
        context.stroke();
      }
    }
  });
  map.name = 'marble';
  return map;
}

export function domeMetalTexture() {
  const map = texture(context => {
    context.fillStyle = '#eeece8';
    context.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      const x = i * 32;
      context.fillStyle = 'rgba(83,77,61,0.36)';
      context.fillRect(x + 0.5, 0, 1.8, 256);
      context.fillStyle = 'rgba(255,255,255,0.58)';
      context.fillRect(x + 2.4, 0, 1.3, 256);
    }
  });
  map.repeat.set(5, 1);
  map.name = 'metal';
  return map;
}

// Mottled limestone, with small pockets of erosion concentrated along the beds.
export function wornLimestoneTexture() {
  const map = texture(context => {
    context.fillStyle = '#ede7dc';
    context.fillRect(0, 0, 256, 256);
    let seed = 321;
    const noise = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    for (let i = 0; i < 2400; i++) {
      const x = noise() * 256, y = noise() * 256;
      const r = i < 350 ? 2 + noise() * 15 : 0.25 + noise() * 1.6;
      const edge = Math.min(x, y, 256 - x, 256 - y);
      const opacity = r > 2 ? 0.047 : edge < 20 ? 0.33 : 0.14;
      context.fillStyle = `rgba(94,75,54,${opacity})`;
      context.beginPath();
      context.ellipse(x, y, r, r * (0.4 + noise()), noise(), 0, 2 * Math.PI);
      context.fill();
    }
  }, false);
  map.name = 'worn';
  return map;
}
