import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

// Converts a grayscale height canvas into a tangent-space RGB NormalMap
function heightToNormalMap(
  heightCanvas: HTMLCanvasElement,
  strength = 2.2,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;

      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  return tex;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  return tex;
}

export function createAsphaltPBR(anisotropy = 8): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#2d3642';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  // Subtle tire wear wheel tracks
  const gradL = aCtx.createLinearGradient(90, 0, 210, 0);
  gradL.addColorStop(0, 'rgba(15,23,42,0)');
  gradL.addColorStop(0.5, 'rgba(15,23,42,0.22)');
  gradL.addColorStop(1, 'rgba(15,23,42,0)');
  aCtx.fillStyle = gradL;
  aCtx.fillRect(90, 0, 120, size);

  const gradR = aCtx.createLinearGradient(302, 0, 422, 0);
  gradR.addColorStop(0, 'rgba(15,23,42,0)');
  gradR.addColorStop(0.5, 'rgba(15,23,42,0.22)');
  gradR.addColorStop(1, 'rgba(15,23,42,0)');
  aCtx.fillStyle = gradR;
  aCtx.fillRect(302, 0, 120, size);

  // Fine mineral aggregate stones
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 1.6;
    const v = 35 + Math.floor(Math.random() * 48);
    aCtx.fillStyle = `rgb(${v},${v + 6},${v + 14})`;
    aCtx.fillRect(x, y, r, r);

    const hv = 95 + Math.floor(Math.random() * 110);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, r, r);

    const rv = 175 + Math.floor(Math.random() * 65);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, r, r);
  }

  // Thermoplastic edge lines & dashed center line
  aCtx.fillStyle = '#e6ebf0';
  aCtx.fillRect(22, 0, 10, size);
  aCtx.fillRect(size - 32, 0, 10, size);
  for (let y = 16; y < size; y += 96) {
    aCtx.fillRect(size / 2 - 5, y, 10, 52);
    // Paint is slightly smoother
    rCtx.fillStyle = '#909090';
    rCtx.fillRect(size / 2 - 5, y, 10, 52);
  }

  return {
    map: configureTexture(albedoC, true, 1, 1, anisotropy),
    normalMap: heightToNormalMap(heightC, 2.5, 1, 1, anisotropy),
    roughnessMap: configureTexture(roughC, false, 1, 1, anisotropy),
  };
}

export function createGrassTerrainPBR(anisotropy = 8): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#a8b899'; // Neutral luminance multiplier for vertexColors!
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, size, size);

  // Organic turf & clover blotches
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 10 + Math.random() * 28;
    const shade = 140 + Math.floor(Math.random() * 70);
    aCtx.fillStyle = `rgba(${shade - 12}, ${shade + 14}, ${shade - 22}, 0.14)`;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Blade micro-texture
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 3 + Math.random() * 6;
    const tone = 135 + Math.floor(Math.random() * 90);
    aCtx.fillStyle = `rgba(${tone - 15}, ${tone + 15}, ${tone - 25}, 0.45)`;
    aCtx.fillRect(x, y, 1.5, len);

    const hv = 85 + Math.floor(Math.random() * 140);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 1.5, len);
  }

  return {
    map: configureTexture(albedoC, true, 26, 20, anisotropy),
    normalMap: heightToNormalMap(heightC, 1.9, 26, 20, anisotropy),
    roughnessMap: configureTexture(roughC, false, 26, 20, anisotropy),
  };
}

export function createSoilFurrowPBR(anisotropy = 8): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  for (let x = 0; x < size; x++) {
    const wave = Math.sin((x / 32) * Math.PI * 2) * 0.5 + 0.5;
    const r = Math.round(62 + wave * 42);
    const g = Math.round(44 + wave * 30);
    const b = Math.round(32 + wave * 20);
    aCtx.fillStyle = `rgb(${r},${g},${b})`;
    aCtx.fillRect(x, 0, 1, size);

    const hv = Math.round(40 + wave * 185);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, 0, 1, size);

    const rv = Math.round(170 + wave * 75);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, 0, 1, size);
  }

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const sz = 1 + Math.random() * 2.4;
    aCtx.fillStyle = Math.random() > 0.5 ? 'rgba(30,20,14,0.22)' : 'rgba(130,98,74,0.16)';
    aCtx.fillRect(x, y, sz, sz);
    const hv = Math.random() > 0.5 ? 210 : 50;
    hCtx.fillStyle = `rgba(${hv},${hv},${hv},0.25)`;
    hCtx.fillRect(x, y, sz, sz);
  }

  return {
    map: configureTexture(albedoC, true, 4, 4, anisotropy),
    normalMap: heightToNormalMap(heightC, 3.2, 4, 4, anisotropy),
    roughnessMap: configureTexture(roughC, false, 4, 4, anisotropy),
  };
}

export function createStoneFacadePBR(anisotropy = 8): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#eceff3';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#c8c8c8';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, size, size);

  // Subtle limestone grain & veining
  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 4 + Math.random() * 14;
    const v = 215 + Math.floor(Math.random() * 32);
    aCtx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.28)`;
    aCtx.fillRect(x, y, w, 2);
    const hv = 165 + Math.floor(Math.random() * 60);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, w, 2);
  }

  // Architectural recessed panel joints
  aCtx.strokeStyle = '#cbd5e1';
  aCtx.lineWidth = 3;
  hCtx.strokeStyle = '#383838';
  hCtx.lineWidth = 4;
  rCtx.strokeStyle = '#e0e0e0';
  rCtx.lineWidth = 4;

  for (let y = 0; y < size; y += 64) {
    aCtx.beginPath(); aCtx.moveTo(0, y); aCtx.lineTo(size, y); aCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(0, y); hCtx.lineTo(size, y); hCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(0, y); rCtx.lineTo(size, y); rCtx.stroke();
  }
  for (let x = 0; x < size; x += 128) {
    aCtx.beginPath(); aCtx.moveTo(x, 0); aCtx.lineTo(x, size); aCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(x, 0); hCtx.lineTo(x, size); hCtx.stroke();
  }

  return {
    map: configureTexture(albedoC, true, 3, 2, anisotropy),
    normalMap: heightToNormalMap(heightC, 2.0, 3, 2, anisotropy),
    roughnessMap: configureTexture(roughC, false, 3, 2, anisotropy),
  };
}

export function createCedarWoodPBR(anisotropy = 8): PBRTextureSet {
  const size = 256;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#9c633b';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#b0b0b0';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 32) {
    const tone = 140 + Math.floor(Math.random() * 28);
    aCtx.fillStyle = `rgb(${tone},${Math.round(tone * 0.63)},${Math.round(tone * 0.39)})`;
    aCtx.fillRect(0, y, size, 30);

    // Plank seam
    aCtx.fillStyle = '#5c361d';
    aCtx.fillRect(0, y + 30, size, 2);
    hCtx.fillStyle = '#303030';
    hCtx.fillRect(0, y + 30, size, 2);

    // Fine fiber grain
    for (let g = 0; g < 180; g++) {
      const gx = Math.random() * size;
      const gy = y + Math.random() * 29;
      aCtx.fillStyle = 'rgba(65,36,16,0.16)';
      aCtx.fillRect(gx, gy, 18 + Math.random() * 24, 1);
      hCtx.fillStyle = 'rgba(210,210,210,0.35)';
      hCtx.fillRect(gx, gy, 18, 1);
    }
  }

  return {
    map: configureTexture(albedoC, true, 2, 2, anisotropy),
    normalMap: heightToNormalMap(heightC, 2.2, 2, 2, anisotropy),
    roughnessMap: configureTexture(roughC, false, 2, 2, anisotropy),
  };
}

export function createVanBrandingTexture(anisotropy = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);

  // Clean metallic-white body
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle vertical body panel seams
  ctx.strokeStyle = '#dbe2ea';
  ctx.lineWidth = 3;
  for (const px of [340, 680]) {
    ctx.beginPath();
    ctx.moveTo(px, 16);
    ctx.lineTo(px, 496);
    ctx.stroke();
  }

  // Deep navy lower skirt
  ctx.fillStyle = '#0b192c';
  ctx.fillRect(0, 355, 1024, 157);

  // Fresh green wave stripe
  ctx.fillStyle = '#2f855a';
  ctx.beginPath();
  ctx.moveTo(0, 355);
  ctx.lineTo(1024, 272);
  ctx.lineTo(1024, 332);
  ctx.lineTo(0, 386);
  ctx.closePath();
  ctx.fill();

  // Light sky blue accent ribbon
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.moveTo(0, 342);
  ctx.lineTo(1024, 254);
  ctx.lineTo(1024, 272);
  ctx.lineTo(0, 355);
  ctx.closePath();
  ctx.fill();

  // Brand emblem
  ctx.strokeStyle = '#2f855a';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(170, 185, 52, Math.PI * 0.2, Math.PI * 1.65);
  ctx.stroke();

  ctx.fillStyle = '#0b192c';
  ctx.beginPath();
  ctx.arc(170, 185, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0b192c';
  ctx.font = 'bold 74px "Outfit", system-ui, sans-serif';
  ctx.fillText('TERRALINE', 250, 195);

  ctx.fillStyle = '#475569';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('FRESH HOSPITALITY LOGISTICS', 254, 240);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(11, 25, 44, 0.58)');
  grad.addColorStop(0.55, 'rgba(11, 25, 44, 0.24)');
  grad.addColorStop(1, 'rgba(11, 25, 44, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
