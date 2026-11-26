import * as THREE from 'three';
import { SPORT_CONFIGS, type MatchMode, type SportType } from '../core/GameConfig';
import { getBallSkinById, getTrailById, type BallSkinId, type TrailId } from '../data/gear';
import type { CourtSide, ShotType } from './types';

export interface LaunchOptions {
  targetX: number;
  targetZ: number;
  flightTime: number;
  spinAccel: number;
  windAccel: number;
  hitBy: CourtSide;
  shotType: ShotType;
  isSuperRally?: boolean;
  isMeteor?: boolean;
  isGlitch?: boolean;
  isTeaTime?: boolean;
  showTrajectoryLine?: boolean;
}

export interface ProjectileEvent {
  type: 'bounce' | 'net_hit' | 'out' | 'double_bounce';
  side: CourtSide;
  x: number;
  z: number;
}

interface Ripple {
  mesh: THREE.Mesh;
  life: number;
}

function createBallTexture(skinId: BallSkinId): THREE.CanvasTexture {
  const def = getBallSkinById(skinId);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const hex1 = '#' + def.primaryColor.toString(16).padStart(6, '0');
  const hex2 = '#' + def.secondaryColor.toString(16).padStart(6, '0');
  ctx.fillStyle = hex1;
  ctx.fillRect(0, 0, 256, 128);

  if (skinId === 'classic') {
    ctx.fillStyle = hex2;
    for (let y = 16; y < 128; y += 28) {
      for (let x = 16; x < 256; x += 28) {
        ctx.beginPath();
        ctx.arc(x + ((y / 28) % 2) * 14, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (skinId === 'watermelon') {
    ctx.fillStyle = hex2;
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 12, 128);
  } else if (skinId === 'donut') {
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, 74, 256, 54);
    const sp = ['#ffffff', '#38bdf8', '#facc15', '#4ade80'];
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = sp[i % sp.length];
      ctx.fillRect((i * 37) % 248, (i * 19) % 66, 8, 4);
    }
  } else if (skinId === 'disco') {
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = (x / 16 + y / 16) % 2 === 0 ? '#f8fafc' : '#94a3b8';
        ctx.fillRect(x + 1, y + 1, 14, 14);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildShuttlecockMesh(): THREE.Group {
  const g = new THREE.Group();
  const cork = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 10, 10),
    new THREE.MeshToonMaterial({ color: 0xf8fafc })
  );
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.055, 0.2, 12, 1, true),
    new THREE.MeshToonMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  skirt.position.y = 0.11;
  g.add(cork, skirt);
  return g;
}

const RIBBON_POINTS = 22;

export class ProjectilePhysics {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Object3D;
  readonly shadowMesh: THREE.Mesh;
  readonly targetRing: THREE.Group;

  private sport: SportType;
  private mode: MatchMode;
  private radius: number;

  pos = new THREE.Vector3(0, 1, 5);
  vel = new THREE.Vector3(0, 0, 0);
  spinAccel = 0;
  windAccel = 0;
  predictedLanding = new THREE.Vector3(0, 0, 0);

  active = false;
  lastHitBy: CourtSide = 'player';
  currentSide: CourtSide = 'player';
  bouncesOnCurrentSide = 0;
  currentShotType: ShotType = 'serve';
  isMeteor = false;
  isTeaTime = false;
  isSuperRally = false;

  // Smooth Birdie-Bash 3D ribbon trail!
  private trailHistory: THREE.Vector3[] = [];
  private ribbonGeo: THREE.BufferGeometry;
  private ribbonMat: THREE.MeshBasicMaterial;
  private ribbonMesh: THREE.Mesh;
  private baseTrailHex: number;

  // Decoy & Tea Time & Pip prediction
  private decoyMesh: THREE.Mesh;
  private decoyPos = new THREE.Vector3();
  private decoyVel = new THREE.Vector3();
  private decoyActive = false;

  private teaCloud: THREE.Group;
  teaZonePos = new THREE.Vector3();
  teaZoneTimer = 0;

  private trajectoryLine: THREE.Line;
  private ripples: Ripple[] = [];

  constructor(sport: SportType, mode: MatchMode, skinId: BallSkinId, trailId: TrailId) {
    this.sport = sport;
    this.mode = mode;
    const rules = SPORT_CONFIGS[sport];
    this.radius = rules.projectileRadius;

    if (sport === 'badminton') {
      this.mesh = buildShuttlecockMesh();
    } else {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(this.radius, 18, 14),
        new THREE.MeshToonMaterial({ map: createBallTexture(skinId) })
      );
      m.castShadow = true;
      this.mesh = m;
    }
    this.group.add(this.mesh);

    this.shadowMesh = new THREE.Mesh(
      new THREE.CircleGeometry(this.radius * 1.25, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })
    );
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.02;
    this.group.add(this.shadowMesh);

    this.targetRing = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.26, 0.36, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = -Math.PI / 2;
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    dot.rotation.x = -Math.PI / 2;
    this.targetRing.add(ring, dot);
    this.targetRing.position.y = 0.026;
    this.targetRing.visible = false;
    this.group.add(this.targetRing);

    // Dynamic Ribbon Mesh
    this.baseTrailHex = getTrailById(trailId).hexColor;
    this.ribbonGeo = new THREE.BufferGeometry();
    const posArr = new Float32Array(RIBBON_POINTS * 2 * 3);
    this.ribbonGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const idxArr: number[] = [];
    for (let i = 0; i < RIBBON_POINTS - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      idxArr.push(a, b, c, b, d, c);
    }
    this.ribbonGeo.setIndex(idxArr);
    this.ribbonMat = new THREE.MeshBasicMaterial({
      color: this.baseTrailHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65
    });
    this.ribbonMesh = new THREE.Mesh(this.ribbonGeo, this.ribbonMat);
    this.ribbonMesh.frustumCulled = false;
    this.ribbonMesh.visible = false;
    this.group.add(this.ribbonMesh);

    this.decoyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.radius, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, wireframe: true, transparent: true, opacity: 0.8 })
    );
    this.decoyMesh.visible = false;
    this.group.add(this.decoyMesh);

    this.teaCloud = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 8, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf5d0fe : 0xd8b4fe, transparent: true, opacity: 0.42 })
      );
      puff.position.set(Math.cos(i * 1.5) * 0.45, 0.35 + i * 0.08, Math.sin(i * 1.5) * 0.45);
      this.teaCloud.add(puff);
    }
    this.teaCloud.visible = false;
    this.group.add(this.teaCloud);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.trajectoryLine = new THREE.Line(
      lineGeo,
      new THREE.LineDashedMaterial({ color: 0x00f5d4, dashSize: 0.25, gapSize: 0.16, transparent: true, opacity: 0.78 })
    );
    this.trajectoryLine.visible = false;
    this.group.add(this.trajectoryLine);
  }

  placeForServe(x: number, y: number, z: number): void {
    this.active = false;
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.spinAccel = 0;
    this.windAccel = 0;
    this.bouncesOnCurrentSide = 0;
    this.trailHistory = [];
    this.ribbonMesh.visible = false;
    this.decoyActive = false;
    this.decoyMesh.visible = false;
    this.targetRing.visible = false;
    this.trajectoryLine.visible = false;
    this.syncMeshes();
  }

  launchToTarget(from: THREE.Vector3, opts: LaunchOptions): void {
    const rules = SPORT_CONFIGS[this.sport];
    this.pos.copy(from);
    this.lastHitBy = opts.hitBy;
    this.currentSide = opts.hitBy;
    this.bouncesOnCurrentSide = 0;
    this.currentShotType = opts.shotType;
    this.isMeteor = Boolean(opts.isMeteor);
    this.isTeaTime = Boolean(opts.isTeaTime);
    this.isSuperRally = Boolean(opts.isSuperRally);
    this.active = true;

    let T = Math.max(0.28, opts.flightTime);
    const vzTest = (opts.targetZ - from.z) / T;
    if (Math.sign(from.z) !== Math.sign(opts.targetZ) && Math.abs(vzTest) > 0.01) {
      const tNet = -from.z / vzTest;
      if (tNet > 0 && tNet < T) {
        const baseVy = (this.radius - from.y - 0.5 * rules.gravity * T * T) / T;
        const yAtNet = from.y + baseVy * tNet + 0.5 * rules.gravity * tNet * tNet;
        const minClear = rules.netHeight + this.radius + (opts.shotType === 'hard' ? 0.12 : 0.24);
        if (yAtNet < minClear) {
          T *= opts.shotType === 'lob' ? 1.28 : 1.2;
        }
      }
    }

    const totalLatAccel = opts.spinAccel + opts.windAccel;
    const vz = (opts.targetZ - from.z) / T;
    const vy = (this.radius - from.y - 0.5 * rules.gravity * T * T) / T;
    const vx = (opts.targetX - from.x - 0.5 * totalLatAccel * T * T) / T;

    this.spinAccel = opts.spinAccel;
    this.windAccel = opts.windAccel;
    this.vel.set(vx, vy, vz);
    this.predictedLanding.set(opts.targetX, 0.025, opts.targetZ);

    this.targetRing.position.set(opts.targetX, 0.026, opts.targetZ);
    this.targetRing.visible = true;

    // Color ribbon based on shot power/special
    this.ribbonMat.color.setHex(
      this.isMeteor
        ? 0xff5400
        : this.isSuperRally
          ? 0xfde047
          : opts.shotType === 'smash'
            ? 0xf43f5e
            : this.baseTrailHex
    );
    this.trailHistory = [from.clone()];
    this.ribbonMesh.visible = true;

    if (opts.isGlitch) {
      this.decoyActive = true;
      this.decoyMesh.visible = true;
      this.decoyPos.copy(from);
      const halfW = rules.halfW + (this.mode === '2v2' ? rules.doublesExtraW : 0);
      const decX = -Math.sign(opts.targetX || 1) * Math.min(halfW - 0.35, Math.abs(opts.targetX) + 0.7);
      this.decoyVel.set((decX - from.x) / T, vy, vz);
    } else {
      this.decoyActive = false;
      this.decoyMesh.visible = false;
    }

    if (opts.showTrajectoryLine) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const ti = (i / 16) * T;
        pts.push(
          new THREE.Vector3(
            from.x + vx * ti + 0.5 * totalLatAccel * ti * ti,
            Math.max(this.radius, from.y + vy * ti + 0.5 * rules.gravity * ti * ti),
            from.z + vz * ti
          )
        );
      }
      this.trajectoryLine.geometry.setFromPoints(pts);
      this.trajectoryLine.computeLineDistances();
      this.trajectoryLine.visible = true;
    } else {
      this.trajectoryLine.visible = false;
    }

    this.syncMeshes();
  }

  private updateRibbon(): void {
    if (!this.active || this.trailHistory.length < 2) {
      this.ribbonMesh.visible = false;
      return;
    }
    this.ribbonMesh.visible = true;
    const attr = this.ribbonGeo.getAttribute('position') as THREE.BufferAttribute;
    const count = this.trailHistory.length;

    for (let i = 0; i < RIBBON_POINTS; i++) {
      const idx = Math.min(count - 1, Math.floor((i / (RIBBON_POINTS - 1)) * (count - 1)));
      const p = this.trailHistory[idx];
      const frac = 1 - i / (RIBBON_POINTS - 1);
      const halfWidth = 0.08 * frac;
      attr.setXYZ(i * 2, p.x - halfWidth, p.y, p.z);
      attr.setXYZ(i * 2 + 1, p.x + halfWidth, p.y + halfWidth * 0.4, p.z);
    }
    attr.needsUpdate = true;
  }

  private spawnBounceRipple(x: number, z: number): void {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.22, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.03, z);
    this.group.add(m);
    this.ripples.push({ mesh: m, life: 0.35 });
  }

  update(dt: number, elapsed: number): ProjectileEvent[] {
    const events: ProjectileEvent[] = [];
    const rules = SPORT_CONFIGS[this.sport];
    const activeHalfW = rules.halfW + (this.mode === '2v2' ? rules.doublesExtraW : 0);

    if (this.targetRing.visible) {
      const s = 0.88 + Math.sin(elapsed * 11) * 0.14;
      this.targetRing.scale.set(s, 1, s);
    }

    if (this.teaZoneTimer > 0) {
      this.teaZoneTimer = Math.max(0, this.teaZoneTimer - dt);
      this.teaCloud.visible = this.teaZoneTimer > 0;
      this.teaCloud.rotation.y += dt * 1.4;
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.group.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.ripples.splice(i, 1);
      } else {
        const k = 1 - r.life / 0.35;
        r.mesh.scale.setScalar(1 + k * 2.2);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
      }
    }

    if (!this.active) {
      this.syncMeshes();
      return events;
    }

    const prevZ = this.pos.z;
    this.vel.x += (this.spinAccel + this.windAccel) * dt;
    this.vel.y += rules.gravity * dt;
    this.pos.addScaledVector(this.vel, dt);

    if (this.sport === 'badminton') {
      // Orient shuttlecock along flight direction
      const dir = this.vel.clone().normalize();
      this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    } else {
      this.mesh.rotation.x += this.vel.z * dt * 2.1;
      this.mesh.rotation.z -= this.vel.x * dt * 2.1;
    }

    this.trailHistory.unshift(this.pos.clone());
    if (this.trailHistory.length > RIBBON_POINTS) this.trailHistory.pop();
    this.updateRibbon();

    if (this.decoyActive) {
      this.decoyVel.y += rules.gravity * dt;
      this.decoyPos.addScaledVector(this.decoyVel, dt);
      this.decoyMesh.position.copy(this.decoyPos);
      if (this.decoyPos.y <= this.radius) {
        this.decoyActive = false;
        this.decoyMesh.visible = false;
      }
    }

    // Net collision
    if (Math.sign(prevZ) !== Math.sign(this.pos.z) && prevZ !== 0) {
      if (this.pos.y < rules.netHeight + this.radius * 0.6 && Math.abs(this.pos.x) <= activeHalfW + 0.22) {
        this.vel.z *= -0.22;
        this.vel.x *= 0.3;
        this.vel.y = Math.min(this.vel.y, 1.0);
        this.pos.z = Math.sign(prevZ) * 0.14;
        events.push({ type: 'net_hit', side: this.currentSide, x: this.pos.x, z: this.pos.z });
      } else {
        this.currentSide = this.pos.z > 0 ? 'player' : 'opponent';
        this.bouncesOnCurrentSide = 0;
      }
    }

    this.currentSide = this.pos.z >= 0 ? 'player' : 'opponent';

    // Court touch / bounce
    if (this.pos.y <= this.radius) {
      this.pos.y = this.radius;
      this.bouncesOnCurrentSide += 1;
      this.trajectoryLine.visible = false;

      if (this.isTeaTime) {
        this.isTeaTime = false;
        this.teaZonePos.set(this.pos.x, 0, this.pos.z);
        this.teaCloud.position.set(this.pos.x, 0, this.pos.z);
        this.teaZoneTimer = 3.0;
        this.teaCloud.visible = true;
      }

      const outX = Math.abs(this.pos.x) > activeHalfW + 0.08;
      const outZ = Math.abs(this.pos.z) > rules.halfL + 0.08;

      if (!rules.allowsBounce) {
        // Badminton: first floor touch ends rally immediately!
        this.active = false;
        this.targetRing.visible = false;
        this.ribbonMesh.visible = false;
        this.spawnBounceRipple(this.pos.x, this.pos.z);
        events.push({
          type: outX || outZ ? 'out' : 'double_bounce',
          side: this.currentSide,
          x: this.pos.x,
          z: this.pos.z
        });
      } else {
        this.vel.y = Math.abs(this.vel.y) * rules.bounceRestitution;
        this.vel.x *= 0.9;
        this.vel.z *= 0.88;
        this.spinAccel *= 0.4;
        this.spawnBounceRipple(this.pos.x, this.pos.z);

        if (this.bouncesOnCurrentSide === 1) {
          if (outX || outZ) {
            this.active = false;
            this.targetRing.visible = false;
            this.ribbonMesh.visible = false;
            events.push({ type: 'out', side: this.currentSide, x: this.pos.x, z: this.pos.z });
          } else {
            const tNext = Math.max(0.15, (2 * this.vel.y) / -rules.gravity);
            this.predictedLanding.set(
              this.pos.x + this.vel.x * tNext,
              0.025,
              this.pos.z + this.vel.z * tNext
            );
            this.targetRing.position.set(this.predictedLanding.x, 0.026, this.predictedLanding.z);
            events.push({ type: 'bounce', side: this.currentSide, x: this.pos.x, z: this.pos.z });
          }
        } else if (this.bouncesOnCurrentSide >= 2) {
          this.active = false;
          this.targetRing.visible = false;
          this.ribbonMesh.visible = false;
          events.push({ type: 'double_bounce', side: this.currentSide, x: this.pos.x, z: this.pos.z });
        }
      }
    }

    this.syncMeshes();
    return events;
  }

  private syncMeshes(): void {
    this.mesh.position.copy(this.pos);
    this.shadowMesh.position.set(this.pos.x, 0.02, this.pos.z);
    const k = Math.max(0.35, 1 - this.pos.y * 0.14);
    this.shadowMesh.scale.setScalar(k);
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity = 0.25 * k;
  }

  clearEffects(): void {
    this.teaZoneTimer = 0;
    this.teaCloud.visible = false;
    this.decoyActive = false;
    this.decoyMesh.visible = false;
    this.trajectoryLine.visible = false;
    this.ribbonMesh.visible = false;
  }
}

