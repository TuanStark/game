import * as THREE from 'three';
import {
  DIFFICULTIES,
  SPORT_CONFIGS,
  type BotDifficulty,
  type MatchMode,
  type SportType
} from '../core/GameConfig';
import type { CharacterDef } from '../data/characters';
import type { ProjectilePhysics } from './ProjectilePhysics';
import type { CourtSide, ShotType } from './types';

export interface BotDecision {
  shotType: ShotType;
  targetX: number;
  targetZ: number;
  isJumpSmash: boolean;
  isPerfect: boolean;
  useUlt: boolean;
}

export class BotBrain {
  readonly side: CourtSide;
  readonly charDef: CharacterDef;
  private sport: SportType;
  private mode: MatchMode;
  private difficulty: BotDifficulty;

  homeX: number;
  homeZ: number;
  ultCharge = 0;
  slowTimer = 0;
  knockbackTimer = 0;
  knockbackVelZ = 0;
  diveTimer = 0;
  diveVelX = 0;
  diveVelZ = 0;
  jumpVelY = 0;
  jumpY = 0;

  private reactionTimer = 0;

  constructor(
    side: CourtSide,
    charDef: CharacterDef,
    sport: SportType,
    mode: MatchMode,
    difficulty: BotDifficulty,
    homeX = 0,
    homeZ?: number
  ) {
    this.side = side;
    this.charDef = charDef;
    this.sport = sport;
    this.mode = mode;
    this.difficulty = difficulty;
    this.homeX = homeX;
    this.homeZ = homeZ ?? (side === 'opponent' ? -4.7 : 4.7);
  }

  resetForPoint(homeX = this.homeX): void {
    this.homeX = homeX;
    this.slowTimer = 0;
    this.knockbackTimer = 0;
    this.diveTimer = 0;
    this.jumpY = 0;
    this.jumpVelY = 0;
    this.reactionTimer = 0;
  }

  updateMovement(
    pos: THREE.Vector3,
    proj: ProjectilePhysics,
    dt: number,
    shouldCover: boolean
  ): { speed: number; diving: boolean } {
    const preset = DIFFICULTIES[this.difficulty];
    const rules = SPORT_CONFIGS[this.sport];
    const activeHalfW = rules.halfW + (this.mode === '2v2' ? rules.doublesExtraW : 0);

    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);

    // Jump physics
    if (this.jumpY > 0 || this.jumpVelY !== 0) {
      this.jumpVelY += -18 * dt;
      this.jumpY += this.jumpVelY * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVelY = 0;
      }
    }

    if (this.knockbackTimer > 0) {
      this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
      pos.z += this.knockbackVelZ * dt;
      this.clamp(pos, activeHalfW, rules.halfL);
      return { speed: 3.4, diving: false };
    }

    if (this.diveTimer > 0) {
      this.diveTimer = Math.max(0, this.diveTimer - dt);
      pos.x += this.diveVelX * dt;
      pos.z += this.diveVelZ * dt;
      this.clamp(pos, activeHalfW, rules.halfL);
      return { speed: 4.5, diving: true };
    }

    const baseSpeed = (3.55 + this.charDef.stats.speed * 0.45) * preset.speedScale;
    const moveSpeed = baseSpeed * (this.slowTimer > 0 ? 0.56 : 1.0);

    let targetX = this.homeX;
    let targetZ = this.homeZ;

    const comingToMe =
      proj.active &&
      (this.side === 'opponent'
        ? proj.vel.z < 0 || proj.pos.z < 0
        : proj.vel.z > 0 || proj.pos.z > 0);

    if (comingToMe && shouldCover) {
      targetX = Math.max(-activeHalfW - 0.5, Math.min(activeHalfW + 0.5, proj.predictedLanding.x));
      targetZ =
        this.side === 'opponent'
          ? Math.max(-rules.halfL - 0.5, Math.min(-0.65, proj.predictedLanding.z - 0.35))
          : Math.min(rules.halfL + 0.5, Math.max(0.65, proj.predictedLanding.z + 0.35));

      // Occasional dramatic Dive Save when ball is far!
      const distToLanding = Math.hypot(targetX - pos.x, targetZ - pos.z);
      if (
        distToLanding > 2.2 &&
        distToLanding < 3.4 &&
        proj.pos.y < 1.1 &&
        Math.hypot(proj.pos.x - pos.x, proj.pos.z - pos.z) < 2.2 &&
        Math.random() < preset.diveChance * dt * 5
      ) {
        this.diveTimer = 0.32;
        const dx = targetX - pos.x;
        const dz = targetZ - pos.z;
        const len = Math.max(0.1, Math.hypot(dx, dz));
        this.diveVelX = (dx / len) * 6.8;
        this.diveVelZ = (dz / len) * 6.8;
        return { speed: 6.5, diving: true };
      }
    }

    const dx = targetX - pos.x;
    const dz = targetZ - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.08) {
      const step = Math.min(dist, moveSpeed * dt);
      pos.x += (dx / dist) * step;
      pos.z += (dz / dist) * step;
      this.clamp(pos, activeHalfW, rules.halfL);
      return { speed: step / Math.max(0.0001, dt), diving: false };
    }
    return { speed: 0, diving: false };
  }

  private clamp(pos: THREE.Vector3, activeHalfW: number, halfL: number): void {
    pos.x = Math.max(-activeHalfW - 0.7, Math.min(activeHalfW + 0.7, pos.x));
    if (this.side === 'opponent') {
      pos.z = Math.max(-halfL - 0.75, Math.min(-0.55, pos.z));
    } else {
      pos.z = Math.min(halfL + 0.75, Math.max(0.55, pos.z));
    }
  }

  tryHit(
    pos: THREE.Vector3,
    proj: ProjectilePhysics,
    rallyHits: number,
    opponentZ: number,
    dt: number
  ): BotDecision | null {
    if (this.reactionTimer > 0) {
      this.reactionTimer -= dt;
      return null;
    }

    const rules = SPORT_CONFIGS[this.sport];
    const preset = DIFFICULTIES[this.difficulty];
    const activeHalfW = rules.halfW + (this.mode === '2v2' ? rules.doublesExtraW : 0);

    const onMySide = this.side === 'opponent' ? proj.pos.z < -0.1 : proj.pos.z > 0.1;
    if (!proj.active || !onMySide || proj.lastHitBy === this.side) return null;

    const hitRadius = this.diveTimer > 0 ? 1.65 : 1.3;
    const dist = Math.hypot(proj.pos.x - pos.x, proj.pos.z - pos.z);
    if (dist > hitRadius || proj.pos.y > 2.45) return null;

    const inKitchen = rules.enforceKitchen && Math.abs(pos.z) < rules.kitchenDepth;
    const mustBounce =
      rules.allowsBounce && ((rules.enforceDoubleBounce && rallyHits < 2) || inKitchen);
    if (mustBounce && proj.bouncesOnCurrentSide < 1) return null;

    this.reactionTimer = preset.reactionDelay + 0.16;
    const targetSign = this.side === 'opponent' ? 1 : -1;

    let shotType: ShotType = 'hard';
    let isJumpSmash = false;

    if (proj.pos.y > 1.3 && !mustBounce && Math.random() < preset.smashChance) {
      shotType = 'smash';
      if (proj.pos.y > 1.55 && this.jumpY === 0) {
        this.jumpVelY = 6.2;
        isJumpSmash = true;
      }
    } else if (Math.abs(opponentZ) < rules.kitchenDepth + 0.6 && Math.random() < 0.36) {
      shotType = 'lob';
    } else if (inKitchen || Math.random() < 0.28) {
      shotType = 'soft';
    }

    const spread = activeHalfW - 0.45;
    let targetX = (Math.random() * 2 - 1) * spread;
    targetX += (Math.random() - 0.5) * preset.aimError;
    targetX = Math.max(-activeHalfW + 0.3, Math.min(activeHalfW - 0.3, targetX));

    let targetZ = targetSign * (3.6 + Math.random() * 2.1);
    if (shotType === 'soft') {
      targetZ = targetSign * (0.9 + Math.random() * 0.95);
    } else if (shotType === 'lob') {
      targetZ = targetSign * (rules.halfL - 0.6 - Math.random() * 0.65);
    } else if (shotType === 'smash') {
      targetZ = targetSign * (2.5 + Math.random() * 2.5);
    }

    const useUlt = this.ultCharge >= 100 && Math.random() < 0.8;
    if (useUlt) this.ultCharge = 0;

    return {
      shotType,
      targetX,
      targetZ,
      isJumpSmash,
      isPerfect: Math.random() < preset.perfectChance,
      useUlt
    };
  }
}

