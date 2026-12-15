export type FloorStyle =
  | 'oak'
  | 'walnut'
  | 'tile'
  | 'marble'
  | 'slate'
  | 'herringbone';

export type PropKind =
  | 'sofa'
  | 'armchair'
  | 'coffeeTable'
  | 'diningTable'
  | 'desk'
  | 'chair'
  | 'stool'
  | 'bookshelf'
  | 'rug'
  | 'floorLamp'
  | 'tableLamp'
  | 'pottedPlant'
  | 'painting'
  | 'wallClock'
  | 'booksStack'
  | 'mug'
  | 'vase'
  | 'monitor'
  | 'globe'
  | 'easel'
  | 'pedestalSculpture'
  | 'telescope'
  | 'windowFrame'
  | 'sideTable'
  | 'ottoman'
  | 'cabinet'
  | 'ceilingLight'
  | 'trophy'
  | 'cushion'
  | 'candle'
  | 'blueprintRoll'
  | 'orbStand'
  | 'bed'
  | 'tvStand'
  | 'fireplace'
  | 'piano'
  | 'aquarium'
  | 'chessTable'
  | 'mirror'
  | 'floorFan'
  | 'coatRack'
  | 'guitarStand';

export interface PropSpec {
  id: string;
  kind: PropKind;
  position: [number, number, number];
  rotationY?: number;
  rotationZ?: number;
  scale?: number | [number, number, number];
  color?: string;
  accentColor?: string;
  variant?: string;
  lit?: boolean;
  hidden?: boolean;
  collider?: boolean;
}

export interface RoomTheme {
  width: number;
  depth: number;
  height: number;
  wallColor: string;
  ceilingColor?: string;
  floorStyle: FloorStyle;
  trimColor: string;
  ambientTint: string;
  keyLightColor?: string;
  lightIntensity: number;
}

export interface MutationSpec {
  id: string;
  targetPropId: string;
  description: string;
  patch?: Partial<PropSpec>;
  remove?: boolean;
  focusPosition?: [number, number, number];
}

export type DifficultyLabel = 'Easy' | 'Medium' | 'Hard' | 'Very Hard' | 'Master';

export interface LevelSpec {
  levelNumber: number;
  title: string;
  difficultyLabel: DifficultyLabel;
  subtitle: string;
  room: RoomTheme;
  spawn: [number, number];
  props: PropSpec[];
  mutations: MutationSpec[];
}

export type GameMode = 'classic' | 'endless';
export type CameraMode = 'third-person' | 'first-person';

export type GamePhase =
  | 'title'
  | 'study'
  | 'teleporting'
  | 'inspect'
  | 'reveal'
  | 'summary';

export type AnswerKind = 'same' | 'different' | 'timeout';

export interface ScoreBreakdown {
  basePoints: number;
  roomASpeedBonus: number;
  roomBSpeedBonus: number;
  streakBonus: number;
  totalDelta: number;
}

export interface LevelOutcome {
  levelNumber: number;
  levelTitle: string;
  difficultyLabel: DifficultyLabel;
  actuallyDifferent: boolean;
  answer: AnswerKind;
  correct: boolean;
  scoreDelta: number;
  breakdown: ScoreBreakdown;
  streakAfter: number;
  totalScoreAfter: number;
  differenceDescription: string;
  roomATimeSaved: number;
  timeRemaining: number;
}

export interface HudState {
  phase: GamePhase;
  gameMode: GameMode;
  levelNumber: number;
  totalLevels: number | null;
  levelTitle: string;
  difficultyLabel: DifficultyLabel;
  roomLabel: 'ROOM A · MEMORIZE' | 'ROOM B · INSPECT' | 'TELEPORTING';
  timeRemaining: number;
  maxTime: number;
  score: number;
  streak: number;
  livesRemaining: number | null;
  maxLives: number | null;
  muted: boolean;
  cameraMode: CameraMode;
}
