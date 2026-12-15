import * as THREE from 'three';
import type { CameraMode, RoomTheme } from './types';

export class ThirdPersonController {
  public readonly group: THREE.Group;
  private readonly leftLegPivot: THREE.Group;
  private readonly rightLegPivot: THREE.Group;
  private readonly leftArmPivot: THREE.Group;
  private readonly rightArmPivot: THREE.Group;
  private readonly torsoGroup: THREE.Group;

  private readonly keys = new Set<string>();
  private virtualForward = 0;
  private virtualRight = 0;
  private cameraMode: CameraMode = 'third-person';
  private yaw = 0; // camera orbit/look azimuth
  private pitch = 0.3; // camera elevation/tilt angle
  private distance = 3.0;
  private headBobOffset = 0;
  private readonly activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;

  private walkCycle = 0;
  private enabled = false;
  private readonly playerRadius = 0.34;
  private readonly moveSpeed = 3.55;

  private roomHalfW = 4.5;
  private roomHalfD = 4.5;
  private roomHeight = 4.2;
  private colliders: THREE.Box2[] = [];

  private readonly cameraLookTarget = new THREE.Vector3();
  private readonly desiredCameraPos = new THREE.Vector3();
  private readonly moveVec = new THREE.Vector3();

  private readonly domElement: HTMLElement;
  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onPointerDownBound: (e: PointerEvent) => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onPointerUpBound: (e: PointerEvent) => void;
  private readonly onWheelBound: (e: WheelEvent) => void;

  constructor(domElement: HTMLElement) {
    this.domElement = domElement;
    this.group = new THREE.Group();
    this.group.name = 'player';

    // Stylized modern third-person avatar
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#2b59c3', roughness: 0.65, metalness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5, metalness: 0.1 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8, metalness: 0.05 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5, metalness: 0.08 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#f0c29e', roughness: 0.65, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#261c18', roughness: 0.8, metalness: 0.05 });
    const packMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.5, metalness: 0.25 });

    // Ground indicator ring under feet (subtle, helps spatial awareness)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.34, 28),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    this.group.add(ring);

    this.torsoGroup = new THREE.Group();
    this.group.add(this.torsoGroup);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.24), jacketMat);
    torso.position.y = 1.02;
    torso.castShadow = true;
    this.torsoGroup.add(torso);

    // Collar / stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.25), trimMat);
    stripe.position.y = 1.15;
    this.torsoGroup.add(stripe);

    // Compact memory-scanner backpack on back (gives clear forward/back reading in 3rd person!)
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.14), packMat);
    backpack.position.set(0, 1.04, -0.17);
    backpack.castShadow = true;
    this.torsoGroup.add(backpack);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
    head.position.y = 1.49;
    head.castShadow = true;
    this.torsoGroup.add(head);

    // Hair cap
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), hairMat);
    hair.position.set(0, 1.62, -0.01);
    hair.castShadow = true;
    this.torsoGroup.add(hair);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.08), hairMat);
    hairBack.position.set(0, 1.5, -0.14);
    this.torsoGroup.add(hairBack);

    // Eyes on front (+Z is forward)
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), eyeMat);
    eyeL.position.set(-0.07, 1.5, 0.16);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), eyeMat);
    eyeR.position.set(0.07, 1.5, 0.16);
    this.torsoGroup.add(eyeL, eyeR);

    // Arms
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.29, 1.24, 0);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.14), jacketMat);
    leftArm.position.y = -0.22;
    leftArm.castShadow = true;
    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), skinMat);
    leftHand.position.y = -0.49;
    this.leftArmPivot.add(leftArm, leftHand);
    this.torsoGroup.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.29, 1.24, 0);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.14), jacketMat);
    rightArm.position.y = -0.22;
    rightArm.castShadow = true;
    const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), skinMat);
    rightHand.position.y = -0.49;
    this.rightArmPivot.add(rightArm, rightHand);
    this.torsoGroup.add(this.rightArmPivot);

    // Legs
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.12, 0.74, 0);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.18), pantsMat);
    leftLeg.position.y = -0.31;
    leftLeg.castShadow = true;
    const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.24), shoeMat);
    leftShoe.position.set(0, -0.68, 0.03);
    leftShoe.castShadow = true;
    this.leftLegPivot.add(leftLeg, leftShoe);
    this.group.add(this.leftLegPivot);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.12, 0.74, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.18), pantsMat);
    rightLeg.position.y = -0.31;
    rightLeg.castShadow = true;
    const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.24), shoeMat);
    rightShoe.position.set(0, -0.68, 0.03);
    rightShoe.castShadow = true;
    this.rightLegPivot.add(rightLeg, rightShoe);
    this.group.add(this.rightLegPivot);

    this.onKeyDownBound = this.onKeyDown.bind(this);
    this.onKeyUpBound = this.onKeyUp.bind(this);
    this.onPointerDownBound = this.onPointerDown.bind(this);
    this.onPointerMoveBound = this.onPointerMove.bind(this);
    this.onPointerUpBound = this.onPointerUp.bind(this);
    this.onWheelBound = this.onWheel.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    this.domElement.addEventListener('wheel', this.onWheelBound, { passive: true });
  }

  public setCameraMode(mode: CameraMode, camera?: THREE.PerspectiveCamera): void {
    this.cameraMode = mode;
    this.group.visible = mode === 'third-person';
    if (mode === 'third-person') {
      this.pitch = Math.max(0.08, Math.min(0.95, Math.max(this.pitch, 0.25)));
    } else {
      this.pitch = Math.max(-0.85, Math.min(0.95, Math.min(this.pitch, 0.12)));
    }
    if (camera) {
      this.snapCamera(camera);
    }
  }

  public getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  public setAvatarVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  public setVirtualMove(forward: number, right: number): void {
    this.virtualForward = Math.max(-1, Math.min(1, forward));
    this.virtualRight = Math.max(-1, Math.min(1, right));
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.virtualForward = 0;
      this.virtualRight = 0;
      this.activePointers.clear();
      this.lastPinchDist = null;
    }
  }

  public configureRoom(room: RoomTheme, colliders: THREE.Box2[], spawn: [number, number]): void {
    this.roomHalfW = room.width / 2 - 0.12;
    this.roomHalfD = room.depth / 2 - 0.12;
    this.roomHeight = room.height;
    this.colliders = colliders;
    this.resetSpawn(spawn);
  }

  public resetSpawn(spawn: [number, number]): void {
    this.group.position.set(spawn[0], 0, spawn[1]);
    // Face toward center of the room (0, 0)
    const angleToCenter = Math.atan2(-spawn[0], -spawn[1]);
    this.group.rotation.y = angleToCenter;
    // Place camera behind the character facing into the room with clean framing
    this.yaw = angleToCenter + Math.PI;
    this.pitch = this.cameraMode === 'first-person' ? 0.08 : 0.3;
    this.distance = 3.0;
    this.headBobOffset = 0;
    this.group.visible = this.cameraMode === 'third-person';
  }

  public snapCamera(camera: THREE.PerspectiveCamera): void {
    this.computeCameraTransform(camera, 1);
  }

  public update(dt: number, camera: THREE.PerspectiveCamera): void {
    let moving = false;

    if (this.enabled) {
      // Q / E keyboard camera orbit
      const orbitSpeed = 2.0;
      if (this.keys.has('KeyQ')) this.yaw += orbitSpeed * dt;
      if (this.keys.has('KeyE')) this.yaw -= orbitSpeed * dt;

      let forwardInput = this.virtualForward;
      let rightInput = this.virtualRight;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rightInput += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rightInput -= 1;

      const inputMag = Math.hypot(forwardInput, rightInput);
      if (inputMag > 0.04) {
        moving = true;
        const speedScale = Math.min(1, inputMag);
        // Camera looks from (+sin(yaw), +cos(yaw)) toward player, so forward is (-sin(yaw), -cos(yaw))
        const fwdX = -Math.sin(this.yaw);
        const fwdZ = -Math.cos(this.yaw);
        const rightX = Math.cos(this.yaw);
        const rightZ = -Math.sin(this.yaw);

        this.moveVec.set(
          fwdX * forwardInput + rightX * rightInput,
          0,
          fwdZ * forwardInput + rightZ * rightInput,
        );
        if (this.moveVec.lengthSq() > 0.0001) {
          this.moveVec.normalize();
          const step = this.moveSpeed * speedScale * dt;

          // Axis-separated sliding collision
          const nextX = this.group.position.x + this.moveVec.x * step;
          if (!this.collidesAt(nextX, this.group.position.z)) {
            this.group.position.x = nextX;
          }
          const nextZ = this.group.position.z + this.moveVec.z * step;
          if (!this.collidesAt(this.group.position.x, nextZ)) {
            this.group.position.z = nextZ;
          }

          // Smoothly rotate character toward walking direction
          const targetRot = Math.atan2(this.moveVec.x, this.moveVec.z);
          let delta = targetRot - this.group.rotation.y;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          this.group.rotation.y += delta * Math.min(1, dt * 12);
        }
      }
    }

    // Animate limbs (and subtle first-person stride bob)
    if (moving) {
      this.walkCycle += dt * 9.5;
      const swing = Math.sin(this.walkCycle) * 0.62;
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.72;
      this.rightArmPivot.rotation.x = swing * 0.72;
      this.torsoGroup.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.045;
      this.headBobOffset = Math.sin(this.walkCycle * 2) * 0.022;
    } else {
      const relax = Math.min(1, dt * 10);
      this.leftLegPivot.rotation.x *= 1 - relax;
      this.rightLegPivot.rotation.x *= 1 - relax;
      this.leftArmPivot.rotation.x *= 1 - relax;
      this.rightArmPivot.rotation.x *= 1 - relax;
      // Gentle idle breathing
      this.torsoGroup.position.y = Math.sin(performance.now() * 0.0025) * 0.014;
      this.headBobOffset *= 1 - relax;
    }

    if (this.cameraMode === 'first-person') {
      // Keep body aligned with gaze direction so switching back to 3rd-person feels seamless
      this.group.rotation.y = this.yaw + Math.PI;
    }

    this.computeCameraTransform(camera, Math.min(1, dt * 10));
  }

  private computeCameraTransform(camera: THREE.PerspectiveCamera, alpha: number): void {
    const px = this.group.position.x;
    const pz = this.group.position.z;

    if (this.cameraMode === 'first-person') {
      const eyeY = 1.56 + this.headBobOffset;
      this.desiredCameraPos.set(px, eyeY, pz);
      camera.position.lerp(this.desiredCameraPos, Math.min(1, alpha * 1.8));

      const lookDist = 3.0;
      const horiz = Math.cos(this.pitch) * lookDist;
      const vert = -Math.sin(this.pitch) * lookDist;
      this.cameraLookTarget.set(
        px - Math.sin(this.yaw) * horiz,
        eyeY + vert,
        pz - Math.cos(this.yaw) * horiz,
      );
      camera.lookAt(this.cameraLookTarget);
      return;
    }

    const pivotY = 1.32;

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertOffset = Math.sin(this.pitch) * this.distance;

    // Slight right-shoulder offset so the character stays neatly framed without blocking center view
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    const shoulderOffset = 0.28;

    let cx = px + Math.sin(this.yaw) * horizDist + rightX * shoulderOffset;
    let cy = pivotY + vertOffset;
    let cz = pz + Math.cos(this.yaw) * horizDist + rightZ * shoulderOffset;

    // Keep camera safely inside room walls & ceiling so walls never occlude the player
    const pad = 0.38;
    const maxW = this.roomHalfW - pad;
    const maxD = this.roomHalfD - pad;

    // Ray-clamp from player pivot to desired camera so angle stays clean when near walls
    let t = 1;
    const dx = cx - px;
    const dz = cz - pz;
    if (cx > maxW && dx > 0.001) t = Math.min(t, (maxW - px) / dx);
    if (cx < -maxW && dx < -0.001) t = Math.min(t, (-maxW - px) / dx);
    if (cz > maxD && dz > 0.001) t = Math.min(t, (maxD - pz) / dz);
    if (cz < -maxD && dz < -0.001) t = Math.min(t, (-maxD - pz) / dz);
    t = Math.max(0.32, t);

    // When squeezed close to a wall, lift camera slightly over the character's head
    const squeezeLift = (1 - t) * 0.55;
    cx = px + dx * t;
    cz = pz + dz * t;
    cy = Math.min(this.roomHeight - 0.35, Math.max(0.85, pivotY + vertOffset * Math.max(0.65, t) + squeezeLift));

    this.desiredCameraPos.set(cx, cy, cz);
    camera.position.lerp(this.desiredCameraPos, alpha);

    // Look ahead of the character into the room
    this.cameraLookTarget.set(
      px - Math.sin(this.yaw) * 0.85 + rightX * (shoulderOffset * 0.45),
      1.28,
      pz - Math.cos(this.yaw) * 0.85 + rightZ * (shoulderOffset * 0.45),
    );
    camera.lookAt(this.cameraLookTarget);
  }

  private collidesAt(x: number, z: number): boolean {
    const r = this.playerRadius;
    if (x < -this.roomHalfW + r || x > this.roomHalfW - r) return true;
    if (z < -this.roomHalfD + r || z > this.roomHalfD - r) return true;

    for (const box of this.colliders) {
      const closestX = Math.max(box.min.x, Math.min(x, box.max.x));
      const closestZ = Math.max(box.min.y, Math.min(z, box.max.y));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < r * r) {
        return true;
      }
    }
    return false;
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (!this.enabled) return;
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      // Avoid scrolling or clicking focused buttons with arrows while walking
      if (document.activeElement === document.body || document.activeElement === this.domElement) {
        e.preventDefault();
      }
    }
    this.keys.add(e.code);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onPointerDown(e: PointerEvent): void {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      this.lastPinchDist = this.computePinchDistance();
    } else {
      this.lastPinchDist = null;
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.enabled) return;
    const prev = this.activePointers.get(e.pointerId);
    if (!prev) return;

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (this.activePointers.size === 2) {
      if (this.cameraMode === 'third-person') {
        const dist = this.computePinchDistance();
        if (this.lastPinchDist !== null && dist !== null) {
          const delta = this.lastPinchDist - dist;
          this.distance = Math.max(2.1, Math.min(5.8, this.distance + delta * 0.012));
        }
        this.lastPinchDist = dist;
      }
      return;
    }

    const sensitivity = e.pointerType === 'touch' ? 0.0075 : 0.0065;
    this.yaw -= dx * sensitivity;
    const minPitch = this.cameraMode === 'first-person' ? -0.85 : 0.08;
    const maxPitch = 0.95;
    this.pitch = Math.max(minPitch, Math.min(maxPitch, this.pitch + dy * 0.0055));
  }

  private onPointerUp(e: PointerEvent): void {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = null;
    }
  }

  private computePinchDistance(): number | null {
    if (this.activePointers.size !== 2) return null;
    const pts = Array.from(this.activePointers.values());
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  private onWheel(e: WheelEvent): void {
    if (!this.enabled || this.cameraMode === 'first-person') return;
    this.distance = Math.max(2.1, Math.min(5.8, this.distance + e.deltaY * 0.0025));
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.domElement.removeEventListener('wheel', this.onWheelBound);
  }
}
