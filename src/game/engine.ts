import * as THREE from 'three';
import { SoundEngine } from './audio';
import { ThirdPersonController } from './character';
import { generateProceduralLevel } from './generator';
import { LEVELS } from './levels';
import { buildProp } from './props';
import { getFloorTexture } from './textures';
import type {
  AnswerKind,
  CameraMode,
  GameMode,
  GamePhase,
  HudState,
  LevelOutcome,
  LevelSpec,
  MutationSpec,
  PropSpec,
  RoomTheme,
  ScoreBreakdown,
} from './types';

export interface GameCompletionSummary {
  gameMode: GameMode;
  outcomes: LevelOutcome[];
  finalScore: number;
  correctCount: number;
  levelsCompleted: number;
  totalElapsedSeconds: number;
  cameraMode: CameraMode;
  endedEarly: boolean;
  outOfLives: boolean;
  eligibleForLeaderboard: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (state: HudState) => void;
  onTeleportPulse: (active: boolean) => void;
  onLevelComplete: (outcome: LevelOutcome, isRunOver: boolean) => void;
  onGameComplete: (summary: GameCompletionSummary) => void;
  onAnnounce: (message: string, urgent?: boolean) => void;
}

const PHASE_DURATION_SECONDS = 60;
const TELEPORT_DURATION_SECONDS = 1.25;
const ENDLESS_MAX_LIVES = 3;

interface ActiveLevelPlan {
  isDifferent: boolean;
  mutation: MutationSpec | null;
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly sound = new SoundEngine();

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controller: ThirdPersonController;

  private roomGroup: THREE.Group | null = null;
  private lightGroup: THREE.Group | null = null;
  private teleportGroup: THREE.Group | null = null;
  private beaconGroup: THREE.Group | null = null;

  private phase: GamePhase = 'title';
  private paused = false;
  private gameMode: GameMode = 'classic';
  private currentLevelNumber = 1;
  private activeLevel: LevelSpec = LEVELS[0];
  private activePlan: ActiveLevelPlan = { isDifferent: false, mutation: null };
  private lastProceduralTheme = -1;

  private score = 0;
  private streak = 0;
  private livesRemaining = ENDLESS_MAX_LIVES;
  private totalElapsedSeconds = 0;
  private roomATimeSaved = 0;
  private timeRemaining = PHASE_DURATION_SECONDS;
  private lastTickWholeSecond = PHASE_DURATION_SECONDS;
  private teleportElapsed = 0;
  private teleportSwapped = false;

  private classicPlans: ActiveLevelPlan[] = [];
  private outcomes: LevelOutcome[] = [];
  private revealFocusPoint: THREE.Vector3 | null = null;
  private revealOrbitAngle = 0;

  private rafId = 0;
  private lastFrameTime = performance.now();
  private lastHudPush = 0;
  private titleOrbitAngle = 0;

  private readonly onResizeBound: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c111b');

    this.camera = new THREE.PerspectiveCamera(
      58,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60,
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.controller = new ThirdPersonController(this.renderer.domElement);
    this.scene.add(this.controller.group);

    this.buildRoomForLevel(LEVELS[0], null);
    this.controller.setEnabled(false);

    this.onResizeBound = this.onResize.bind(this);
    window.addEventListener('resize', this.onResizeBound);

    this.pushHud(true);
    this.lastFrameTime = performance.now();
    this.loop();
  }

  public startNewGame(options?: { cameraMode?: CameraMode; gameMode?: GameMode }): void {
    if (options?.cameraMode) {
      this.controller.setCameraMode(options.cameraMode);
    }
    this.gameMode = options?.gameMode ?? this.gameMode;
    this.paused = false;
    this.score = 0;
    this.streak = 0;
    this.livesRemaining = ENDLESS_MAX_LIVES;
    this.totalElapsedSeconds = 0;
    this.currentLevelNumber = 1;
    this.lastProceduralTheme = -1;
    this.outcomes = [];
    this.classicPlans = this.generateClassicPlans();
    this.startLevel(1);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    const activePhase = this.phase === 'study' || this.phase === 'inspect';
    this.controller.setEnabled(activePhase && !paused);
  }

  public endGameEarly(): void {
    if (this.phase === 'title' || this.phase === 'summary') return;
    this.paused = false;
    this.clearBeacon();
    this.clearTeleportVfx();
    this.callbacks.onTeleportPulse(false);
    this.finishRun(true, false);
  }

  public setCameraMode(mode: CameraMode): void {
    const inActiveView = (this.phase === 'study' || this.phase === 'inspect') && !this.paused;
    this.controller.setCameraMode(mode, inActiveView ? this.camera : undefined);
    if (this.phase === 'title' || this.phase === 'summary') {
      this.controller.setAvatarVisible(true);
    }
    this.pushHud(true);
    this.callbacks.onAnnounce(
      mode === 'first-person' ? 'Switched to First-Person View.' : 'Switched to Third-Person View.',
    );
  }

  public toggleCameraMode(): CameraMode {
    const next: CameraMode =
      this.controller.getCameraMode() === 'first-person' ? 'third-person' : 'first-person';
    this.setCameraMode(next);
    return next;
  }

  public getCameraMode(): CameraMode {
    return this.controller.getCameraMode();
  }

  public getGameMode(): GameMode {
    return this.gameMode;
  }

  public setVirtualMove(forward: number, right: number): void {
    this.controller.setVirtualMove(forward, right);
  }

  public skipStudyToTeleport(): void {
    if (this.phase !== 'study' || this.paused) return;
    this.beginTeleport();
  }

  public submitAnswer(answer: 'same' | 'different'): void {
    if (this.phase !== 'inspect' || this.paused) return;
    this.resolveLevel(answer);
  }

  public advanceAfterReveal(): void {
    if (this.phase !== 'reveal') return;
    this.clearBeacon();

    if (this.gameMode === 'classic') {
      if (this.currentLevelNumber < LEVELS.length) {
        this.startLevel(this.currentLevelNumber + 1);
      } else {
        this.finishRun(false, false);
      }
    } else {
      if (this.livesRemaining <= 0) {
        this.finishRun(false, true);
      } else {
        this.startLevel(this.currentLevelNumber + 1);
      }
    }
  }

  public toggleMute(): boolean {
    const muted = this.sound.toggleMute();
    this.pushHud(true);
    return muted;
  }

  public setSdkForcedMute(forced: boolean): void {
    this.sound.setForcedMuted(forced);
    this.pushHud(true);
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  private finishRun(endedEarly: boolean, outOfLives: boolean): void {
    this.phase = 'summary';
    this.controller.setEnabled(false);
    this.controller.setAvatarVisible(true);
    this.pushHud(true);

    const correctCount = this.outcomes.filter((o) => o.correct).length;
    const levelsCompleted = this.outcomes.length;

    // Classic requires finishing all 10 levels to rank; Endless ranks whenever at least 1 level was played
    const eligibleForLeaderboard =
      this.gameMode === 'classic' ? !endedEarly && levelsCompleted === LEVELS.length : levelsCompleted >= 1;

    this.callbacks.onGameComplete({
      gameMode: this.gameMode,
      outcomes: [...this.outcomes],
      finalScore: this.score,
      correctCount,
      levelsCompleted,
      totalElapsedSeconds: Math.max(1, Math.round(this.totalElapsedSeconds)),
      cameraMode: this.controller.getCameraMode(),
      endedEarly,
      outOfLives,
      eligibleForLeaderboard,
    });
  }

  private generateClassicPlans(): ActiveLevelPlan[] {
    const flags: boolean[] = [true, true, true, true, true, true, false, false, false, false];
    for (let i = flags.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [flags[i], flags[j]] = [flags[j], flags[i]];
    }

    return LEVELS.map((level, idx) => {
      const isDifferent = flags[idx];
      if (!isDifferent || level.mutations.length === 0) {
        return { isDifferent: false, mutation: null };
      }
      const mutation = level.mutations[Math.floor(Math.random() * level.mutations.length)];
      return { isDifferent: true, mutation };
    });
  }

  private pickPlanForProcedural(level: LevelSpec): ActiveLevelPlan {
    // 58% chance of subtle difference, 42% identical so neither answer can be blindly spammed
    const isDifferent = Math.random() < 0.58 && level.mutations.length > 0;
    if (!isDifferent) {
      return { isDifferent: false, mutation: null };
    }
    const mutation = level.mutations[Math.floor(Math.random() * level.mutations.length)];
    return { isDifferent: true, mutation };
  }

  private startLevel(levelNumber: number): void {
    this.currentLevelNumber = levelNumber;
    this.clearBeacon();
    this.clearTeleportVfx();

    if (this.gameMode === 'classic') {
      this.activeLevel = LEVELS[levelNumber - 1];
      this.activePlan = this.classicPlans[levelNumber - 1];
    } else {
      const generated = generateProceduralLevel(levelNumber, this.lastProceduralTheme);
      this.lastProceduralTheme = generated.themeIndex;
      this.activeLevel = generated.level;
      this.activePlan = this.pickPlanForProcedural(generated.level);
    }

    this.buildRoomForLevel(this.activeLevel, null);
    this.phase = 'study';
    this.roomATimeSaved = 0;
    this.timeRemaining = PHASE_DURATION_SECONDS;
    this.lastTickWholeSecond = PHASE_DURATION_SECONDS;
    this.controller.setEnabled(true);
    this.controller.snapCamera(this.camera);

    this.pushHud(true);
    this.callbacks.onAnnounce(
      `Level ${this.activeLevel.levelNumber}: ${this.activeLevel.title}. Room A — memorize the room in 60 seconds.`,
    );
  }

  private beginTeleport(): void {
    this.roomATimeSaved = Math.max(0, this.timeRemaining);
    this.phase = 'teleporting';
    this.teleportElapsed = 0;
    this.teleportSwapped = false;
    this.controller.setEnabled(false);
    this.spawnTeleportVfx();
    this.sound.playTeleport();
    this.callbacks.onTeleportPulse(true);
    this.callbacks.onAnnounce('Teleporting to Room B.', true);
    this.pushHud(true);
  }

  private finishTeleportIntoRoomB(): void {
    this.clearTeleportVfx();
    this.callbacks.onTeleportPulse(false);
    this.phase = 'inspect';
    this.timeRemaining = PHASE_DURATION_SECONDS;
    this.lastTickWholeSecond = PHASE_DURATION_SECONDS;
    this.controller.setEnabled(!this.paused);
    this.controller.snapCamera(this.camera);

    this.pushHud(true);
    this.callbacks.onAnnounce(
      'Arrived in Room B. You have 60 seconds to decide: Same or Different?',
    );
  }

  private resolveLevel(answer: AnswerKind): void {
    const level = this.activeLevel;
    const plan = this.activePlan;
    const actuallyDifferent = plan.isDifferent;

    let correct = false;
    if (answer === 'same' && !actuallyDifferent) correct = true;
    if (answer === 'different' && actuallyDifferent) correct = true;

    const roomBSaved = Math.max(0, this.timeRemaining);
    let breakdown: ScoreBreakdown;

    if (correct) {
      this.streak += 1;
      const basePoints = Math.min(300, 100 + (level.levelNumber - 1) * 10);
      const roomASpeedBonus = Math.round(this.roomATimeSaved); // +1 pt / sec saved in Room A
      const roomBSpeedBonus = Math.round(roomBSaved) * 2; // +2 pts / sec remaining in Room B
      const streakBonus = this.streak >= 2 ? 25 * (this.streak - 1) : 0;
      const totalDelta = basePoints + roomASpeedBonus + roomBSpeedBonus + streakBonus;
      breakdown = {
        basePoints,
        roomASpeedBonus,
        roomBSpeedBonus,
        streakBonus,
        totalDelta,
      };
      this.sound.playCorrect();
    } else {
      this.streak = 0;
      if (this.gameMode === 'endless') {
        this.livesRemaining = Math.max(0, this.livesRemaining - 1);
      }
      breakdown = {
        basePoints: -100,
        roomASpeedBonus: 0,
        roomBSpeedBonus: 0,
        streakBonus: 0,
        totalDelta: -100,
      };
      this.sound.playWrong();
    }

    this.score += breakdown.totalDelta;

    const differenceDescription =
      actuallyDifferent && plan.mutation
        ? plan.mutation.description
        : 'Both rooms were 100% identical — nothing changed.';

    const outcome: LevelOutcome = {
      levelNumber: level.levelNumber,
      levelTitle: level.title,
      difficultyLabel: level.difficultyLabel,
      actuallyDifferent,
      answer,
      correct,
      scoreDelta: breakdown.totalDelta,
      breakdown,
      streakAfter: this.streak,
      totalScoreAfter: this.score,
      differenceDescription,
      roomATimeSaved: this.roomATimeSaved,
      timeRemaining: roomBSaved,
    };
    this.outcomes.push(outcome);

    this.phase = 'reveal';
    this.controller.setEnabled(false);

    if (actuallyDifferent && plan.mutation && this.revealFocusPoint) {
      this.spawnRevealBeacon(this.revealFocusPoint);
      this.revealOrbitAngle = Math.atan2(
        this.camera.position.x - this.revealFocusPoint.x,
        this.camera.position.z - this.revealFocusPoint.z,
      );
    }

    const isRunOver =
      this.gameMode === 'classic'
        ? this.currentLevelNumber >= LEVELS.length
        : this.livesRemaining <= 0;

    this.pushHud(true);
    this.callbacks.onLevelComplete(outcome, isRunOver);
  }

  private buildRoomForLevel(level: LevelSpec, mutation: MutationSpec | null): void {
    if (this.roomGroup) {
      this.disposeObject(this.roomGroup);
      this.scene.remove(this.roomGroup);
    }
    if (this.lightGroup) {
      this.scene.remove(this.lightGroup);
    }

    const roomGroup = new THREE.Group();
    roomGroup.name = `room-L${level.levelNumber}`;
    this.roomGroup = roomGroup;

    const { width, depth, height, wallColor, ceilingColor, floorStyle, trimColor } = level.room;

    const floorTex = getFloorTexture(floorStyle);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    const ceilMat = new THREE.MeshStandardMaterial({
      color: ceilingColor ?? '#f8f7f4',
      roughness: 0.92,
      metalness: 0.02,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = height;
    roomGroup.add(ceiling);

    const wallMat = new THREE.MeshStandardMaterial({
      color: wallColor,
      roughness: 0.88,
      metalness: 0.02,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.55,
      metalness: 0.08,
    });

    const wallThickness = 0.2;
    const addWall = (w: number, x: number, z: number, rotY: number) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, height, wallThickness), wallMat);
      wall.position.set(x, height / 2, z);
      wall.rotation.y = rotY;
      wall.receiveShadow = true;
      roomGroup.add(wall);

      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.04), trimMat);
      base.position.set(
        x + Math.sin(rotY) * (wallThickness / 2 + 0.015),
        0.07,
        z + Math.cos(rotY) * (wallThickness / 2 + 0.015),
      );
      base.rotation.y = rotY;
      roomGroup.add(base);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.04), trimMat);
      crown.position.set(
        x + Math.sin(rotY) * (wallThickness / 2 + 0.015),
        height - 0.05,
        z + Math.cos(rotY) * (wallThickness / 2 + 0.015),
      );
      crown.rotation.y = rotY;
      roomGroup.add(crown);
    };

    addWall(width + wallThickness, 0, -depth / 2 - wallThickness / 2, 0);
    addWall(width + wallThickness, 0, depth / 2 + wallThickness / 2, Math.PI);
    addWall(depth + wallThickness, -width / 2 - wallThickness / 2, 0, Math.PI / 2);
    addWall(depth + wallThickness, width / 2 + wallThickness / 2, 0, -Math.PI / 2);

    this.buildLights(level.room);

    const colliders: THREE.Box2[] = [];
    this.revealFocusPoint = null;

    for (const rawSpec of level.props) {
      let spec: PropSpec = rawSpec;
      const isTarget = mutation !== null && mutation.targetPropId === rawSpec.id;

      if (isTarget && mutation) {
        if (mutation.remove) {
          this.revealFocusPoint = mutation.focusPosition
            ? new THREE.Vector3(...mutation.focusPosition)
            : new THREE.Vector3(rawSpec.position[0], Math.max(0.7, rawSpec.position[1] + 0.4), rawSpec.position[2]);
          continue;
        }
        if (mutation.patch) {
          spec = {
            ...rawSpec,
            ...mutation.patch,
          };
        }
      }

      if (spec.hidden) continue;

      const built = buildProp(spec);
      roomGroup.add(built.group);
      if (built.collider) {
        colliders.push(built.collider);
      }

      if (isTarget) {
        this.revealFocusPoint = mutation?.focusPosition
          ? new THREE.Vector3(...mutation.focusPosition)
          : built.focusPoint.clone();
      }
    }

    this.scene.add(roomGroup);
    this.controller.configureRoom(level.room, colliders, level.spawn);
  }

  private buildLights(room: RoomTheme): void {
    const group = new THREE.Group();
    this.lightGroup = group;

    const hemi = new THREE.HemisphereLight(room.ambientTint, '#4a433d', 0.85 * room.lightIntensity);
    group.add(hemi);

    const key = new THREE.DirectionalLight(room.keyLightColor ?? '#fff8ec', 1.35 * room.lightIntensity);
    key.position.set(room.width * 0.32, room.height + 2.8, room.depth * 0.25);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 24;
    const extent = Math.max(room.width, room.depth) * 0.72;
    key.shadow.camera.left = -extent;
    key.shadow.camera.right = extent;
    key.shadow.camera.top = extent;
    key.shadow.camera.bottom = -extent;
    key.shadow.bias = -0.0005;
    group.add(key);

    const fill = new THREE.DirectionalLight('#c4d9ff', 0.42 * room.lightIntensity);
    fill.position.set(-room.width * 0.4, room.height * 0.8, -room.depth * 0.35);
    group.add(fill);

    this.scene.add(group);
  }

  private spawnTeleportVfx(): void {
    this.clearTeleportVfx();
    const g = new THREE.Group();
    const pos = this.controller.group.position;
    g.position.set(pos.x, 0, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 12, 36), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    ring.name = 'sweepRing';
    g.add(ring);

    const beamMat = new THREE.MeshBasicMaterial({
      color: '#818cf8',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 2.6, 28, 1, true), beamMat);
    beam.position.y = 1.3;
    beam.name = 'beam';
    g.add(beam);

    this.teleportGroup = g;
    this.scene.add(g);
  }

  private clearTeleportVfx(): void {
    if (this.teleportGroup) {
      this.disposeObject(this.teleportGroup);
      this.scene.remove(this.teleportGroup);
      this.teleportGroup = null;
    }
  }

  private spawnRevealBeacon(point: THREE.Vector3): void {
    this.clearBeacon();
    const g = new THREE.Group();
    g.position.copy(point);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.035, 12, 32),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.92 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.name = 'beaconRing';
    g.add(ring);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 16),
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      }),
    );
    halo.name = 'beaconHalo';
    g.add(halo);

    this.beaconGroup = g;
    this.scene.add(g);
  }

  private clearBeacon(): void {
    if (this.beaconGroup) {
      this.disposeObject(this.beaconGroup);
      this.scene.remove(this.beaconGroup);
      this.beaconGroup = null;
    }
  }

  private loop(): void {
    this.rafId = requestAnimationFrame(() => this.loop());
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    if (this.phase === 'title' || this.phase === 'summary') {
      this.titleOrbitAngle += dt * 0.22;
      this.camera.position.set(
        Math.sin(this.titleOrbitAngle) * 3.8,
        2.35,
        Math.cos(this.titleOrbitAngle) * 3.8,
      );
      this.camera.lookAt(0, 1.0, -0.8);
    } else if (this.phase === 'study' || this.phase === 'inspect') {
      if (!this.paused) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        this.totalElapsedSeconds += dt;
        this.controller.update(dt, this.camera);

        const wholeSec = Math.ceil(this.timeRemaining);
        if (wholeSec < this.lastTickWholeSecond && wholeSec > 0 && wholeSec <= 10) {
          this.sound.playTick(wholeSec <= 5);
        }
        this.lastTickWholeSecond = wholeSec;

        if (this.timeRemaining <= 0) {
          if (this.phase === 'study') {
            this.beginTeleport();
          } else {
            this.resolveLevel('timeout');
          }
        }
      }
    } else if (this.phase === 'teleporting') {
      if (!this.paused) {
        this.teleportElapsed += dt;
        const progress = Math.min(1, this.teleportElapsed / TELEPORT_DURATION_SECONDS);

        if (this.teleportGroup) {
          const ring = this.teleportGroup.getObjectByName('sweepRing');
          if (ring) {
            ring.position.y = 0.1 + Math.sin(progress * Math.PI) * 2.1;
            ring.scale.setScalar(1 + Math.sin(progress * Math.PI) * 0.25);
          }
        }

        if (!this.teleportSwapped && progress >= 0.5) {
          this.teleportSwapped = true;
          const level = this.activeLevel;
          const plan = this.activePlan;
          this.buildRoomForLevel(level, plan.isDifferent ? plan.mutation : null);
          this.controller.snapCamera(this.camera);
          if (this.teleportGroup) {
            this.teleportGroup.position.set(level.spawn[0], 0, level.spawn[1]);
          }
        }

        if (progress >= 1) {
          this.finishTeleportIntoRoomB();
        }
      }
    } else if (this.phase === 'reveal') {
      if (this.beaconGroup && this.revealFocusPoint) {
        const pulse = 1 + Math.sin(now * 0.006) * 0.16;
        this.beaconGroup.scale.setScalar(pulse);
        this.revealOrbitAngle += dt * 0.35;
        const level = this.activeLevel;
        const maxW = level.room.width / 2 - 0.55;
        const maxD = level.room.depth / 2 - 0.55;
        const targetPos = new THREE.Vector3(
          THREE.MathUtils.clamp(this.revealFocusPoint.x + Math.sin(this.revealOrbitAngle) * 2.6, -maxW, maxW),
          THREE.MathUtils.clamp(this.revealFocusPoint.y + 1.1, 1.1, level.room.height - 0.5),
          THREE.MathUtils.clamp(this.revealFocusPoint.z + Math.cos(this.revealOrbitAngle) * 2.6, -maxD, maxD),
        );
        this.camera.position.lerp(targetPos, Math.min(1, dt * 3.2));
        this.camera.lookAt(this.revealFocusPoint);
      }
    }

    if (now - this.lastHudPush > 80) {
      this.pushHud(false);
      this.lastHudPush = now;
    }

    this.renderer.render(this.scene, this.camera);
  }

  private pushHud(force: boolean): void {
    if (!force && (this.phase === 'title' || this.phase === 'summary')) return;
    const level = this.activeLevel;
    const roomLabel =
      this.phase === 'teleporting'
        ? 'TELEPORTING'
        : this.phase === 'inspect' || this.phase === 'reveal'
          ? 'ROOM B · INSPECT'
          : 'ROOM A · MEMORIZE';

    this.callbacks.onHudUpdate({
      phase: this.phase,
      gameMode: this.gameMode,
      levelNumber: level.levelNumber,
      totalLevels: this.gameMode === 'classic' ? LEVELS.length : null,
      levelTitle: level.title,
      difficultyLabel: level.difficultyLabel,
      roomLabel,
      timeRemaining: this.timeRemaining,
      maxTime: PHASE_DURATION_SECONDS,
      score: this.score,
      streak: this.streak,
      livesRemaining: this.gameMode === 'endless' ? this.livesRemaining : null,
      maxLives: this.gameMode === 'endless' ? ENDLESS_MAX_LIVES : null,
      muted: this.sound.isMuted(),
      cameraMode: this.controller.getCameraMode(),
    });
  }

  private onResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private disposeObject(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    this.controller.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
