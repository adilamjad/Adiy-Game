import * as THREE from 'three';
import type { FloorStyle } from './types';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function getFloorTexture(style: FloorStyle): THREE.CanvasTexture {
  const key = `floor:${style}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 512);

  if (style === 'oak' || style === 'walnut') {
    const base = style === 'oak' ? '#b88a58' : '#6b472d';
    const alt = style === 'oak' ? '#a97b4a' : '#5b3b24';
    const seam = style === 'oak' ? '#7b5531' : '#3d2514';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const offset = (row % 2) * 128;
      for (let col = -1; col < 3; col++) {
        const x = col * 256 + offset;
        ctx.fillStyle = (row + col) % 2 === 0 ? base : alt;
        ctx.fillRect(x, y, 256, plankH);

        // Subtle wood grain lines
        ctx.strokeStyle = 'rgba(40, 20, 5, 0.08)';
        ctx.lineWidth = 1.5;
        for (let g = 6; g < plankH; g += 10) {
          ctx.beginPath();
          ctx.moveTo(x, y + g);
          ctx.bezierCurveTo(x + 80, y + g + 2, x + 170, y + g - 2, x + 256, y + g);
          ctx.stroke();
        }

        ctx.strokeStyle = seam;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 256, plankH);
      }
    }
  } else if (style === 'herringbone') {
    ctx.fillStyle = '#9c7148';
    ctx.fillRect(0, 0, 512, 512);
    const step = 64;
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#a87c52' : '#8b613c';
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = 'rgba(55, 32, 16, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + step, y + step);
        ctx.stroke();
        ctx.strokeRect(x, y, step, step);
      }
    }
  } else if (style === 'tile') {
    const size = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#e8e4da' : '#cfc9bc';
        ctx.fillRect(x * size, y * size, size, size);
        ctx.strokeStyle = '#aba496';
        ctx.lineWidth = 3;
        ctx.strokeRect(x * size, y * size, size, size);
      }
    }
  } else if (style === 'marble') {
    ctx.fillStyle = '#ecebe8';
    ctx.fillRect(0, 0, 512, 512);
    // Marble veining
    ctx.strokeStyle = 'rgba(130, 138, 150, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      const startY = (i * 37) % 512;
      ctx.moveTo(0, startY);
      ctx.bezierCurveTo(170, startY + ((i % 3) - 1) * 45, 340, startY - ((i % 2) * 35), 512, (startY + 60) % 512);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160, 160, 165, 0.45)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 512; k += 256) {
      ctx.strokeRect(k, 0, 256, 256);
      ctx.strokeRect(k, 256, 256, 256);
    }
  } else {
    // slate
    const size = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const shade = 62 + ((x * 7 + y * 13) % 14);
        ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 14})`;
        ctx.fillRect(x * size, y * size, size, size);
        ctx.strokeStyle = '#252b34';
        ctx.lineWidth = 3;
        ctx.strokeRect(x * size, y * size, size, size);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getRugTexture(primary: string, accent: string, pattern = 'border'): THREE.CanvasTexture {
  const key = `rug:${primary}:${accent}:${pattern}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven noise lines
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 512; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Border frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 22;
  ctx.strokeRect(28, 28, 456, 456);
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 56, 400, 400);

  if (pattern === 'diamond') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(256, 96);
    ctx.lineTo(416, 256);
    ctx.lineTo(256, 416);
    ctx.lineTo(96, 256);
    ctx.closePath();
    ctx.stroke();
  } else if (pattern === 'stripes') {
    ctx.fillStyle = accent;
    for (let y = 110; y <= 380; y += 68) {
      ctx.fillRect(72, y, 368, 18);
    }
  } else {
    // medallion
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 256, 95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 256, 42, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getClockFaceTexture(timeStr = '10:10', accent = '#d9534f'): THREE.CanvasTexture {
  const key = `clock:${timeStr}:${accent}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  // Dial face
  ctx.fillStyle = '#faf7f0';
  ctx.beginPath();
  ctx.arc(256, 256, 240, 0, Math.PI * 2);
  ctx.fill();

  // Outer ticks
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const inner = i % 3 === 0 ? 182 : 198;
    const outer = 224;
    ctx.strokeStyle = i % 3 === 0 ? '#1b2230' : '#5c6678';
    ctx.lineWidth = i % 3 === 0 ? 12 : 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(angle) * inner, 256 + Math.sin(angle) * inner);
    ctx.lineTo(256 + Math.cos(angle) * outer, 256 + Math.sin(angle) * outer);
    ctx.stroke();
  }

  // Parse HH:MM
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  const hours = Number.isFinite(hRaw) ? hRaw % 12 : 10;
  const mins = Number.isFinite(mRaw) ? mRaw % 60 : 10;

  const hourAngle = ((hours + mins / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minAngle = (mins / 60) * Math.PI * 2 - Math.PI / 2;

  // Hour hand
  ctx.strokeStyle = '#181e2a';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 256);
  ctx.lineTo(256 + Math.cos(hourAngle) * 124, 256 + Math.sin(hourAngle) * 124);
  ctx.stroke();

  // Minute hand
  ctx.strokeStyle = '#2c3648';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(256, 256);
  ctx.lineTo(256 + Math.cos(minAngle) * 176, 256 + Math.sin(minAngle) * 176);
  ctx.stroke();

  // Center pin
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(256, 256, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getArtworkTexture(variant = 'sunset', accent = '#f2b880'): THREE.CanvasTexture {
  const key = `art:${variant}:${accent}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 384);

  if (variant === 'sunset') {
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#2a3d66');
    grad.addColorStop(0.55, '#d96b43');
    grad.addColorStop(1, '#f4c27f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 384);

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(330, 170, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e2538';
    ctx.beginPath();
    ctx.moveTo(0, 384);
    ctx.lineTo(0, 260);
    ctx.lineTo(140, 200);
    ctx.lineTo(260, 275);
    ctx.lineTo(390, 215);
    ctx.lineTo(512, 270);
    ctx.lineTo(512, 384);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 'geometry') {
    ctx.fillStyle = '#f4efe4';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#264653';
    ctx.fillRect(48, 44, 180, 296);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(320, 172, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.moveTo(210, 340);
    ctx.lineTo(440, 340);
    ctx.lineTo(325, 195);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 'botanical') {
    ctx.fillStyle = '#e8efe6';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#2d5a42';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(256, 355);
    ctx.quadraticCurveTo(235, 210, 265, 58);
    ctx.stroke();

    const leaves: [number, number, number][] = [
      [195, 260, -0.6],
      [310, 240, 0.55],
      [192, 185, -0.5],
      [318, 165, 0.5],
      [212, 118, -0.45],
      [298, 105, 0.45],
    ];
    ctx.fillStyle = accent;
    for (const [lx, ly, rot] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (variant === 'starChart') {
    ctx.fillStyle = '#0e172a';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = 'rgba(218, 190, 118, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 192, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 192, 92, 0, Math.PI * 2);
    ctx.stroke();

    // Constellation lines
    const pts: [number, number][] = [
      [145, 130],
      [215, 110],
      [268, 175],
      [345, 145],
      [372, 232],
      [282, 265],
      [195, 245],
    ];
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    for (const [x, y] of pts) {
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 'waves') {
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(0, 0, 512, 384);
    const bands = ['#1d4e89', '#00b2ca', accent, '#16324f'];
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      const baseY = 120 + i * 62;
      ctx.moveTo(0, 384);
      ctx.lineTo(0, baseY);
      for (let x = 0; x <= 512; x += 64) {
        ctx.quadraticCurveTo(x + 32, baseY - 26, x + 64, baseY);
      }
      ctx.lineTo(512, 384);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    // arch
    ctx.fillStyle = '#f6e7d8';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(256, 210, 122, Math.PI, 0);
    ctx.lineTo(378, 355);
    ctx.lineTo(134, 355);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2d3142';
    ctx.beginPath();
    ctx.arc(256, 150, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getMonitorTexture(variant = 'code'): THREE.CanvasTexture {
  const key = `monitor:${variant}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 320);

  if (variant === 'amber') {
    ctx.fillStyle = '#1f160d';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(28, 28, 456, 28);
    ctx.fillStyle = '#fbbf24';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(36, 84 + i * 32, 160 + ((i * 67) % 240), 14);
    }
  } else if (variant === 'chart') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 320);
    const heights = [90, 150, 120, 210, 175, 240];
    heights.forEach((h, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#34d399';
      ctx.fillRect(52 + i * 70, 280 - h, 44, h);
    });
  } else {
    // code
    ctx.fillStyle = '#101827';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 108, 320);
    const colors = ['#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#e2e8f0'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(132 + (i % 3) * 20, 34 + i * 28, 120 + ((i * 53) % 190), 12);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getBlueprintTexture(accent = '#ffffff'): THREE.CanvasTexture {
  const key = `blueprint:${accent}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#1b4978';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  for (let y = 0; y <= 384; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, 260, 180);
  ctx.strokeRect(316, 120, 130, 160);
  ctx.beginPath();
  ctx.arc(186, 146, 52, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}
