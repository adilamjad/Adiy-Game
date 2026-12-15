import * as THREE from 'three';
import {
  getArtworkTexture,
  getBlueprintTexture,
  getClockFaceTexture,
  getMonitorTexture,
  getRugTexture,
} from './textures';
import type { PropSpec } from './types';

export interface BuiltProp {
  id: string;
  spec: PropSpec;
  group: THREE.Group;
  collider: THREE.Box2 | null;
  focusPoint: THREE.Vector3;
}

function mat(
  color: string | number,
  roughness = 0.65,
  metalness = 0.08,
  extra?: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(
  rt: number,
  rb: number,
  h: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  seg = 20,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const DEFAULT_NON_COLLIDING = new Set([
  'rug',
  'painting',
  'wallClock',
  'windowFrame',
  'mirror',
  'ceilingLight',
  'booksStack',
  'mug',
  'vase',
  'monitor',
  'globe',
  'trophy',
  'cushion',
  'candle',
  'tableLamp',
  'blueprintRoll',
]);

export function buildProp(spec: PropSpec): BuiltProp {
  const group = new THREE.Group();
  group.name = `prop:${spec.id}`;

  const primary = spec.color ?? '#5b6c88';
  const accent = spec.accentColor ?? '#d9a441';
  const wood = mat('#7a5234', 0.68, 0.05);
  const darkWood = mat('#49301e', 0.62, 0.08);
  const metal = mat('#323844', 0.35, 0.72);
  const brass = mat('#c8a253', 0.3, 0.78);

  switch (spec.kind) {
    case 'sofa': {
      const fabric = mat(primary, 0.85, 0.02);
      const pillowMat = mat(accent, 0.88, 0.02);
      group.add(box(2.3, 0.36, 0.92, fabric, 0, 0.3, 0));
      group.add(box(2.3, 0.52, 0.22, fabric, 0, 0.68, -0.35));
      group.add(box(0.22, 0.44, 0.92, fabric, -1.04, 0.56, 0));
      group.add(box(0.22, 0.44, 0.92, fabric, 1.04, 0.56, 0));
      // Cushions
      group.add(box(0.92, 0.14, 0.72, fabric, -0.47, 0.52, 0.06));
      group.add(box(0.92, 0.14, 0.72, fabric, 0.47, 0.52, 0.06));
      // Accent throw pillow
      const p1 = box(0.38, 0.34, 0.14, pillowMat, -0.76, 0.7, -0.14);
      p1.rotation.y = 0.28;
      p1.rotation.x = -0.2;
      group.add(p1);
      // Legs
      for (const lx of [-1.02, 1.02]) {
        for (const lz of [-0.36, 0.36]) {
          group.add(cyl(0.035, 0.025, 0.14, darkWood, lx, 0.07, lz, 10));
        }
      }
      break;
    }

    case 'armchair': {
      const fabric = mat(primary, 0.85, 0.02);
      const pillowMat = mat(accent, 0.86, 0.02);
      group.add(box(0.96, 0.34, 0.9, fabric, 0, 0.29, 0));
      group.add(box(0.96, 0.56, 0.2, fabric, 0, 0.68, -0.35));
      group.add(box(0.16, 0.38, 0.88, fabric, -0.42, 0.52, 0));
      group.add(box(0.16, 0.38, 0.88, fabric, 0.42, 0.52, 0));
      const cushion = box(0.36, 0.3, 0.12, pillowMat, 0.12, 0.63, -0.16);
      cushion.rotation.x = -0.18;
      group.add(cushion);
      for (const lx of [-0.38, 0.38]) {
        for (const lz of [-0.34, 0.34]) {
          group.add(cyl(0.032, 0.022, 0.14, darkWood, lx, 0.07, lz, 10));
        }
      }
      break;
    }

    case 'ottoman': {
      const fabric = mat(primary, 0.85, 0.02);
      const trim = mat(accent, 0.5, 0.2);
      group.add(cyl(0.42, 0.42, 0.32, fabric, 0, 0.26, 0, 24));
      group.add(cyl(0.43, 0.43, 0.05, trim, 0, 0.12, 0, 24));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        group.add(cyl(0.025, 0.02, 0.1, darkWood, Math.cos(a) * 0.28, 0.05, Math.sin(a) * 0.28, 8));
      }
      break;
    }

    case 'coffeeTable': {
      const topMat = mat(primary, 0.45, 0.08);
      group.add(box(1.32, 0.08, 0.72, topMat, 0, 0.46, 0));
      group.add(box(1.12, 0.04, 0.54, mat(accent, 0.55, 0.08), 0, 0.18, 0));
      for (const lx of [-0.56, 0.56]) {
        for (const lz of [-0.28, 0.28]) {
          group.add(box(0.06, 0.44, 0.06, darkWood, lx, 0.22, lz));
        }
      }
      break;
    }

    case 'diningTable': {
      const topMat = mat(primary, 0.48, 0.08);
      group.add(box(1.85, 0.09, 1.05, topMat, 0, 0.76, 0));
      for (const lx of [-0.8, 0.8]) {
        for (const lz of [-0.42, 0.42]) {
          group.add(box(0.075, 0.74, 0.075, darkWood, lx, 0.37, lz));
        }
      }
      break;
    }

    case 'desk': {
      const topMat = mat(primary, 0.5, 0.08);
      const drawerMat = mat(accent, 0.6, 0.1);
      group.add(box(1.64, 0.07, 0.82, topMat, 0, 0.76, 0));
      // Right drawer pedestal
      group.add(box(0.44, 0.68, 0.72, drawerMat, 0.56, 0.36, 0));
      group.add(box(0.36, 0.16, 0.03, brass, 0.56, 0.56, 0.37));
      group.add(box(0.36, 0.16, 0.03, brass, 0.56, 0.34, 0.37));
      // Left metal legs
      group.add(box(0.06, 0.74, 0.06, metal, -0.74, 0.37, -0.32));
      group.add(box(0.06, 0.74, 0.06, metal, -0.74, 0.37, 0.32));
      group.add(box(0.04, 0.04, 0.64, metal, -0.74, 0.14, 0));
      break;
    }

    case 'sideTable': {
      const topMat = mat(primary, 0.45, 0.1);
      group.add(cyl(0.36, 0.36, 0.06, topMat, 0, 0.58, 0, 24));
      group.add(cyl(0.05, 0.06, 0.52, metal, 0, 0.3, 0, 14));
      group.add(cyl(0.24, 0.26, 0.04, metal, 0, 0.02, 0, 20));
      break;
    }

    case 'chair': {
      const seatMat = mat(primary, 0.75, 0.05);
      group.add(box(0.48, 0.07, 0.48, seatMat, 0, 0.46, 0));
      group.add(box(0.46, 0.46, 0.07, seatMat, 0, 0.72, -0.21));
      for (const lx of [-0.19, 0.19]) {
        for (const lz of [-0.19, 0.19]) {
          group.add(cyl(0.024, 0.018, 0.45, darkWood, lx, 0.225, lz, 10));
        }
      }
      break;
    }

    case 'stool': {
      const topMat = mat(primary, 0.6, 0.08);
      group.add(cyl(0.23, 0.23, 0.06, topMat, 0, 0.56, 0, 20));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const leg = cyl(0.02, 0.016, 0.56, wood, Math.cos(a) * 0.15, 0.28, Math.sin(a) * 0.15, 8);
        leg.rotation.z = -Math.cos(a) * 0.1;
        leg.rotation.x = Math.sin(a) * 0.1;
        group.add(leg);
      }
      break;
    }

    case 'bookshelf': {
      const frameMat = mat(primary, 0.62, 0.05);
      const w = 1.44;
      const h = 2.05;
      const d = 0.4;
      group.add(box(0.07, h, d, frameMat, -w / 2, h / 2, 0));
      group.add(box(0.07, h, d, frameMat, w / 2, h / 2, 0));
      group.add(box(w + 0.07, 0.07, d, frameMat, 0, h, 0));
      group.add(box(w + 0.07, 0.07, d, frameMat, 0, 0.06, 0));
      group.add(box(w, h, 0.03, darkWood, 0, h / 2, -d / 2 + 0.02));

      const shelfYs = [0.46, 0.9, 1.34, 1.72];
      const bookPalette = ['#c94c4c', '#3d6b8e', '#4c8062', '#d4a24c', '#7a588c', '#c87346'];
      shelfYs.forEach((sy, sIdx) => {
        group.add(box(w, 0.045, d - 0.03, frameMat, 0, sy, 0.01));
        // Books sitting on each shelf
        for (let b = 0; b < 7; b++) {
          const isHighlight = sIdx === 2 && b === 3;
          const bColor = isHighlight ? accent : bookPalette[(sIdx * 5 + b * 2) % bookPalette.length];
          const bh = 0.24 + ((b * 7 + sIdx * 3) % 4) * 0.028;
          const bx = -0.54 + b * 0.17;
          group.add(box(0.085, bh, 0.24, mat(bColor, 0.72, 0.04), bx, sy + 0.022 + bh / 2, 0.03));
        }
      });
      break;
    }

    case 'cabinet': {
      const bodyMat = mat(primary, 0.55, 0.08);
      const doorMat = mat(accent, 0.52, 0.08);
      group.add(box(1.36, 0.84, 0.48, bodyMat, 0, 0.52, 0));
      group.add(box(0.62, 0.72, 0.03, doorMat, -0.33, 0.52, 0.245));
      group.add(box(0.62, 0.72, 0.03, doorMat, 0.33, 0.52, 0.245));
      group.add(cyl(0.018, 0.018, 0.14, brass, -0.07, 0.54, 0.27, 10));
      group.add(cyl(0.018, 0.018, 0.14, brass, 0.07, 0.54, 0.27, 10));
      for (const lx of [-0.58, 0.58]) {
        for (const lz of [-0.18, 0.18]) {
          group.add(box(0.06, 0.12, 0.06, darkWood, lx, 0.06, lz));
        }
      }
      break;
    }

    case 'rug': {
      const tex = getRugTexture(primary, accent, spec.variant ?? 'border');
      const rugMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.95,
        metalness: 0.0,
      });
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 2.2), rugMat);
      m.position.y = 0.01;
      m.receiveShadow = true;
      group.add(m);
      break;
    }

    case 'floorLamp': {
      const isLit = spec.lit !== false;
      const shadeMat = mat(primary, 0.65, 0.05, {
        emissive: isLit ? new THREE.Color('#ffda9e') : new THREE.Color('#000000'),
        emissiveIntensity: isLit ? 0.65 : 0,
      });
      group.add(cyl(0.22, 0.24, 0.04, metal, 0, 0.02, 0, 20));
      group.add(cyl(0.025, 0.028, 1.56, brass, 0, 0.82, 0, 12));
      group.add(cyl(0.18, 0.28, 0.34, shadeMat, 0, 1.68, 0, 20));
      if (isLit) {
        const bulb = new THREE.PointLight('#ffdca8', 2.4, 6.5, 1.8);
        bulb.position.set(0, 1.55, 0);
        group.add(bulb);
      }
      break;
    }

    case 'tableLamp': {
      const isLit = spec.lit !== false;
      const baseMat = mat(primary, 0.4, 0.2);
      const shadeMat = mat(accent, 0.7, 0.02, {
        emissive: isLit ? new THREE.Color('#ffe0a6') : new THREE.Color('#000000'),
        emissiveIntensity: isLit ? 0.7 : 0,
      });
      group.add(cyl(0.09, 0.13, 0.24, baseMat, 0, 0.12, 0, 18));
      group.add(cyl(0.018, 0.018, 0.12, brass, 0, 0.28, 0, 10));
      group.add(cyl(0.13, 0.19, 0.22, shadeMat, 0, 0.4, 0, 18));
      if (isLit) {
        const bulb = new THREE.PointLight('#ffe2ad', 1.6, 4.5, 1.8);
        bulb.position.set(0, 0.36, 0);
        group.add(bulb);
      }
      break;
    }

    case 'ceilingLight': {
      const isLit = spec.lit !== false;
      const domeMat = mat(primary, 0.35, 0.25);
      const glowMat = mat('#fff6df', 0.2, 0.0, {
        emissive: isLit ? new THREE.Color(accent) : new THREE.Color('#111111'),
        emissiveIntensity: isLit ? 1.2 : 0,
      });
      group.add(cyl(0.02, 0.02, 0.55, metal, 0, -0.28, 0, 10));
      group.add(cyl(0.12, 0.32, 0.18, domeMat, 0, -0.6, 0, 22));
      const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), glowMat);
      bulbMesh.position.set(0, -0.68, 0);
      group.add(bulbMesh);
      if (isLit) {
        const light = new THREE.PointLight(accent, 2.2, 9.0, 1.6);
        light.position.set(0, -0.82, 0);
        group.add(light);
      }
      break;
    }

    case 'pottedPlant': {
      const potMat = mat(primary, 0.72, 0.05);
      const soilMat = mat('#3e2d20', 0.95, 0.0);
      const leafMat = mat(accent, 0.68, 0.04);
      group.add(cyl(0.24, 0.18, 0.38, potMat, 0, 0.19, 0, 18));
      group.add(cyl(0.22, 0.22, 0.03, soilMat, 0, 0.37, 0, 16));
      group.add(cyl(0.03, 0.04, 0.58, mat('#5d432c', 0.85, 0.0), 0, 0.64, 0, 10));
      const crownOffsets: [number, number, number, number][] = [
        [0, 1.05, 0, 0.26],
        [0.19, 0.92, 0.12, 0.19],
        [-0.18, 0.9, 0.14, 0.2],
        [0.12, 0.95, -0.18, 0.18],
        [-0.16, 0.86, -0.16, 0.19],
      ];
      for (const [x, y, z, r] of crownOffsets) {
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
        s.position.set(x, y, z);
        s.castShadow = true;
        s.receiveShadow = true;
        group.add(s);
      }
      break;
    }

    case 'painting': {
      const frameMat = mat(primary, 0.45, 0.22);
      const tex = getArtworkTexture(spec.variant ?? 'sunset', accent);
      const artMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.04 });
      const fw = 1.38;
      const fh = 1.02;
      group.add(box(fw, fh, 0.05, frameMat, 0, 0, 0));
      const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.14, fh - 0.14), artMat);
      canvasMesh.position.set(0, 0, 0.028);
      group.add(canvasMesh);
      break;
    }

    case 'wallClock': {
      const rimMat = mat(primary, 0.38, 0.35);
      const tex = getClockFaceTexture(spec.variant ?? '10:10', accent);
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.05 });
      const body = cyl(0.36, 0.36, 0.07, rimMat, 0, 0, 0, 32);
      body.rotation.x = Math.PI / 2;
      group.add(body);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.31, 32), faceMat);
      face.position.set(0, 0, 0.038);
      group.add(face);
      break;
    }

    case 'booksStack': {
      const c1 = mat(primary, 0.72, 0.04);
      const c2 = mat(accent, 0.72, 0.04);
      const c3 = mat('#d9d2c5', 0.78, 0.02);
      group.add(box(0.28, 0.055, 0.2, c1, 0, 0.028, 0));
      const b2 = box(0.25, 0.05, 0.18, c2, 0.01, 0.08, 0);
      b2.rotation.y = 0.14;
      group.add(b2);
      const b3 = box(0.22, 0.045, 0.17, c3, -0.01, 0.128, 0);
      b3.rotation.y = -0.18;
      group.add(b3);
      break;
    }

    case 'mug': {
      const mugMat = mat(primary, 0.32, 0.08);
      group.add(cyl(0.055, 0.05, 0.11, mugMat, 0, 0.055, 0, 16));
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 8, 16), mugMat);
      handle.position.set(0.058, 0.058, 0);
      group.add(handle);
      group.add(cyl(0.048, 0.048, 0.01, mat('#3b2416', 0.2, 0.1), 0, 0.105, 0, 14));
      break;
    }

    case 'vase': {
      const vaseMat = mat(primary, 0.28, 0.18);
      const trimMat = mat(accent, 0.35, 0.25);
      group.add(cyl(0.08, 0.11, 0.16, vaseMat, 0, 0.08, 0, 18));
      group.add(cyl(0.05, 0.08, 0.14, vaseMat, 0, 0.22, 0, 18));
      group.add(cyl(0.062, 0.055, 0.03, trimMat, 0, 0.295, 0, 18));
      // Decorative sprig
      const stem = cyl(0.008, 0.008, 0.26, mat('#3a6b48', 0.7, 0), 0.01, 0.38, 0, 8);
      stem.rotation.z = 0.14;
      group.add(stem);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), mat(accent, 0.6, 0));
      bloom.position.set(-0.01, 0.5, 0);
      group.add(bloom);
      break;
    }

    case 'monitor': {
      const bezel = mat(primary, 0.35, 0.45);
      const tex = getMonitorTexture(spec.variant ?? 'code');
      const screenMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.45,
        roughness: 0.2,
      });
      group.add(box(0.24, 0.025, 0.18, bezel, 0, 0.012, 0));
      group.add(box(0.05, 0.18, 0.04, bezel, 0, 0.1, -0.02));
      group.add(box(0.68, 0.42, 0.04, bezel, 0, 0.36, 0));
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), screenMat);
      screen.position.set(0, 0.36, 0.022);
      group.add(screen);
      // Keyboard in front
      group.add(box(0.42, 0.02, 0.14, mat('#252a34', 0.5, 0.2), 0, 0.01, 0.22));
      break;
    }

    case 'globe': {
      const standMat = brass;
      const oceanMat = mat(primary, 0.45, 0.12);
      const landMat = mat(accent, 0.7, 0.05);
      group.add(cyl(0.11, 0.13, 0.03, standMat, 0, 0.015, 0, 18));
      group.add(cyl(0.018, 0.022, 0.14, standMat, 0, 0.09, 0, 10));
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 24, Math.PI * 1.15), standMat);
      arc.position.set(0, 0.28, 0);
      arc.rotation.z = -Math.PI / 2 - 0.1;
      group.add(arc);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 16), oceanMat);
      sphere.position.set(0, 0.28, 0);
      sphere.castShadow = true;
      group.add(sphere);
      // Stylized continent patches so rotation is visually noticeable
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), landMat);
      patch.scale.set(1.2, 0.7, 0.45);
      patch.position.set(0.08, 0.32, 0.11);
      group.add(patch);
      const patch2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), landMat);
      patch2.scale.set(1.0, 0.9, 0.4);
      patch2.position.set(-0.07, 0.24, 0.11);
      group.add(patch2);
      break;
    }

    case 'easel': {
      const eWood = mat(primary, 0.65, 0.05);
      const legL = box(0.055, 1.85, 0.055, eWood, -0.32, 0.9, 0.08);
      legL.rotation.z = -0.14;
      legL.rotation.x = -0.1;
      group.add(legL);
      const legR = box(0.055, 1.85, 0.055, eWood, 0.32, 0.9, 0.08);
      legR.rotation.z = 0.14;
      legR.rotation.x = -0.1;
      group.add(legR);
      const legBack = box(0.05, 1.75, 0.05, eWood, 0, 0.85, -0.36);
      legBack.rotation.x = 0.35;
      group.add(legBack);
      // Ledge + Canvas
      group.add(box(0.92, 0.05, 0.12, eWood, 0, 0.86, 0.12));
      const tex = getArtworkTexture(spec.variant ?? 'geometry', accent);
      const canvasPanel = box(0.84, 0.68, 0.04, mat('#efeae0', 0.8, 0), 0, 1.24, 0.1);
      canvasPanel.rotation.x = -0.1;
      group.add(canvasPanel);
      const artPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.78, 0.62),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }),
      );
      artPlane.position.set(0, 1.24, 0.125);
      artPlane.rotation.x = -0.1;
      group.add(artPlane);
      break;
    }

    case 'pedestalSculpture': {
      const pedMat = mat(primary, 0.35, 0.1);
      const sculpMat = mat(accent, 0.25, 0.65);
      group.add(box(0.56, 1.05, 0.56, pedMat, 0, 0.525, 0));
      group.add(box(0.62, 0.06, 0.62, pedMat, 0, 1.06, 0));
      let geom: THREE.BufferGeometry;
      if (spec.variant === 'octahedron') {
        geom = new THREE.OctahedronGeometry(0.24, 0);
      } else if (spec.variant === 'knot') {
        geom = new THREE.TorusKnotGeometry(0.16, 0.05, 48, 12);
      } else {
        geom = new THREE.TorusGeometry(0.19, 0.065, 14, 28);
      }
      const sculpture = new THREE.Mesh(geom, sculpMat);
      sculpture.position.set(0, 1.38, 0);
      sculpture.castShadow = true;
      group.add(sculpture);
      break;
    }

    case 'telescope': {
      const tubeMat = mat(primary, 0.3, 0.72);
      const accentMat = mat(accent, 0.32, 0.65);
      // Tripod legs
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = cyl(0.022, 0.016, 1.22, darkWood, Math.cos(a) * 0.26, 0.56, Math.sin(a) * 0.26, 8);
        leg.rotation.z = Math.cos(a) * 0.32;
        leg.rotation.x = -Math.sin(a) * 0.32;
        group.add(leg);
      }
      group.add(cyl(0.07, 0.07, 0.12, metal, 0, 1.15, 0, 12));
      const pitch = spec.variant === 'high' ? -0.58 : -0.22;
      const scopeGroup = new THREE.Group();
      scopeGroup.position.set(0, 1.24, 0);
      scopeGroup.rotation.x = pitch;
      const tube = cyl(0.085, 0.06, 1.02, tubeMat, 0, 0, 0, 20);
      tube.rotation.x = Math.PI / 2;
      scopeGroup.add(tube);
      const ring = cyl(0.095, 0.095, 0.1, accentMat, 0, 0, 0.48, 20);
      ring.rotation.x = Math.PI / 2;
      scopeGroup.add(ring);
      group.add(scopeGroup);
      break;
    }

    case 'windowFrame': {
      const frameMat = mat(primary, 0.5, 0.1);
      const glassMat = mat(accent, 0.1, 0.1, {
        emissive: new THREE.Color(accent),
        emissiveIntensity: 0.45,
      });
      group.add(box(1.9, 1.5, 0.06, frameMat, 0, 0, 0));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.32), glassMat);
      pane.position.set(0, 0, 0.032);
      group.add(pane);
      group.add(box(0.05, 1.36, 0.07, frameMat, 0, 0, 0.01));
      group.add(box(1.76, 0.05, 0.07, frameMat, 0, 0, 0.01));
      break;
    }

    case 'trophy': {
      const cupMat = mat(primary, 0.24, 0.82);
      group.add(box(0.14, 0.07, 0.14, darkWood, 0, 0.035, 0));
      group.add(cyl(0.025, 0.04, 0.11, cupMat, 0, 0.12, 0, 12));
      group.add(cyl(0.085, 0.04, 0.14, cupMat, 0, 0.23, 0, 16));
      break;
    }

    case 'cushion': {
      const cMat = mat(primary, 0.88, 0.02);
      const m = box(0.36, 0.12, 0.36, cMat, 0, 0.06, 0);
      group.add(m);
      break;
    }

    case 'candle': {
      const isLit = spec.lit !== false;
      const waxMat = mat(primary, 0.72, 0.02);
      group.add(cyl(0.055, 0.055, 0.02, brass, 0, 0.01, 0, 14));
      group.add(cyl(0.035, 0.038, 0.16, waxMat, 0, 0.1, 0, 14));
      if (isLit) {
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.018, 0.055, 10),
          mat('#ffbe44', 0.2, 0, {
            emissive: new THREE.Color('#ffaa22'),
            emissiveIntensity: 1.5,
          }),
        );
        flame.position.set(0, 0.21, 0);
        group.add(flame);
      }
      break;
    }

    case 'blueprintRoll': {
      const tex = getBlueprintTexture(accent);
      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.012, 0.44),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }),
      );
      sheet.position.set(0, 0.008, 0);
      sheet.receiveShadow = true;
      group.add(sheet);
      const roll = cyl(0.032, 0.032, 0.46, mat(primary, 0.7, 0.04), 0.31, 0.034, 0, 14);
      roll.rotation.x = Math.PI / 2;
      group.add(roll);
      break;
    }

    case 'orbStand': {
      const orbMat = mat(primary, 0.12, 0.35, {
        emissive: new THREE.Color(primary),
        emissiveIntensity: 0.35,
      });
      group.add(cyl(0.08, 0.11, 0.06, brass, 0, 0.03, 0, 16));
      group.add(cyl(0.022, 0.022, 0.1, brass, 0, 0.1, 0, 12));
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), orbMat);
      orb.position.set(0, 0.24, 0);
      orb.castShadow = true;
      group.add(orb);
      break;
    }

    case 'bed': {
      const frameMat = wood;
      const duvetMat = mat(primary, 0.88, 0.02);
      const pillowMat = mat(accent, 0.9, 0.02);
      const sheetMat = mat('#f5f3ee', 0.86, 0.02);
      // Frame & headboard
      group.add(box(1.66, 0.24, 2.08, frameMat, 0, 0.22, 0));
      group.add(box(1.72, 1.05, 0.12, darkWood, 0, 0.62, -1.0));
      // Mattress + folded blanket
      group.add(box(1.56, 0.22, 1.96, sheetMat, 0, 0.44, 0.02));
      group.add(box(1.58, 0.12, 1.32, duvetMat, 0, 0.54, 0.34));
      // Two pillows
      group.add(box(0.58, 0.14, 0.36, pillowMat, -0.38, 0.6, -0.7));
      group.add(box(0.58, 0.14, 0.36, pillowMat, 0.38, 0.6, -0.7));
      for (const lx of [-0.74, 0.74]) {
        for (const lz of [-0.94, 0.94]) {
          group.add(box(0.08, 0.12, 0.08, darkWood, lx, 0.06, lz));
        }
      }
      break;
    }

    case 'tvStand': {
      const standMat = mat(primary, 0.55, 0.08);
      const bezelMat = mat('#111827', 0.35, 0.5);
      const isLit = spec.lit !== false;
      const tex = getMonitorTexture(spec.variant ?? 'chart');
      const screenMat = isLit
        ? new THREE.MeshStandardMaterial({
            map: tex,
            emissiveMap: tex,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.42,
            roughness: 0.18,
          })
        : mat('#0c1018', 0.15, 0.2);
      group.add(box(1.68, 0.48, 0.48, standMat, 0, 0.3, 0));
      group.add(box(0.76, 0.34, 0.03, mat(accent, 0.5, 0.1), -0.4, 0.3, 0.245));
      group.add(box(0.76, 0.34, 0.03, mat(accent, 0.5, 0.1), 0.4, 0.3, 0.245));
      // TV panel
      group.add(box(0.32, 0.04, 0.2, bezelMat, 0, 0.56, 0));
      group.add(box(0.08, 0.16, 0.06, bezelMat, 0, 0.66, -0.02));
      group.add(box(1.36, 0.78, 0.05, bezelMat, 0, 1.08, -0.02));
      const tvPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.68), screenMat);
      tvPlane.position.set(0, 1.08, 0.008);
      group.add(tvPlane);
      break;
    }

    case 'fireplace': {
      const stoneMat = mat(primary, 0.82, 0.04);
      const mantelMat = mat(accent, 0.52, 0.06);
      const hearthMat = mat('#1c1917', 0.9, 0.02);
      const isLit = spec.lit !== false;
      // Surround & mantel shelf
      group.add(box(1.56, 1.18, 0.46, stoneMat, 0, 0.59, 0));
      group.add(box(1.72, 0.1, 0.56, mantelMat, 0, 1.22, 0.02));
      group.add(box(0.92, 0.74, 0.36, hearthMat, 0, 0.42, 0.08));
      // Logs
      const log1 = cyl(0.06, 0.06, 0.56, darkWood, 0, 0.14, 0.12, 10);
      log1.rotation.z = Math.PI / 2;
      group.add(log1);
      if (isLit) {
        const flameMat = mat('#ff8c1a', 0.2, 0, {
          emissive: new THREE.Color('#ff6b00'),
          emissiveIntensity: 1.5,
        });
        const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 10), flameMat);
        f1.position.set(-0.12, 0.34, 0.12);
        const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 10), flameMat);
        f2.position.set(0.06, 0.38, 0.1);
        group.add(f1, f2);
        const fireLight = new THREE.PointLight('#ff9436', 2.2, 5.8, 1.8);
        fireLight.position.set(0, 0.45, 0.45);
        group.add(fireLight);
      }
      break;
    }

    case 'piano': {
      const bodyMat = mat(primary, 0.25, 0.15);
      const keysMat = mat('#f8fafc', 0.3, 0.05);
      const trimMat = mat(accent, 0.32, 0.65);
      group.add(box(1.48, 1.18, 0.52, bodyMat, 0, 0.59, -0.06));
      group.add(box(1.48, 0.14, 0.32, bodyMat, 0, 0.72, 0.24));
      group.add(box(1.32, 0.05, 0.22, keysMat, 0, 0.81, 0.27));
      // Black keys strip
      for (let k = -5; k <= 5; k++) {
        if (k === -2 || k === 2) continue;
        group.add(box(0.05, 0.04, 0.12, mat('#111827', 0.4, 0.1), k * 0.11, 0.845, 0.22));
      }
      // Brass pedals & music rack
      group.add(box(0.56, 0.26, 0.03, trimMat, 0, 1.04, 0.21));
      group.add(box(0.06, 0.03, 0.12, brass, -0.1, 0.04, 0.22));
      group.add(box(0.06, 0.03, 0.12, brass, 0.1, 0.04, 0.22));
      break;
    }

    case 'aquarium': {
      const standMat = mat(primary, 0.52, 0.08);
      const isLit = spec.lit !== false;
      const waterMat = mat(accent, 0.15, 0.12, {
        emissive: isLit ? new THREE.Color(accent) : new THREE.Color('#000000'),
        emissiveIntensity: isLit ? 0.48 : 0.05,
        transparent: true,
        opacity: 0.82,
      });
      group.add(box(1.16, 0.74, 0.46, standMat, 0, 0.37, 0));
      group.add(box(1.12, 0.58, 0.42, waterMat, 0, 1.04, 0));
      // Rim top & bottom
      group.add(box(1.16, 0.05, 0.46, metal, 0, 0.75, 0));
      group.add(box(1.16, 0.06, 0.46, metal, 0, 1.34, 0));
      // Decorative coral/fish dots inside
      const fish1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat('#fb923c', 0.3, 0.1));
      fish1.scale.set(1.5, 0.8, 0.6);
      fish1.position.set(-0.22, 1.08, 0.04);
      const fish2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mat('#facc15', 0.3, 0.1));
      fish2.scale.set(1.4, 0.8, 0.6);
      fish2.position.set(0.24, 0.98, -0.02);
      group.add(fish1, fish2);
      if (isLit) {
        const tankLight = new THREE.PointLight(accent, 1.2, 3.8, 1.8);
        tankLight.position.set(0, 1.15, 0.3);
        group.add(tankLight);
      }
      break;
    }

    case 'chessTable': {
      const tableMat = mat(primary, 0.45, 0.08);
      group.add(box(0.76, 0.06, 0.76, tableMat, 0, 0.72, 0));
      group.add(cyl(0.06, 0.09, 0.68, darkWood, 0, 0.35, 0, 16));
      group.add(cyl(0.28, 0.32, 0.05, darkWood, 0, 0.025, 0, 20));
      // Checkered mini board (4x4 stylized tiles)
      const lightTile = mat('#f3ead8', 0.4, 0.04);
      const darkTile = mat(accent, 0.4, 0.08);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          group.add(
            box(0.13, 0.015, 0.13, (r + c) % 2 === 0 ? lightTile : darkTile, -0.195 + c * 0.13, 0.758, -0.195 + r * 0.13),
          );
        }
      }
      // A few tall chess pieces
      group.add(cyl(0.02, 0.032, 0.12, mat('#f8fafc', 0.3, 0.1), -0.195, 0.82, -0.195, 10));
      group.add(cyl(0.02, 0.032, 0.14, mat('#1e293b', 0.3, 0.1), 0.195, 0.83, 0.065, 10));
      group.add(cyl(0.02, 0.032, 0.11, mat('#f8fafc', 0.3, 0.1), 0.065, 0.815, -0.065, 10));
      break;
    }

    case 'mirror': {
      const frameMat = mat(primary, 0.32, 0.65);
      const glassMat = mat(accent, 0.06, 0.88, {
        emissive: new THREE.Color('#94a3b8'),
        emissiveIntensity: 0.14,
      });
      group.add(box(0.92, 1.38, 0.06, frameMat, 0, 0, 0));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.24), glassMat);
      pane.position.set(0, 0, 0.034);
      group.add(pane);
      break;
    }

    case 'floorFan': {
      const frameMat = mat(primary, 0.38, 0.62);
      const bladeMat = mat(accent, 0.45, 0.25);
      group.add(cyl(0.22, 0.24, 0.04, frameMat, 0, 0.02, 0, 20));
      group.add(cyl(0.026, 0.03, 1.08, frameMat, 0, 0.56, 0, 12));
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 10, 28), frameMat);
      cage.position.set(0, 1.18, 0.02);
      group.add(cage);
      group.add(cyl(0.055, 0.055, 0.1, frameMat, 0, 1.18, -0.02, 14));
      for (let i = 0; i < 3; i++) {
        const blade = box(0.08, 0.22, 0.015, bladeMat, 0, 0, 0);
        const a = (i / 3) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.12, 1.18 + Math.sin(a) * 0.12, 0.03);
        blade.rotation.z = a - Math.PI / 2;
        group.add(blade);
      }
      break;
    }

    case 'coatRack': {
      const poleMat = mat(primary, 0.55, 0.15);
      const hatMat = mat(accent, 0.85, 0.02);
      group.add(cyl(0.24, 0.28, 0.05, poleMat, 0, 0.025, 0, 18));
      group.add(cyl(0.032, 0.042, 1.66, poleMat, 0, 0.85, 0, 14));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const hook = cyl(0.014, 0.014, 0.22, brass, Math.cos(a) * 0.1, 1.56, Math.sin(a) * 0.1, 8);
        hook.rotation.z = -Math.cos(a) * 0.8;
        hook.rotation.x = Math.sin(a) * 0.8;
        group.add(hook);
      }
      // Hat resting on top
      group.add(cyl(0.2, 0.22, 0.03, hatMat, 0, 1.69, 0, 20));
      group.add(cyl(0.11, 0.13, 0.12, hatMat, 0, 1.76, 0, 18));
      break;
    }

    case 'guitarStand': {
      const bodyMat = mat(primary, 0.35, 0.14);
      const neckMat = mat(accent, 0.58, 0.08);
      // Stand tripod
      group.add(box(0.32, 0.03, 0.28, metal, 0, 0.02, 0));
      group.add(cyl(0.018, 0.018, 0.72, metal, 0, 0.36, -0.08, 10));
      // Guitar tilted slightly back
      const guitar = new THREE.Group();
      guitar.position.set(0, 0.38, 0.03);
      guitar.rotation.x = -0.18;
      const lower = cyl(0.2, 0.2, 0.09, bodyMat, 0, -0.1, 0, 20);
      lower.rotation.x = Math.PI / 2;
      const upper = cyl(0.145, 0.145, 0.09, bodyMat, 0, 0.12, 0, 20);
      upper.rotation.x = Math.PI / 2;
      const hole = cyl(0.055, 0.055, 0.096, mat('#1c1917', 0.9, 0), 0, 0.02, 0, 16);
      hole.rotation.x = Math.PI / 2;
      guitar.add(lower, upper, hole);
      guitar.add(box(0.055, 0.56, 0.035, neckMat, 0, 0.52, -0.01));
      guitar.add(box(0.085, 0.14, 0.035, darkWood, 0, 0.84, -0.01));
      group.add(guitar);
      break;
    }
  }

  group.position.set(...spec.position);
  if (spec.rotationY) group.rotation.y = spec.rotationY;
  if (spec.rotationZ) group.rotation.z = spec.rotationZ;
  if (typeof spec.scale === 'number') {
    group.scale.setScalar(spec.scale);
  } else if (Array.isArray(spec.scale)) {
    group.scale.set(...spec.scale);
  }

  group.updateMatrixWorld(true);
  const bbox3 = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  bbox3.getCenter(center);

  const shouldCollide =
    spec.collider !== undefined ? spec.collider : !DEFAULT_NON_COLLIDING.has(spec.kind);
  let collider: THREE.Box2 | null = null;
  if (shouldCollide && !bbox3.isEmpty()) {
    collider = new THREE.Box2(
      new THREE.Vector2(bbox3.min.x, bbox3.min.z),
      new THREE.Vector2(bbox3.max.x, bbox3.max.z),
    );
  }

  return {
    id: spec.id,
    spec,
    group,
    collider,
    focusPoint: center,
  };
}
