import type {
  DifficultyLabel,
  FloorStyle,
  LevelSpec,
  MutationSpec,
  PropKind,
  PropSpec,
} from './types';

interface ThemeTemplate {
  name: string;
  subtitle: string;
  wallColor: string;
  ceilingColor?: string;
  floorStyle: FloorStyle;
  trimColor: string;
  ambientTint: string;
  lightIntensity: number;
  palette: string[];
  accents: string[];
  wallAnchors: PropKind[];
  floorProps: PropKind[];
  tabletopProps: PropKind[];
  wallDecor: PropKind[];
}

const THEMES: ThemeTemplate[] = [
  {
    name: 'Cozy Bedroom',
    subtitle: 'Soft fabrics, warm lamps, and quiet corners — scan closely.',
    wallColor: '#e8e2d8',
    floorStyle: 'oak',
    trimColor: '#ffffff',
    ambientTint: '#fff6e8',
    lightIntensity: 1.02,
    palette: ['#3b5d7a', '#b85c48', '#5c7c66', '#8f623c', '#d4a259'],
    accents: ['#f3d9a4', '#e07a5f', '#7dd3fc', '#fde68a'],
    wallAnchors: ['bed', 'cabinet', 'bookshelf', 'tvStand'],
    floorProps: ['armchair', 'sideTable', 'floorLamp', 'pottedPlant', 'coatRack', 'ottoman', 'floorFan'],
    tabletopProps: ['tableLamp', 'booksStack', 'mug', 'candle', 'vase'],
    wallDecor: ['painting', 'mirror', 'windowFrame', 'wallClock'],
  },
  {
    name: 'Hearth Lounge',
    subtitle: 'Warm firelight, plush seating, and subtle parlor details.',
    wallColor: '#ded8ce',
    floorStyle: 'herringbone',
    trimColor: '#f5f2eb',
    ambientTint: '#ffeed6',
    lightIntensity: 0.98,
    palette: ['#4a5568', '#9c4a3b', '#2d5a4c', '#7a5234', '#c9933b'],
    accents: ['#f4a261', '#e9c46a', '#38bdf8', '#f8fafc'],
    wallAnchors: ['fireplace', 'bookshelf', 'cabinet', 'tvStand'],
    floorProps: ['sofa', 'coffeeTable', 'armchair', 'floorLamp', 'pottedPlant', 'chessTable', 'ottoman'],
    tabletopProps: ['vase', 'booksStack', 'mug', 'candle', 'trophy'],
    wallDecor: ['painting', 'wallClock', 'mirror', 'windowFrame'],
  },
  {
    name: 'Music Conservatory',
    subtitle: 'Instruments, acoustics, and refined lighting — catch the sour note.',
    wallColor: '#2c3645',
    ceilingColor: '#202836',
    floorStyle: 'walnut',
    trimColor: '#d4af37',
    ambientTint: '#eae8ff',
    lightIntensity: 0.94,
    palette: ['#1f2430', '#7c2d3e', '#2b5968', '#6b472d', '#c8a253'],
    accents: ['#d4af37', '#f4a261', '#38bdf8', '#fde047'],
    wallAnchors: ['piano', 'bookshelf', 'fireplace', 'cabinet'],
    floorProps: ['guitarStand', 'armchair', 'stool', 'sideTable', 'floorLamp', 'pottedPlant', 'pedestalSculpture'],
    tabletopProps: ['candle', 'booksStack', 'trophy', 'orbStand', 'vase'],
    wallDecor: ['painting', 'wallClock', 'mirror'],
  },
  {
    name: 'Aquarium Retreat',
    subtitle: 'Cool reflections, glass tanks, and modern furnishings.',
    wallColor: '#e2e9ee',
    floorStyle: 'marble',
    trimColor: '#334155',
    ambientTint: '#ebf7ff',
    lightIntensity: 1.04,
    palette: ['#1e3a5f', '#0d9488', '#475569', '#334155', '#2563eb'],
    accents: ['#38bdf8', '#2dd4bf', '#f59e0b', '#e2e8f0'],
    wallAnchors: ['aquarium', 'tvStand', 'cabinet', 'bookshelf'],
    floorProps: ['sofa', 'coffeeTable', 'armchair', 'pottedPlant', 'floorLamp', 'sideTable', 'floorFan'],
    tabletopProps: ['vase', 'mug', 'orbStand', 'tableLamp', 'booksStack'],
    wallDecor: ['painting', 'windowFrame', 'wallClock', 'mirror'],
  },
  {
    name: 'Grand Library',
    subtitle: 'Shelves, chessboards, globes, and quiet timepieces.',
    wallColor: '#d9d1c3',
    floorStyle: 'walnut',
    trimColor: '#4a3525',
    ambientTint: '#ffebd6',
    lightIntensity: 0.95,
    palette: ['#5c3a22', '#6b2737', '#2b4c3f', '#3d5a80', '#8f5b3c'],
    accents: ['#d4af37', '#e76f51', '#22c55e', '#38bdf8'],
    wallAnchors: ['bookshelf', 'fireplace', 'cabinet', 'desk'],
    floorProps: ['chessTable', 'armchair', 'desk', 'chair', 'floorLamp', 'sideTable', 'pottedPlant', 'coatRack'],
    tabletopProps: ['globe', 'tableLamp', 'booksStack', 'candle', 'mug', 'trophy'],
    wallDecor: ['wallClock', 'painting', 'windowFrame'],
  },
  {
    name: 'Modern Loft',
    subtitle: 'Clean geometry, studio seating, and contemporary art.',
    wallColor: '#eceef2',
    floorStyle: 'tile',
    trimColor: '#1e293b',
    ambientTint: '#f5f8ff',
    lightIntensity: 1.05,
    palette: ['#334155', '#e07a5f', '#2a9d8f', '#d49a4a', '#475569'],
    accents: ['#f59e0b', '#38bdf8', '#ef4444', '#f8fafc'],
    wallAnchors: ['tvStand', 'cabinet', 'aquarium', 'bookshelf'],
    floorProps: ['sofa', 'coffeeTable', 'diningTable', 'chair', 'floorLamp', 'pottedPlant', 'floorFan', 'guitarStand'],
    tabletopProps: ['monitor', 'mug', 'vase', 'booksStack', 'blueprintRoll'],
    wallDecor: ['painting', 'wallClock', 'windowFrame', 'mirror'],
  },
  {
    name: "Architect's Atelier",
    subtitle: 'Blueprints, drafting desks, easels, and sculpted forms.',
    wallColor: '#e5e7eb',
    floorStyle: 'marble',
    trimColor: '#334155',
    ambientTint: '#f2f7ff',
    lightIntensity: 1.02,
    palette: ['#1e293b', '#475569', '#8f623c', '#0f766e', '#c45b47'],
    accents: ['#38bdf8', '#facc15', '#f97316', '#f8fafc'],
    wallAnchors: ['bookshelf', 'cabinet', 'desk', 'aquarium'],
    floorProps: ['diningTable', 'easel', 'stool', 'pedestalSculpture', 'chair', 'floorLamp', 'pottedPlant'],
    tabletopProps: ['blueprintRoll', 'monitor', 'trophy', 'mug', 'orbStand', 'booksStack'],
    wallDecor: ['painting', 'wallClock', 'windowFrame'],
  },
  {
    name: 'Midnight Observatory',
    subtitle: 'Star charts, brass optics, glowing orbs, and dark timber.',
    wallColor: '#1e293b',
    ceilingColor: '#131b2b',
    floorStyle: 'slate',
    trimColor: '#c8a253',
    ambientTint: '#dce8ff',
    lightIntensity: 0.92,
    palette: ['#1d4e68', '#5c3c24', '#7c2d3e', '#2c3e50', '#c8a253'],
    accents: ['#38bdf8', '#a855f7', '#fbbf24', '#10b981'],
    wallAnchors: ['bookshelf', 'cabinet', 'piano', 'fireplace'],
    floorProps: ['telescope', 'desk', 'chair', 'armchair', 'pedestalSculpture', 'chessTable', 'floorLamp', 'sideTable'],
    tabletopProps: ['orbStand', 'globe', 'candle', 'booksStack', 'blueprintRoll', 'trophy'],
    wallDecor: ['painting', 'wallClock', 'mirror'],
  },
  {
    name: 'Botanical Sunroom',
    subtitle: 'Lush greenery, warm oak, and bright garden windows.',
    wallColor: '#e9efe7',
    floorStyle: 'oak',
    trimColor: '#ffffff',
    ambientTint: '#f4fff0',
    lightIntensity: 1.08,
    palette: ['#3a6b48', '#c46f4c', '#8f623c', '#2c5f4b', '#d9a441'],
    accents: ['#52b788', '#f4a261', '#fde047', '#f8fafc'],
    wallAnchors: ['cabinet', 'aquarium', 'bookshelf', 'fireplace'],
    floorProps: ['pottedPlant', 'armchair', 'diningTable', 'chair', 'easel', 'sideTable', 'ottoman', 'floorFan'],
    tabletopProps: ['vase', 'mug', 'candle', 'booksStack', 'tableLamp'],
    wallDecor: ['windowFrame', 'painting', 'wallClock'],
  },
  {
    name: 'Executive Suite',
    subtitle: 'Polished stone, dark leather tones, and understated detail.',
    wallColor: '#2f3542',
    ceilingColor: '#242936',
    floorStyle: 'herringbone',
    trimColor: '#c8a253',
    ambientTint: '#f0ece6',
    lightIntensity: 0.95,
    palette: ['#1f2937', '#4a301d', '#6b2737', '#334155', '#5c4028'],
    accents: ['#d4af37', '#38bdf8', '#e07a5f', '#e2e8f0'],
    wallAnchors: ['desk', 'fireplace', 'bookshelf', 'cabinet', 'tvStand'],
    floorProps: ['sofa', 'coffeeTable', 'armchair', 'chair', 'coatRack', 'chessTable', 'floorLamp', 'pottedPlant'],
    tabletopProps: ['monitor', 'globe', 'trophy', 'tableLamp', 'mug', 'booksStack'],
    wallDecor: ['painting', 'wallClock', 'mirror'],
  },
];

const ART_VARIANTS = ['sunset', 'geometry', 'botanical', 'starChart', 'waves', 'arch'];
const CLOCK_TIMES = ['10:10', '03:45', '07:20', '01:50'];
const MONITOR_VARIANTS = ['code', 'chart', 'amber'];
const RUG_VARIANTS = ['medallion', 'diamond', 'stripes', 'border'];
const SCULPTURE_VARIANTS = ['torus', 'octahedron', 'knot'];

const COLOR_NAMES: Record<string, string> = {
  '#ef4444': 'bright red',
  '#38bdf8': 'sky blue',
  '#10b981': 'emerald green',
  '#f59e0b': 'amber gold',
  '#a855f7': 'vivid violet',
  '#f43f5e': 'crimson rose',
  '#facc15': 'bright yellow',
  '#14b8a6': 'teal',
};
const MUTATION_SWATCHES = Object.keys(COLOR_NAMES);

const FOOTPRINT_RADIUS: Partial<Record<PropKind, number>> = {
  sofa: 1.35,
  bed: 1.4,
  diningTable: 1.25,
  desk: 1.1,
  fireplace: 1.05,
  tvStand: 1.05,
  piano: 1.05,
  bookshelf: 0.95,
  cabinet: 0.95,
  aquarium: 0.9,
  coffeeTable: 0.95,
  armchair: 0.78,
  easel: 0.75,
  chessTable: 0.68,
  telescope: 0.68,
  pedestalSculpture: 0.62,
  pottedPlant: 0.55,
  sideTable: 0.55,
  ottoman: 0.55,
  chair: 0.55,
  floorLamp: 0.48,
  floorFan: 0.48,
  coatRack: 0.48,
  guitarStand: 0.48,
  stool: 0.45,
};

const SURFACE_HEIGHT: Partial<Record<PropKind, number>> = {
  coffeeTable: 0.5,
  diningTable: 0.805,
  desk: 0.795,
  sideTable: 0.61,
  cabinet: 0.94,
};

const PROP_LABELS: Record<PropKind, string> = {
  sofa: 'sofa',
  armchair: 'armchair',
  coffeeTable: 'coffee table',
  diningTable: 'dining table',
  desk: 'desk',
  chair: 'chair',
  stool: 'stool',
  bookshelf: 'bookshelf',
  rug: 'center rug',
  floorLamp: 'floor lamp',
  tableLamp: 'table lamp',
  pottedPlant: 'potted plant',
  painting: 'framed painting',
  wallClock: 'wall clock',
  booksStack: 'stack of books',
  mug: 'mug',
  vase: 'floral vase',
  monitor: 'desktop monitor',
  globe: 'globe',
  easel: 'artist easel',
  pedestalSculpture: 'pedestal sculpture',
  telescope: 'brass telescope',
  windowFrame: 'window',
  sideTable: 'side table',
  ottoman: 'ottoman',
  cabinet: 'cabinet',
  ceilingLight: 'ceiling pendant light',
  trophy: 'trophy',
  cushion: 'cushion',
  candle: 'candle',
  blueprintRoll: 'blueprint sheet',
  orbStand: 'crystal orb',
  bed: 'bed',
  tvStand: 'TV console',
  fireplace: 'fireplace',
  piano: 'upright piano',
  aquarium: 'aquarium',
  chessTable: 'chess table',
  mirror: 'wall mirror',
  floorFan: 'standing fan',
  coatRack: 'coat rack',
  guitarStand: 'acoustic guitar',
};

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickDifferent<T>(arr: readonly T[], exclude: T | undefined): T {
  const candidates = arr.filter((item) => item !== exclude);
  return candidates.length > 0 ? pick(candidates) : arr[0];
}

function difficultyForLevel(levelNumber: number): DifficultyLabel {
  if (levelNumber <= 3) return 'Easy';
  if (levelNumber <= 6) return 'Medium';
  if (levelNumber <= 9) return 'Hard';
  if (levelNumber <= 14) return 'Very Hard';
  return 'Master';
}

interface PlacedBox {
  x: number;
  z: number;
  r: number;
}

export function generateProceduralLevel(levelNumber: number, lastThemeIndex = -1): {
  level: LevelSpec;
  themeIndex: number;
} {
  let themeIndex = Math.floor(Math.random() * THEMES.length);
  if (themeIndex === lastThemeIndex) {
    themeIndex = (themeIndex + 1) % THEMES.length;
  }
  const theme = THEMES[themeIndex];
  const difficulty = difficultyForLevel(levelNumber);

  // Room expands gradually with level
  const size = Math.min(12.2, 9.2 + Math.floor((levelNumber - 1) / 3) * 0.6);
  const width = Number(size.toFixed(1));
  const depth = Number(size.toFixed(1));
  const height = levelNumber >= 9 ? 4.4 : 4.2;
  const halfW = width / 2;
  const halfD = depth / 2;
  const spawn: [number, number] = [0, Number((halfD - 2.65).toFixed(2))];

  const props: PropSpec[] = [];
  const placed: PlacedBox[] = [
    // Reserve spacious spawn zone & initial corridor
    { x: spawn[0], z: spawn[1], r: 1.25 },
  ];
  let idCounter = 1;
  const nextId = (prefix: string) => `p${levelNumber}-${prefix}-${idCounter++}`;

  const canPlace = (x: number, z: number, r: number): boolean => {
    if (Math.abs(x) + r > halfW - 0.15) return false;
    if (Math.abs(z) + r > halfD - 0.15) return false;
    for (const b of placed) {
      if (Math.hypot(x - b.x, z - b.z) < r + b.r + 0.18) {
        return false;
      }
    }
    return true;
  };

  // 1. Center rug
  props.push({
    id: nextId('rug'),
    kind: 'rug',
    position: [0, 0, -0.5],
    color: pick(theme.palette),
    accentColor: pick(theme.accents),
    variant: pick(RUG_VARIANTS),
  });

  // 2. Wall-anchored large furniture (North, West, East walls)
  const wallTargetCount = Math.min(6, 2 + Math.floor(levelNumber / 2));
  interface WallSlot {
    x: number;
    z: number;
    rotY: number;
    wall: 'N' | 'W' | 'E';
  }
  const wallSlots: WallSlot[] = [
    { x: 0, z: -halfD + 0.65, rotY: 0, wall: 'N' },
    { x: -halfW * 0.52, z: -halfD + 0.65, rotY: 0, wall: 'N' },
    { x: halfW * 0.52, z: -halfD + 0.65, rotY: 0, wall: 'N' },
    { x: -halfW + 0.65, z: -halfD * 0.35, rotY: Math.PI / 2, wall: 'W' },
    { x: -halfW + 0.65, z: halfD * 0.28, rotY: Math.PI / 2, wall: 'W' },
    { x: halfW - 0.65, z: -halfD * 0.35, rotY: -Math.PI / 2, wall: 'E' },
    { x: halfW - 0.65, z: halfD * 0.28, rotY: -Math.PI / 2, wall: 'E' },
  ];
  // Shuffle wall slots
  for (let i = wallSlots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [wallSlots[i], wallSlots[j]] = [wallSlots[j], wallSlots[i]];
  }

  const surfaceProps: PropSpec[] = [];
  let wallPlaced = 0;

  for (const slot of wallSlots) {
    if (wallPlaced >= wallTargetCount) break;
    const kind = pick(theme.wallAnchors);
    const radius = FOOTPRINT_RADIUS[kind] ?? 0.9;
    // Beds & desks stick further into the room
    const inset = kind === 'bed' ? 1.15 : kind === 'desk' ? 0.58 : 0.45;
    const px =
      slot.wall === 'W' ? -halfW + inset : slot.wall === 'E' ? halfW - inset : slot.x;
    const pz = slot.wall === 'N' ? -halfD + inset : slot.z;

    if (!canPlace(px, pz, radius)) continue;
    placed.push({ x: px, z: pz, r: radius });

    const spec: PropSpec = {
      id: nextId(kind),
      kind,
      position: [Number(px.toFixed(2)), 0, Number(pz.toFixed(2))],
      rotationY: slot.rotY,
      color: pick(theme.palette),
      accentColor: pick(theme.accents),
      lit: kind === 'fireplace' || kind === 'tvStand' || kind === 'aquarium' ? true : undefined,
      variant: kind === 'tvStand' ? pick(MONITOR_VARIANTS) : undefined,
    };
    props.push(spec);
    if (SURFACE_HEIGHT[kind] !== undefined) {
      surfaceProps.push(spec);
    }
    wallPlaced++;
  }

  // 3. Floor props (scales smoothly with level number)
  const floorTargetCount = Math.min(16, 4 + Math.floor(levelNumber * 0.9));
  let floorPlaced = 0;

  for (let attempt = 0; attempt < 95 && floorPlaced < floorTargetCount; attempt++) {
    const kind = pick(theme.floorProps);
    const radius = FOOTPRINT_RADIUS[kind] ?? 0.65;
    const x = (Math.random() * 2 - 1) * (halfW - radius - 0.35);
    const z = (Math.random() * 2 - 1) * (halfD - radius - 0.35);

    if (!canPlace(x, z, radius)) continue;
    placed.push({ x, z, r: radius });

    // Orient toward room center with slight natural jitter
    const rotY = Math.atan2(-x, -z) + (Math.random() - 0.5) * 0.4;
    const spec: PropSpec = {
      id: nextId(kind),
      kind,
      position: [Number(x.toFixed(2)), 0, Number(z.toFixed(2))],
      rotationY: Number(rotY.toFixed(2)),
      color: pick(theme.palette),
      accentColor: pick(theme.accents),
      lit: kind === 'floorLamp' ? true : undefined,
      variant:
        kind === 'easel'
          ? pick(ART_VARIANTS)
          : kind === 'pedestalSculpture'
            ? pick(SCULPTURE_VARIANTS)
            : kind === 'telescope'
              ? 'low'
              : undefined,
    };
    props.push(spec);
    if (SURFACE_HEIGHT[kind] !== undefined) {
      surfaceProps.push(spec);
    }
    floorPlaced++;
  }

  // 4. Tabletop props placed flush on top of placed tables/desks/cabinets
  const maxTabletop = Math.min(12, 2 + Math.floor(levelNumber * 0.7));
  let tabletopPlaced = 0;
  for (const surface of surfaceProps) {
    if (tabletopPlaced >= maxTabletop) break;
    const topY = SURFACE_HEIGHT[surface.kind];
    if (topY === undefined) continue;

    const slotsPerSurface = surface.kind === 'sideTable' ? 1 : levelNumber >= 5 ? 2 : 1;
    for (let s = 0; s < slotsPerSurface && tabletopPlaced < maxTabletop; s++) {
      const kind = pick(theme.tabletopProps);
      const offsetLocal = slotsPerSurface === 1 ? 0 : s === 0 ? -0.32 : 0.32;
      const rot = surface.rotationY ?? 0;
      const tx = surface.position[0] + Math.cos(rot) * offsetLocal;
      const tz = surface.position[2] - Math.sin(rot) * offsetLocal;

      props.push({
        id: nextId(kind),
        kind,
        position: [Number(tx.toFixed(2)), topY, Number(tz.toFixed(2))],
        rotationY: rot,
        color: pick(theme.palette),
        accentColor: pick(theme.accents),
        lit: kind === 'tableLamp' || kind === 'candle' ? true : undefined,
        variant: kind === 'monitor' ? pick(MONITOR_VARIANTS) : undefined,
      });
      tabletopPlaced++;
    }
  }

  // 5. Wall decor (paintings, wall clocks, windows, mirrors)
  const wallDecorSlots: Array<{ pos: [number, number, number]; rotY: number }> = [
    { pos: [0, 2.25, Number((-halfD + 0.04).toFixed(2))], rotY: 0 },
    { pos: [Number((-halfW * 0.55).toFixed(2)), 2.25, Number((-halfD + 0.04).toFixed(2))], rotY: 0 },
    { pos: [Number((halfW * 0.55).toFixed(2)), 2.25, Number((-halfD + 0.04).toFixed(2))], rotY: 0 },
    { pos: [Number((-halfW + 0.04).toFixed(2)), 2.25, -1.2], rotY: Math.PI / 2 },
    { pos: [Number((-halfW + 0.04).toFixed(2)), 2.25, 1.4], rotY: Math.PI / 2 },
    { pos: [Number((halfW - 0.04).toFixed(2)), 2.25, -1.2], rotY: -Math.PI / 2 },
    { pos: [Number((halfW - 0.04).toFixed(2)), 2.25, 1.4], rotY: -Math.PI / 2 },
  ];
  for (let i = wallDecorSlots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [wallDecorSlots[i], wallDecorSlots[j]] = [wallDecorSlots[j], wallDecorSlots[i]];
  }

  const decorCount = Math.min(wallDecorSlots.length, 3 + Math.floor(levelNumber / 3));
  let hasClock = false;
  for (let i = 0; i < decorCount; i++) {
    const slot = wallDecorSlots[i];
    // Guarantee at least one wall clock on Hard+ levels for awesome time-shift puzzles
    let kind: PropKind;
    if (levelNumber >= 6 && !hasClock && i === 0) {
      kind = 'wallClock';
      hasClock = true;
    } else {
      kind = pick(theme.wallDecor);
      if (kind === 'wallClock' && hasClock) kind = 'painting';
      if (kind === 'wallClock') hasClock = true;
    }

    props.push({
      id: nextId(kind),
      kind,
      position: slot.pos,
      rotationY: slot.rotY,
      color: kind === 'windowFrame' ? '#ffffff' : pick(theme.palette),
      accentColor: kind === 'windowFrame' ? '#bfe3f7' : pick(theme.accents),
      variant:
        kind === 'painting'
          ? pick(ART_VARIANTS)
          : kind === 'wallClock'
            ? pick(CLOCK_TIMES)
            : undefined,
    });
  }

  // 6. Overhead ceiling light
  props.push({
    id: nextId('ceilingLight'),
    kind: 'ceilingLight',
    position: [0, height, -0.6],
    color: pick(theme.palette),
    accentColor: '#fff1cc',
    lit: true,
  });

  const mutations = buildAutoMutations(props, levelNumber, halfW, halfD);

  return {
    themeIndex,
    level: {
      levelNumber,
      title: theme.name,
      difficultyLabel: difficulty,
      subtitle: theme.subtitle,
      room: {
        width,
        depth,
        height,
        wallColor: theme.wallColor,
        ceilingColor: theme.ceilingColor,
        floorStyle: theme.floorStyle,
        trimColor: theme.trimColor,
        ambientTint: theme.ambientTint,
        lightIntensity: theme.lightIntensity,
      },
      spawn,
      props,
      mutations,
    },
  };
}

function buildAutoMutations(
  props: PropSpec[],
  levelNumber: number,
  halfW: number,
  halfD: number,
): MutationSpec[] {
  const easy: MutationSpec[] = [];
  const medium: MutationSpec[] = [];
  const hard: MutationSpec[] = [];
  const master: MutationSpec[] = [];

  for (const prop of props) {
    const label = PROP_LABELS[prop.kind];

    // Wall clock time change (Hard / Master)
    if (prop.kind === 'wallClock') {
      const nextTime = pickDifferent(CLOCK_TIMES, prop.variant);
      const m: MutationSpec = {
        id: `mut-${prop.id}-time`,
        targetPropId: prop.id,
        patch: { variant: nextTime },
        description: `The wall clock shifted from ${prop.variant ?? '10:10'} to ${nextTime}.`,
      };
      hard.push(m);
      master.push(m);
      continue;
    }

    // Light/fire/screen state toggle (Medium / Hard / Master)
    if (
      prop.kind === 'fireplace' ||
      prop.kind === 'floorLamp' ||
      prop.kind === 'tableLamp' ||
      prop.kind === 'ceilingLight' ||
      prop.kind === 'aquarium' ||
      prop.kind === 'candle'
    ) {
      const desc =
        prop.kind === 'fireplace'
          ? 'The fireplace flames went out.'
          : prop.kind === 'candle'
            ? 'A lit candle was extinguished.'
            : prop.kind === 'aquarium'
              ? 'The aquarium light turned off.'
              : `The ${label} was switched off.`;
      const m: MutationSpec = {
        id: `mut-${prop.id}-lit`,
        targetPropId: prop.id,
        patch: { lit: false },
        description: desc,
      };
      if (prop.kind === 'candle') {
        hard.push(m);
        master.push(m);
      } else {
        medium.push(m);
        hard.push(m);
      }
    }

    // Painting / mirror / easel changes
    if (prop.kind === 'painting') {
      const nextArt = pickDifferent(ART_VARIANTS, prop.variant);
      medium.push({
        id: `mut-${prop.id}-art`,
        targetPropId: prop.id,
        patch: { variant: nextArt },
        description: `One of the framed paintings changed artwork style.`,
      });
      medium.push({
        id: `mut-${prop.id}-tilt`,
        targetPropId: prop.id,
        patch: { rotationZ: 0.24 },
        description: `One of the framed paintings became noticeably tilted.`,
      });
      master.push({
        id: `mut-${prop.id}-flip`,
        targetPropId: prop.id,
        patch: { rotationZ: Math.PI },
        description: `One of the framed paintings was hung upside down.`,
      });
    }

    if (prop.kind === 'mirror') {
      hard.push({
        id: `mut-${prop.id}-tilt`,
        targetPropId: prop.id,
        patch: { rotationZ: 0.18 },
        description: `The wall mirror became tilted.`,
      });
    }

    if (prop.kind === 'monitor' || prop.kind === 'tvStand') {
      const nextScreen = pickDifferent(MONITOR_VARIANTS, prop.variant);
      medium.push({
        id: `mut-${prop.id}-screen`,
        targetPropId: prop.id,
        patch: { variant: nextScreen },
        description: `The ${label} screen display changed.`,
      });
    }

    if (prop.kind === 'telescope') {
      hard.push({
        id: `mut-${prop.id}-pitch`,
        targetPropId: prop.id,
        patch: { variant: 'high' },
        description: `The brass telescope tilted steeper toward the ceiling.`,
      });
      master.push({
        id: `mut-${prop.id}-pitch-m`,
        targetPropId: prop.id,
        patch: { variant: 'high' },
        description: `The brass telescope tilted steeper toward the ceiling.`,
      });
    }

    if (prop.kind === 'bookshelf') {
      const nextAccent = pickDifferent(MUTATION_SWATCHES, prop.accentColor);
      hard.push({
        id: `mut-${prop.id}-book`,
        targetPropId: prop.id,
        patch: { accentColor: nextAccent },
        description: `A highlight book on the bookshelf changed to ${COLOR_NAMES[nextAccent]}.`,
      });
      master.push({
        id: `mut-${prop.id}-book-m`,
        targetPropId: prop.id,
        patch: { accentColor: nextAccent },
        description: `A highlight book on the bookshelf changed to ${COLOR_NAMES[nextAccent]}.`,
      });
    }

    // Small tabletop props (remove or color swap)
    if (
      prop.kind === 'mug' ||
      prop.kind === 'vase' ||
      prop.kind === 'booksStack' ||
      prop.kind === 'trophy' ||
      prop.kind === 'orbStand' ||
      prop.kind === 'globe' ||
      prop.kind === 'blueprintRoll'
    ) {
      const nextColor = pickDifferent(MUTATION_SWATCHES, prop.color);
      medium.push({
        id: `mut-${prop.id}-rem`,
        targetPropId: prop.id,
        remove: true,
        focusPosition: [prop.position[0], prop.position[1] + 0.18, prop.position[2]],
        description: `The ${label} disappeared from its surface.`,
      });
      hard.push({
        id: `mut-${prop.id}-col`,
        targetPropId: prop.id,
        patch: { color: nextColor },
        description: `The ${label} changed color to ${COLOR_NAMES[nextColor]}.`,
      });
      master.push({
        id: `mut-${prop.id}-col-m`,
        targetPropId: prop.id,
        patch: { color: nextColor },
        description: `The ${label} changed color to ${COLOR_NAMES[nextColor]}.`,
      });
    }

    // Rug color change (Easy)
    if (prop.kind === 'rug') {
      const nextColor = pickDifferent(MUTATION_SWATCHES, prop.color);
      easy.push({
        id: `mut-${prop.id}-color`,
        targetPropId: prop.id,
        patch: { color: nextColor },
        description: `The center rug changed color to ${COLOR_NAMES[nextColor]}.`,
      });
    }

    // Medium/Large floor furniture
    if (
      prop.kind === 'armchair' ||
      prop.kind === 'ottoman' ||
      prop.kind === 'stool' ||
      prop.kind === 'chair' ||
      prop.kind === 'pottedPlant' ||
      prop.kind === 'guitarStand' ||
      prop.kind === 'floorFan' ||
      prop.kind === 'coatRack' ||
      prop.kind === 'pedestalSculpture'
    ) {
      const nextColor = pickDifferent(MUTATION_SWATCHES, prop.color);
      easy.push({
        id: `mut-${prop.id}-rem`,
        targetPropId: prop.id,
        remove: true,
        focusPosition: [prop.position[0], 0.65, prop.position[2]],
        description: `The ${label} was removed from the room.`,
      });
      easy.push({
        id: `mut-${prop.id}-col`,
        targetPropId: prop.id,
        patch: { color: nextColor },
        description: `The ${label} changed color to ${COLOR_NAMES[nextColor]}.`,
      });
      medium.push({
        id: `mut-${prop.id}-rot`,
        targetPropId: prop.id,
        patch: { rotationY: (prop.rotationY ?? 0) + Math.PI / 2 },
        description: `The ${label} was rotated 90 degrees.`,
      });
      if (prop.kind === 'pedestalSculpture' || prop.kind === 'chair' || prop.kind === 'guitarStand') {
        hard.push({
          id: `mut-${prop.id}-rot-h`,
          targetPropId: prop.id,
          patch: { rotationY: (prop.rotationY ?? 0) + Math.PI / 2 },
          description: `The ${label} was rotated 90 degrees.`,
        });
      }
    }

    // Large anchor color/accent tweaks
    if (prop.kind === 'sofa' || prop.kind === 'bed' || prop.kind === 'piano') {
      const nextAccent = pickDifferent(MUTATION_SWATCHES, prop.accentColor);
      easy.push({
        id: `mut-${prop.id}-color`,
        targetPropId: prop.id,
        patch: { color: nextAccent },
        description: `The ${label} changed color to ${COLOR_NAMES[nextAccent]}.`,
      });
      hard.push({
        id: `mut-${prop.id}-accent`,
        targetPropId: prop.id,
        patch: { accentColor: nextAccent },
        description:
          prop.kind === 'sofa'
            ? `The throw pillow on the sofa changed to ${COLOR_NAMES[nextAccent]}.`
            : prop.kind === 'bed'
              ? `The pillows on the bed changed to ${COLOR_NAMES[nextAccent]}.`
              : `The music rack accent on the piano changed to ${COLOR_NAMES[nextAccent]}.`,
      });
    }
  }

  // Pick tier-appropriate pool with graceful fallbacks
  let pool: MutationSpec[];
  if (levelNumber <= 3) {
    pool = [...easy, ...medium.slice(0, 2)];
  } else if (levelNumber <= 6) {
    pool = [...medium, ...easy.slice(0, 2)];
  } else if (levelNumber <= 11) {
    pool = [...hard, ...medium.slice(0, 2)];
  } else {
    pool = [...master, ...hard];
  }

  if (pool.length === 0) {
    // Guaranteed fallback so every procedural room has at least one mutation
    const fallbackProp = props[0];
    pool = [
      {
        id: `mut-fallback-${levelNumber}`,
        targetPropId: fallbackProp.id,
        patch: { position: [Math.min(halfW - 1, 1.5), 0, Math.max(-halfD + 1, -1.5)] },
        description: `The ${PROP_LABELS[fallbackProp.kind]} shifted position.`,
      },
    ];
  }

  return pool;
}
