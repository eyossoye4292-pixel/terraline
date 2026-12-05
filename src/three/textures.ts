import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createRoadTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  // Asphalt base
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 44 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp edge shoulder lines
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(22, 0, 10, 512);
  ctx.fillRect(480, 0, 10, 512);

  // Dashed center line
  ctx.fillStyle = '#f8fafc';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(250, y, 12, 52);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createVanLiveryTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 512);

  // Clean crisp white body panel
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Deep navy bottom band
  ctx.fillStyle = '#0b192c';
  ctx.fillRect(0, 355, 1024, 157);

  // Fresh green sweeping diagonal ribbon
  ctx.fillStyle = '#2f855a';
  ctx.beginPath();
  ctx.moveTo(0, 355);
  ctx.lineTo(1024, 275);
  ctx.lineTo(1024, 330);
  ctx.lineTo(0, 385);
  ctx.closePath();
  ctx.fill();

  // Light sky blue accent stripe
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.moveTo(0, 342);
  ctx.lineTo(1024, 256);
  ctx.lineTo(1024, 275);
  ctx.lineTo(0, 355);
  ctx.closePath();
  ctx.fill();

  // Geometric Terraline route emblem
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

  // Brand wordmark
  ctx.fillStyle = '#0b192c';
  ctx.font = 'bold 74px "Outfit", system-ui, sans-serif';
  ctx.fillText('TERRALINE', 250, 195);

  ctx.fillStyle = '#475569';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('FRESH HOSPITALITY LOGISTICS', 254, 240);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createCropFieldTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(0, 0, 512, 512);

  // Rich tilled soil furrows
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = '#4a3228';
    ctx.fillRect(x, 0, 14, 512);
    ctx.fillStyle = '#6d4c3d';
    ctx.fillRect(x + 14, 0, 18, 512);
  }

  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createWoodCrateTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#c89b66';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal slats
  ctx.fillStyle = '#b1824d';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 6);
    ctx.fillStyle = '#d5aa76';
    ctx.fillRect(0, y + 6, 256, 52);
    ctx.fillStyle = '#b1824d';
  }

  // Border frame
  ctx.strokeStyle = '#9c6e3b';
  ctx.lineWidth = 24;
  ctx.strokeRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(11, 25, 44, 0.55)');
  grad.addColorStop(0.55, 'rgba(11, 25, 44, 0.22)');
  grad.addColorStop(1, 'rgba(11, 25, 44, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createHotelFacadeTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 512, 512);

  // Architectural limestone panel joints
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}
