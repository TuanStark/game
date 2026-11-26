import * as THREE from 'three';
import { eventBus } from '../core/EventBus';
import {
  INPUT_BUFFER_MS,
  SERVE_CLOCK_SECONDS,
  SPLIT_STEP_WINDOW_S,
  SPORT_CONFIGS
} from '../core/GameConfig';
import { storage } from '../core/StorageStore';
import { CHARACTERS, getCharacterById, type CharacterDef } from '../data/characters';
import { ACCESSORIES, getPaddleById, PADDLES, type EmoteId } from '../data/gear';
import { getVenueById } from '../data/venues';
import { soundEngine } from '../audio/SoundEngine';
import { onlineClient } from '../network/OnlineClient';
import type { RoomMember } from '../shared/protocol';
import { BotBrain } from './BotBrain';
import {
  buildCharacterRig,
  triggerCharacterAnim,
  updateCharacterAnim,
  type CharacterRig
} from './CharacterBuilder';
import { InputController, type ShotInputCommand } from './InputController';
import { ProjectilePhysics } from './ProjectilePhysics';
import type {
  CourtSide,
  MatchConfig,
  MatchSnapshot,
  MatchStats,
  ShotType,
  TimingGrade
} from './types';

interface StarBurst {
  group: THREE.Group;
  life: number;
}

export class MatchController {
  readonly group = new THREE.Group();
  private config: MatchConfig;
  private camera: THREE.PerspectiveCamera;
  private viewportEl: HTMLElement;
  private isAttractMode: boolean;

  private proj: ProjectilePhysics;
  private input: InputController | null = null;

  private playerCharDef: CharacterDef;
  private playerRig: CharacterRig;
  private playerPos = new THREE.Vector3(-1.1, 0, 5.1);
  private playerJumpY = 0;
  private playerJumpVel = 0;
  private playerDiveTimer = 0;
  private playerDiveCooldown = 0;
  private playerDiveVel = new THREE.Vector2();
  private playerSplitBurst = 0;
  private lastOppHitAt = -10;
  private playerSlowTimer = 0;
  private playerKnockbackTimer = 0;
  private playerKnockbackVelZ = 0;
  private playerUltCharge = 0;
  private playerUltArmed = false;
  private superRallyLeft = 0;
  private playerAIAttract: BotBrain | null = null;

  private partnerRig: CharacterRig | null = null;
  private partnerAI: BotBrain | null = null;
  private partnerPos = new THREE.Vector3(1.5, 0, 4.7);

  private opp1CharDef: CharacterDef;
  private opp1Rig: CharacterRig;
  private opp1AI: BotBrain;
  private opp1Pos = new THREE.Vector3(1.1, 0, -5.1);

  private opp2Rig: CharacterRig | null = null;
  private opp2AI: BotBrain | null = null;
  private opp2Pos = new THREE.Vector3(-1.5, 0, -4.7);

  // Timing ring under player
  private timingRing = new THREE.Group();
  private timingOuter: THREE.Mesh;

  private bursts: StarBurst[] = [];
  private windX = 0;

  private phase: MatchSnapshot['phase'] = 'serve_wait';
  private server: CourtSide = 'player';
  private serveClock = SERVE_CLOCK_SECONDS;
  private rallyHits = 0;
  private stats: MatchStats = {
    playerScore: 0,
    opponentScore: 0,
    perfectHits: 0,
    smashes: 0,
    dinks: 0,
    dives: 0,
    maxRally: 0
  };
  private bufferedShot: ShotInputCommand | null = null;
  private pointResetTimer = 0;
  private aiServeTimer = 0;
  private statusBanner: string | null = null;

  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private celebrating = false;
  private paused = false;
  private disposed = false;
  private elapsed = 0;
  private snapshotTimer = 0;

  // Online multiplayer sync state
  private isOnline = false;
  private onlineIsHost = false;
  private onlineFlipXZ = false; // true when local player is on Team B
  private myTeam: 'A' | 'B' = 'A';
  private opp1Name = 'Bot';
  private opp1Slot = -1;
  private opp2Slot = -1;
  private partnerSlot = -1;
  private remotePeers = new Map<
    number,
    { targetX: number; targetZ: number; jumpY: number; diving: boolean; speed: number }
  >();
  private syncSendTimer = 0;
  private unsubOnline: (() => void) | null = null;

  constructor(
    config: MatchConfig,
    camera: THREE.PerspectiveCamera,
    viewportEl: HTMLElement,
    isAttractMode = false
  ) {
    this.config = config;
    this.camera = camera;
    this.viewportEl = viewportEl;
    this.isAttractMode = isAttractMode;

    const venueDef = getVenueById(config.venue);
    const online = config.online;
    this.isOnline = Boolean(online);

    if (online) {
      const me = online.members.find((m) => m.id === online.yourId) ?? online.members[0];
      this.onlineIsHost = me.isHost;
      this.myTeam = me.team;
      this.onlineFlipXZ = me.team === 'B';
      this.windX = this.onlineFlipXZ ? -online.windX : online.windX;
    } else {
      this.windX =
        venueDef.windMode === 'none'
          ? 0
          : (Math.random() < 0.5 ? -1 : 1) * venueDef.windStrength;
    }

    this.proj = new ProjectilePhysics(config.sport, config.mode, config.ballSkin, config.trail);
    this.group.add(this.proj.group);

    // Player rig
    this.playerCharDef = getCharacterById(config.playerChar);
    this.playerRig = buildCharacterRig({
      characterId: config.playerChar,
      paddleId: config.paddle,
      accessoryId: config.accessory,
      sport: config.sport
    });
    this.playerRig.root.rotation.y = Math.PI;
    this.group.add(this.playerRig.root);

    if (isAttractMode) {
      this.playerAIAttract = new BotBrain(
        'player',
        this.playerCharDef,
        config.sport,
        config.mode,
        'pro',
        0,
        4.8
      );
    }

    // Timing Ring
    this.timingOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.72, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    this.timingOuter.rotation.x = -Math.PI / 2;
    const timingInner = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 28),
      new THREE.MeshBasicMaterial({ color: 0xf45c96, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    timingInner.rotation.x = -Math.PI / 2;
    this.timingRing.add(this.timingOuter, timingInner);
    this.timingRing.position.y = 0.035;
    this.timingRing.visible = false;
    this.group.add(this.timingRing);

    // Opponent 1 (human peer if online, otherwise AI bot)
    const pool = CHARACTERS.filter((c) => c.id !== config.playerChar);
    let remoteOpp1: RoomMember | undefined;
    let remotePartner: RoomMember | undefined;
    let remoteOpp2: RoomMember | undefined;

    if (online) {
      const opps = online.members.filter((m) => m.team !== this.myTeam);
      const mates = online.members.filter((m) => m.team === this.myTeam && m.id !== online.yourId);
      remoteOpp1 = opps[0];
      remoteOpp2 = opps[1];
      remotePartner = mates[0];
    }

    this.opp1CharDef = remoteOpp1
      ? getCharacterById(remoteOpp1.characterId)
      : pool[Math.floor(Math.random() * pool.length)];
    this.opp1Name = remoteOpp1 ? remoteOpp1.name : this.opp1CharDef.name;
    this.opp1Slot = remoteOpp1 ? remoteOpp1.slotIndex : -1;

    this.opp1Rig = buildCharacterRig({
      characterId: this.opp1CharDef.id,
      paddleId: remoteOpp1 ? remoteOpp1.paddleId : PADDLES[Math.floor(Math.random() * PADDLES.length)].id,
      accessoryId: remoteOpp1 ? remoteOpp1.accessoryId : ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)].id,
      sport: config.sport
    });
    this.group.add(this.opp1Rig.root);
    this.opp1AI = new BotBrain(
      'opponent',
      this.opp1CharDef,
      config.sport,
      config.mode,
      config.difficulty,
      config.mode === '2v2' ? 1.45 : 0,
      -4.8
    );

    if (config.mode === '2v2') {
      const pChar = remotePartner
        ? getCharacterById(remotePartner.characterId)
        : pool[(pool.indexOf(this.opp1CharDef) + 1) % pool.length];
      this.partnerSlot = remotePartner ? remotePartner.slotIndex : -1;
      this.partnerRig = buildCharacterRig({
        characterId: pChar.id,
        paddleId: remotePartner ? remotePartner.paddleId : 'carbon',
        accessoryId: remotePartner ? remotePartner.accessoryId : 'none',
        sport: config.sport
      });
      this.partnerRig.root.rotation.y = Math.PI;
      this.group.add(this.partnerRig.root);
      this.partnerAI = new BotBrain('player', pChar, config.sport, config.mode, config.difficulty, 1.5, 4.6);

      const o2Char = remoteOpp2
        ? getCharacterById(remoteOpp2.characterId)
        : pool[(pool.indexOf(this.opp1CharDef) + 2) % pool.length];
      this.opp2Slot = remoteOpp2 ? remoteOpp2.slotIndex : -1;
      this.opp2Rig = buildCharacterRig({
        characterId: o2Char.id,
        paddleId: remoteOpp2 ? remoteOpp2.paddleId : 'wood',
        accessoryId: remoteOpp2 ? remoteOpp2.accessoryId : 'none',
        sport: config.sport
      });
      this.group.add(this.opp2Rig.root);
      this.opp2AI = new BotBrain('opponent', o2Char, config.sport, config.mode, config.difficulty, -1.45, -4.5);
    }

    if (online) {
      this.bindOnlineEvents();
    }

    if (!isAttractMode) {
      soundEngine.setInMatch(true);
      this.input = new InputController({
        onShot: (cmd) => this.handlePlayerShotInput(cmd),
        onJump: () => this.handlePlayerJump(),
        onDive: () => this.handlePlayerDive(),
        onUltimate: () => this.activatePlayerUltimate(),
        onEmoteIndex: (idx) => {
          const list = storage.get().equippedEmotes;
          const id = list[idx];
          if (id) this.sendEmote('player', id);
        },
        onPause: () => this.togglePause()
      });
    }

    const initialServer: CourtSide = this.isOnline && this.myTeam === 'B' ? 'opponent' : 'player';
    this.setupServe(initialServer);
    if (!isAttractMode) this.emitSnapshot();
  }

  private toCanonical(x: number, z: number): { x: number; z: number } {
    return this.onlineFlipXZ ? { x: -x, z: -z } : { x, z };
  }

  private fromCanonical(x: number, z: number): { x: number; z: number } {
    return this.onlineFlipXZ ? { x: -x, z: -z } : { x, z };
  }

  private bindOnlineEvents(): void {
    this.unsubOnline = onlineClient.onMessage((msg) => {
      if (this.disposed) return;

      if (msg.type === 'peer_state') {
        const local = this.fromCanonical(msg.x, msg.z);
        this.remotePeers.set(msg.slotIndex, {
          targetX: local.x,
          targetZ: local.z,
          jumpY: msg.jumpY,
          diving: msg.diving,
          speed: msg.speed
        });
      } else if (msg.type === 'peer_shot') {
        const p = msg.payload;
        const fromXZ = this.fromCanonical(p.fromX, p.fromZ);
        const tgtXZ = this.fromCanonical(p.targetX, p.targetZ);
        const isPartnerShot = msg.fromSlot === this.partnerSlot;
        const hitBy: CourtSide = isPartnerShot ? 'player' : 'opponent';

        this.phase = 'rally';
        this.statusBanner = null;
        this.rallyHits = p.rallyHits;
        this.stats.maxRally = Math.max(this.stats.maxRally, this.rallyHits);
        if (hitBy === 'opponent') {
          this.lastOppHitAt = this.elapsed;
        }

        const fromVec = new THREE.Vector3(fromXZ.x, p.fromY, fromXZ.z);
        this.proj.launchToTarget(fromVec, {
          targetX: tgtXZ.x,
          targetZ: tgtXZ.z,
          flightTime: p.flightTime,
          spinAccel: this.onlineFlipXZ ? -p.spinAccel : p.spinAccel,
          windAccel: this.onlineFlipXZ ? -p.windAccel : p.windAccel,
          hitBy,
          shotType: p.shotType,
          isMeteor: p.isMeteor,
          isGlitch: p.isGlitch,
          isTeaTime: p.isTeaTime,
          isSuperRally: p.isSuperRally,
          showTrajectoryLine: hitBy === 'opponent' && this.playerCharDef.id === 'pip'
        });

        const rig =
          msg.fromSlot === this.partnerSlot
            ? this.partnerRig
            : msg.fromSlot === this.opp2Slot
              ? this.opp2Rig
              : this.opp1Rig;
        if (rig) {
          triggerCharacterAnim(rig, p.shotType === 'smash' ? 'smash' : 'forehand', 0.28);
        }
        if (p.shotType === 'smash') soundEngine.playSmash(this.config.sport, 'carbon');
        else soundEngine.playHit(this.config.sport, 'wood', 'good', p.shotType);
        this.emitSnapshot();
      } else if (msg.type === 'point_sync') {
        const prevP = this.stats.playerScore;
        this.stats.playerScore = this.myTeam === 'A' ? msg.scoreA : msg.scoreB;
        this.stats.opponentScore = this.myTeam === 'A' ? msg.scoreB : msg.scoreA;
        const playerScored = this.stats.playerScore > prevP;

        this.phase = 'point_over';
        this.proj.active = false;
        this.timingRing.visible = false;
        this.celebrating = true;
        this.statusBanner = msg.reason;

        if (playerScored) {
          triggerCharacterAnim(this.playerRig, 'victory', 1.2);
          soundEngine.playPoint(true);
        } else {
          triggerCharacterAnim(this.opp1Rig, 'victory', 1.2);
          soundEngine.playPoint(false);
        }

        const p = this.stats.playerScore;
        const o = this.stats.opponentScore;
        const target = this.config.targetScore;
        if ((p >= target || o >= target) && (Math.abs(p - o) >= 2 || p >= target + 4 || o >= target + 4)) {
          this.phase = 'match_over';
          const won = p > o;
          soundEngine.playVictory(won);
          this.emitSnapshot();
          setTimeout(() => {
            if (!this.disposed) eventBus.emit('match:ended', { won, stats: { ...this.stats } });
          }, 950);
        } else {
          this.pointResetTimer = 1.3;
          this.emitSnapshot();
        }
      } else if (msg.type === 'peer_emote') {
        const side: CourtSide = msg.slotIndex === this.partnerSlot ? 'player' : 'opponent';
        const pos = side === 'player' ? this.partnerPos : this.opp1Pos;
        const sc = this.toScreen(pos.x, 2.0, pos.z);
        eventBus.emit('match:emote', { side, emoteId: msg.emoteId, screenX: sc.x, screenY: sc.y });
      } else if (msg.type === 'peer_left') {
        if (this.phase !== 'match_over') {
          this.phase = 'match_over';
          this.statusBanner = `${msg.name} đã thoát trận`;
          this.emitSnapshot();
          setTimeout(() => {
            if (!this.disposed) {
              eventBus.emit('match:ended', { won: true, stats: { ...this.stats } });
            }
          }, 1100);
        }
      }
    });
  }

  getInputController(): InputController | null {
    return this.input;
  }

  isCelebrating(): boolean {
    return this.celebrating;
  }

  setPaused(p: boolean): void {
    this.paused = p;
    if (!this.isAttractMode) this.emitSnapshot();
  }

  togglePause(): void {
    if (this.phase === 'match_over' || this.isAttractMode) return;
    this.setPaused(!this.paused);
  }

  sendEmote(side: CourtSide, emoteId: EmoteId): void {
    if (this.isAttractMode) return;
    const pos = side === 'player' ? this.playerPos : this.opp1Pos;
    const sc = this.toScreen(pos.x, 2.0, pos.z);
    eventBus.emit('match:emote', { side, emoteId, screenX: sc.x, screenY: sc.y });
    if (this.isOnline && side === 'player') {
      onlineClient.send({ type: 'emote', emoteId });
    }
    soundEngine.playClick();
  }

  activatePlayerUltimate(): void {
    if (this.isAttractMode || this.paused) return;
    if (this.playerUltCharge < 100 || this.playerUltArmed) return;

    this.playerUltCharge = 0;
    this.playerUltArmed = true;
    soundEngine.playUltimate();

    if (this.playerCharDef.ultType === 'super_rally') {
      this.superRallyLeft = 2;
      this.playerUltArmed = false;
      this.callout('SUPER RALLY! ⚡', '#facc15', this.playerPos);
    } else if (this.playerCharDef.ultType === 'shadow_dash') {
      const rules = SPORT_CONFIGS[this.config.sport];
      if (this.proj.active && this.proj.pos.z > -0.2) {
        this.playerPos.x = Math.max(-rules.halfW, Math.min(rules.halfW, this.proj.predictedLanding.x));
        this.playerPos.z = Math.min(rules.halfL, Math.max(0.7, this.proj.predictedLanding.z + 0.35));
      }
      this.callout('SHADOW DASH! 🌸', '#f45c96', this.playerPos);
    } else {
      this.callout(`${this.playerCharDef.ultName.toUpperCase()}!`, '#38bdf8', this.playerPos);
    }
    this.emitSnapshot();
  }

  private handlePlayerJump(): void {
    if (this.paused || this.disposed) return;

    // If serve waiting on player's side, Space serves or jumps
    if (this.phase === 'serve_wait' && this.server === 'player') {
      this.executeServe('player', 0, 0);
      return;
    }

    if (this.playerJumpY > 0.02 || this.playerDiveTimer > 0) return;

    const jumpMult = this.playerCharDef.id === 'ribbi' ? 1.18 : 1.0;
    this.playerJumpVel = 6.2 * jumpMult;
    soundEngine.playJump();
    triggerCharacterAnim(this.playerRig, 'jump', 0.38);

    // Split Step bonus if timed right when opponent hit!
    if (this.elapsed - this.lastOppHitAt <= SPLIT_STEP_WINDOW_S && this.phase === 'rally') {
      this.playerSplitBurst = 0.65;
      this.callout('SPLIT STEP! ⚡', '#38bdf8', this.playerPos);
    }
  }

  private handlePlayerDive(): void {
    if (this.paused || this.disposed || this.phase !== 'rally') return;
    if (this.playerDiveCooldown > 0 || this.playerDiveTimer > 0 || this.playerJumpY > 0.1) return;

    const mv = this.input?.getMoveVector() ?? { x: 0, z: 0, active: false };
    let dx = mv.x;
    let dz = mv.z;
    if (!mv.active && this.proj.active) {
      dx = this.proj.predictedLanding.x - this.playerPos.x;
      dz = this.proj.predictedLanding.z - this.playerPos.z;
    }
    const len = Math.max(0.01, Math.hypot(dx, dz));
    this.playerDiveVel.set((dx / len) * 7.2, (dz / len) * 7.2);
    this.playerDiveTimer = 0.34;
    this.playerDiveCooldown = this.playerCharDef.id === 'momo' ? 0.65 : 1.0;
    this.stats.dives += 1;
    soundEngine.playDive();
    triggerCharacterAnim(this.playerRig, 'dive', 0.36);
    this.callout('DIVE! 💨', '#60a5fa', this.playerPos);
  }

  private handlePlayerShotInput(cmd: ShotInputCommand): void {
    if (this.paused || this.disposed) return;

    if (this.phase === 'serve_wait' && this.server === 'player') {
      this.executeServe('player', cmd.aimX, cmd.shotType === 'soft' ? -1 : 1);
      return;
    }

    if (this.phase === 'rally') {
      this.bufferedShot = cmd;
      this.tryExecutePlayerHit();
    }
  }

  private setupServe(server: CourtSide): void {
    this.server = server;
    this.phase = 'serve_wait';
    this.serveClock = SERVE_CLOCK_SECONDS;
    this.rallyHits = 0;
    this.bufferedShot = null;
    this.celebrating = false;
    this.proj.clearEffects();

    const venueDef = getVenueById(this.config.venue);
    if (venueDef.windMode === 'gusty') {
      this.windX = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.9);
    }

    // Even/odd score diagonal serve positioning!
    const serverScore = server === 'player' ? this.stats.playerScore : this.stats.opponentScore;
    const isEven = serverScore % 2 === 0;
    const pServeX = isEven ? 1.25 : -1.25;
    const oServeX = isEven ? -1.25 : 1.25;

    if (this.config.mode === '2v2') {
      this.playerPos.set(pServeX, 0, 5.2);
      this.partnerPos.set(-pServeX, 0, 4.6);
      this.opp1Pos.set(oServeX, 0, -5.2);
      this.opp2Pos.set(-oServeX, 0, -4.6);
      this.partnerAI?.resetForPoint(-pServeX);
      this.opp1AI.resetForPoint(oServeX);
      this.opp2AI?.resetForPoint(-oServeX);
    } else {
      this.playerPos.set(pServeX, 0, 5.2);
      this.opp1Pos.set(oServeX, 0, -5.2);
      this.opp1AI.resetForPoint(oServeX);
    }

    if (server === 'player') {
      this.proj.placeForServe(this.playerPos.x + 0.25, 0.95, this.playerPos.z - 0.3);
      if (this.isAttractMode) {
        this.aiServeTimer = 0.55;
      } else {
        this.statusBanner = 'Lượt bạn giao bóng · A sâu · S ngắn · ←/→ ngắm';
      }
    } else {
      this.proj.placeForServe(this.opp1Pos.x - 0.25, 0.95, this.opp1Pos.z + 0.3);
      this.aiServeTimer = this.isAttractMode ? 0.55 : 0.85;
      this.statusBanner = 'Đối thủ chuẩn bị giao bóng...';
    }
    this.syncPositions();
  }

  private executeServe(side: CourtSide, aimX: number, depthChoice: number): void {
    const rules = SPORT_CONFIGS[this.config.sport];
    this.phase = 'rally';
    this.rallyHits = 0;
    this.statusBanner = null;

    const fromPos = side === 'player' ? this.playerPos : this.opp1Pos;
    const targetSign = side === 'player' ? -1 : 1;
    // Diagonal serve box!
    const diagX = fromPos.x > 0 ? -1.35 : 1.35;
    const targetX = Math.max(-rules.halfW + 0.5, Math.min(rules.halfW - 0.5, diagX + aimX * 1.1));
    const targetZ = targetSign * (depthChoice < 0 ? 2.85 : 4.75);

    const from = new THREE.Vector3(fromPos.x + (side === 'player' ? 0.25 : -0.25), 1.0, fromPos.z + targetSign * 0.3);
    const flightTime = depthChoice < 0 ? 0.95 : 1.12;
    this.proj.launchToTarget(from, {
      targetX,
      targetZ,
      flightTime,
      spinAccel: 0,
      windAccel: this.windX * 0.4,
      hitBy: side,
      shotType: 'serve',
      showTrajectoryLine: side === 'opponent' && this.playerCharDef.id === 'pip'
    });

    if (this.isOnline && side === 'player') {
      const cFrom = this.toCanonical(from.x, from.z);
      const cTgt = this.toCanonical(targetX, targetZ);
      onlineClient.send({
        type: 'shot',
        payload: {
          fromX: cFrom.x,
          fromY: from.y,
          fromZ: cFrom.z,
          targetX: cTgt.x,
          targetZ: cTgt.z,
          flightTime,
          spinAccel: 0,
          windAccel: (this.onlineFlipXZ ? -this.windX : this.windX) * 0.4,
          shotType: 'serve',
          rallyHits: 0
        }
      });
    }

    triggerCharacterAnim(side === 'player' ? this.playerRig : this.opp1Rig, 'forehand', 0.3);
    soundEngine.playHit(this.config.sport, this.config.paddle, 'good', 'serve');
    if (!this.isAttractMode) this.emitSnapshot();
  }

  private evaluateHit(): { canHit: boolean; grade: TimingGrade } {
    if (!this.proj.active || this.proj.lastHitBy === 'player' || this.proj.pos.z < -0.15) {
      return { canHit: false, grade: 'early_late' };
    }
    const rules = SPORT_CONFIGS[this.config.sport];
    const dist = Math.hypot(this.proj.pos.x - this.playerPos.x, this.proj.pos.z - this.playerPos.z);
    const maxDist = this.playerDiveTimer > 0 ? 1.95 : 1.7;
    if (dist > maxDist || this.proj.pos.y > 2.6 + this.playerJumpY) {
      return { canHit: false, grade: 'early_late' };
    }

    const inKitchen = rules.enforceKitchen && Math.abs(this.playerPos.z) < rules.kitchenDepth;
    if (
      rules.allowsBounce &&
      ((rules.enforceDoubleBounce && this.rallyHits < 2) || inKitchen) &&
      this.proj.bouncesOnCurrentSide < 1
    ) {
      return { canHit: false, grade: 'early_late' };
    }

    const paddle = getPaddleById(this.config.paddle);
    const perfectR =
      0.86 + this.playerCharDef.stats.control * 0.08 + (paddle.perk.perfectBonus ?? 0) * 1.5;

    if (this.superRallyLeft > 0 || dist <= perfectR) return { canHit: true, grade: 'perfect' };
    if (dist <= 1.32) return { canHit: true, grade: 'good' };
    return { canHit: true, grade: 'early_late' };
  }

  private tryExecutePlayerHit(): void {
    if (!this.bufferedShot || this.phase !== 'rally') return;
    if (performance.now() - this.bufferedShot.timestamp > INPUT_BUFFER_MS) {
      this.bufferedShot = null;
      return;
    }

    const evalRes = this.evaluateHit();
    if (!evalRes.canHit) return;

    const cmd = this.bufferedShot;
    this.bufferedShot = null;
    const rules = SPORT_CONFIGS[this.config.sport];
    const activeHalfW = rules.halfW + (this.config.mode === '2v2' ? rules.doublesExtraW : 0);
    const paddle = getPaddleById(this.config.paddle);
    const inKitchen = rules.enforceKitchen && Math.abs(this.playerPos.z) < rules.kitchenDepth;

    let shot: ShotType = cmd.shotType;
    const isJumpSmash =
      shot === 'hard' && this.playerJumpY > 0.25 && this.proj.pos.y > 1.25 && !inKitchen && this.rallyHits >= 2;
    if (isJumpSmash || (shot === 'hard' && this.proj.pos.y > 1.35 && !inKitchen && this.rallyHits >= 2)) {
      shot = 'smash';
    }

    let isMeteor = false;
    let isGlitch = false;
    let isTeaTime = false;
    const isSuperRally = this.superRallyLeft > 0;
    if (isSuperRally) this.superRallyLeft -= 1;

    if (this.playerUltArmed) {
      this.playerUltArmed = false;
      if (this.playerCharDef.ultType === 'shadow_dash') shot = 'soft';
      else if (this.playerCharDef.ultType === 'meteor_smash') {
        shot = 'smash';
        isMeteor = true;
      } else if (this.playerCharDef.ultType === 'glitch_ball') isGlitch = true;
      else if (this.playerCharDef.ultType === 'tea_time') {
        shot = 'lob';
        isTeaTime = true;
      } else if (this.playerCharDef.ultType === 'rocket_volley') shot = 'smash';
    }

    const targetX = Math.max(-activeHalfW + 0.35, Math.min(activeHalfW - 0.35, cmd.aimX * (activeHalfW - 0.42)));
    let targetZ = -4.6;
    let flightTime = 0.84;
    let spinAccel = cmd.aimX * (0.8 + this.playerCharDef.stats.spin * 0.4);

    if (shot === 'soft') {
      const tight = this.playerCharDef.id === 'rose' ? 0.3 : 0;
      targetZ = -(0.88 - tight + Math.random() * 0.65);
      flightTime = 0.92;
      spinAccel *= 1 + (paddle.perk.dinkSpinBonus ?? 0) * 3;
      this.stats.dinks += 1;
    } else if (shot === 'lob') {
      targetZ = -(rules.halfL - 0.55 - Math.random() * 0.45);
      flightTime = isTeaTime ? 1.45 : 1.32;
    } else if (shot === 'smash') {
      targetZ = -(2.7 + Math.random() * 2.2);
      const pBoost = 1 + (this.playerCharDef.stats.power - 3) * 0.05 + (paddle.perk.smashBonus ?? 0);
      flightTime = (isJumpSmash ? 0.44 : 0.52) / pBoost;
      this.stats.smashes += 1;
    } else {
      targetZ = -(4.1 + Math.random() * 1.7 + cmd.aimZBias * 0.7);
      const pBoost = 1 + (this.playerCharDef.stats.power - 3) * 0.04 + (paddle.perk.driveBonus ?? 0);
      flightTime = 0.78 / pBoost;
    }

    const tMult = evalRes.grade === 'perfect' ? (isSuperRally ? 0.76 : 0.85) : evalRes.grade === 'early_late' ? 1.16 : 1.0;
    if (evalRes.grade === 'perfect') this.stats.perfectHits += 1;

    this.rallyHits += 1;
    this.stats.maxRally = Math.max(this.stats.maxRally, this.rallyHits);

    const ultGain = (evalRes.grade === 'perfect' ? 28 : 14) * (1 + (paddle.perk.ultChargeBonus ?? 0));
    this.playerUltCharge = Math.min(100, this.playerUltCharge + ultGain);

    const from = this.proj.pos.clone();
    from.y = Math.max(0.55, from.y);
    const finalTime = flightTime * tMult;
    this.proj.launchToTarget(from, {
      targetX,
      targetZ,
      flightTime: finalTime,
      spinAccel,
      windAccel: this.windX,
      hitBy: 'player',
      shotType: shot,
      isSuperRally,
      isMeteor,
      isGlitch,
      isTeaTime
    });

    if (this.isOnline) {
      const cFrom = this.toCanonical(from.x, from.z);
      const cTgt = this.toCanonical(targetX, targetZ);
      onlineClient.send({
        type: 'shot',
        payload: {
          fromX: cFrom.x,
          fromY: from.y,
          fromZ: cFrom.z,
          targetX: cTgt.x,
          targetZ: cTgt.z,
          flightTime: finalTime,
          spinAccel: this.onlineFlipXZ ? -spinAccel : spinAccel,
          windAccel: this.onlineFlipXZ ? -this.windX : this.windX,
          shotType: shot,
          rallyHits: this.rallyHits,
          isSuperRally,
          isMeteor,
          isGlitch,
          isTeaTime
        }
      });
    }

    triggerCharacterAnim(
      this.playerRig,
      shot === 'smash' ? 'smash' : shot === 'soft' ? 'dink' : 'forehand',
      shot === 'smash' ? 0.34 : 0.26
    );

    if (shot === 'smash' || isMeteor) {
      soundEngine.playSmash(this.config.sport, this.config.paddle);
      this.hitStopTimer = 0.07;
      this.shakeTimer = 0.2;
      this.shakeIntensity = isMeteor ? 0.28 : 0.18;
      this.spawnBurst(from, 0xfacc15);
      this.callout(
        isMeteor ? 'METEOR SMASH! ☄️' : isJumpSmash ? 'JUMP SMASH! 💥' : 'SMASH! 💥',
        '#fb7185',
        from
      );
    } else {
      soundEngine.playHit(this.config.sport, this.config.paddle, evalRes.grade, shot);
      if (evalRes.grade === 'perfect') {
        this.spawnBurst(from, 0x4ade80);
        this.callout('PERFECT! ✨', '#4ade80', from);
      } else if (shot === 'soft') {
        this.callout(this.config.sport === 'pickleball' ? 'DINK!' : 'DROP!', '#38bdf8', from);
      } else if (shot === 'lob') {
        this.callout(this.config.sport === 'pickleball' ? 'LOB!' : 'CLEAR!', '#c084fc', from);
      }
    }

    if (!this.isAttractMode) this.emitSnapshot();
  }

  private executeBotHit(bot: BotBrain, botPos: THREE.Vector3, isPartner: boolean): void {
    const decision = bot.tryHit(
      botPos,
      this.proj,
      this.rallyHits,
      isPartner ? this.opp1Pos.z : this.playerPos.z,
      0.016
    );
    if (!decision) return;

    this.rallyHits += 1;
    this.stats.maxRally = Math.max(this.stats.maxRally, this.rallyHits);
    bot.ultCharge = Math.min(100, bot.ultCharge + 16);

    if (bot.side === 'opponent') {
      this.lastOppHitAt = this.elapsed;
    }

    const from = this.proj.pos.clone();
    from.y = Math.max(0.55, from.y);

    let ft = 0.88;
    if (decision.shotType === 'soft') ft = 0.96;
    else if (decision.shotType === 'lob') ft = 1.38;
    else if (decision.shotType === 'smash') ft = decision.isJumpSmash ? 0.56 : 0.64;

    const isMeteor = decision.useUlt && bot.charDef.ultType === 'meteor_smash';
    const isGlitch = decision.useUlt && bot.charDef.ultType === 'glitch_ball';
    const isTeaTime = decision.useUlt && bot.charDef.ultType === 'tea_time';

    this.proj.launchToTarget(from, {
      targetX: decision.targetX,
      targetZ: decision.targetZ,
      flightTime: ft,
      spinAccel: (Math.random() - 0.5) * bot.charDef.stats.spin * 0.4,
      windAccel: this.windX,
      hitBy: bot.side,
      shotType: decision.shotType,
      isMeteor,
      isGlitch,
      isTeaTime,
      showTrajectoryLine: !isPartner && this.playerCharDef.id === 'pip'
    });

    const rig =
      bot === this.playerAIAttract
        ? this.playerRig
        : isPartner
          ? this.partnerRig!
          : bot === this.opp1AI
            ? this.opp1Rig
            : this.opp2Rig!;
    triggerCharacterAnim(rig, decision.shotType === 'smash' ? 'smash' : 'forehand', 0.28);

    if (!this.isAttractMode) {
      if (decision.shotType === 'smash') soundEngine.playSmash(this.config.sport, 'carbon');
      else soundEngine.playHit(this.config.sport, 'wood', 'good', decision.shotType);
    }
  }

  private awardPoint(winner: CourtSide, reason: string): void {
    if (this.phase === 'point_over' || this.phase === 'match_over') return;

    if (this.isOnline) {
      this.proj.active = false;
      this.timingRing.visible = false;
      if (!this.onlineIsHost) return; // Guest waits for authoritative point_sync

      const nextP = this.stats.playerScore + (winner === 'player' ? 1 : 0);
      const nextO = this.stats.opponentScore + (winner === 'opponent' ? 1 : 0);
      const scoreA = this.myTeam === 'A' ? nextP : nextO;
      const scoreB = this.myTeam === 'A' ? nextO : nextP;
      const nextServerTeam: 'A' | 'B' = (scoreA + scoreB) % 2 === 0 ? 'A' : 'B';
      onlineClient.send({
        type: 'point_award',
        scoreA,
        scoreB,
        nextServerTeam,
        reason
      });
      return;
    }

    this.phase = 'point_over';
    this.proj.active = false;
    this.timingRing.visible = false;
    this.celebrating = true;

    if (this.isAttractMode) {
      this.pointResetTimer = 1.0;
      return;
    }

    if (winner === 'player') {
      this.stats.playerScore += 1;
      triggerCharacterAnim(this.playerRig, 'victory', 1.2);
      if (this.partnerRig) triggerCharacterAnim(this.partnerRig, 'victory', 1.2);
      soundEngine.playPoint(true);
    } else {
      this.stats.opponentScore += 1;
      triggerCharacterAnim(this.opp1Rig, 'victory', 1.2);
      if (this.opp2Rig) triggerCharacterAnim(this.opp2Rig, 'victory', 1.2);
      soundEngine.playPoint(false);
    }

    this.statusBanner = reason;

    const p = this.stats.playerScore;
    const o = this.stats.opponentScore;
    const target = this.config.targetScore;
    const reachedTarget = p >= target || o >= target;
    const winByTwo = Math.abs(p - o) >= 2 || p >= target + 4 || o >= target + 4;

    if (reachedTarget && winByTwo) {
      this.phase = 'match_over';
      const won = p > o;
      soundEngine.playVictory(won);
      this.emitSnapshot();
      setTimeout(() => {
        if (!this.disposed) {
          eventBus.emit('match:ended', { won, stats: { ...this.stats } });
        }
      }, 950);
      return;
    }

    this.pointResetTimer = 1.3;
    this.emitSnapshot();
  }

  private spawnBurst(pos: THREE.Vector3, color: number): void {
    const g = new THREE.Group();
    g.position.copy(pos);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mat);
      const a = (i / 6) * Math.PI * 2;
      sp.userData.vx = Math.cos(a) * 3.4;
      sp.userData.vy = 1.6 + Math.random() * 1.8;
      sp.userData.vz = Math.sin(a) * 3.4;
      g.add(sp);
    }
    this.group.add(g);
    this.bursts.push({ group: g, life: 0.35 });
  }

  private toScreen(wx: number, wy: number, wz: number): { x: number; y: number } {
    const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.viewportEl.clientWidth,
      y: (-v.y * 0.5 + 0.5) * this.viewportEl.clientHeight
    };
  }

  private callout(text: string, color: string, worldPos: THREE.Vector3): void {
    if (this.isAttractMode) return;
    const sc = this.toScreen(worldPos.x, 1.85, worldPos.z);
    eventBus.emit('match:callout', { text, color, screenX: sc.x, screenY: sc.y });
  }

  private syncPositions(): void {
    this.playerRig.root.position.copy(this.playerPos);
    this.opp1Rig.root.position.copy(this.opp1Pos);
    if (this.partnerRig) this.partnerRig.root.position.copy(this.partnerPos);
    if (this.opp2Rig) this.opp2Rig.root.position.copy(this.opp2Pos);
  }

  private updatePlayerMovement(dt: number): number {
    if (this.playerAIAttract) {
      const res = this.playerAIAttract.updateMovement(this.playerPos, this.proj, dt, true);
      this.playerJumpY = this.playerAIAttract.jumpY;
      return res.speed;
    }

    const rules = SPORT_CONFIGS[this.config.sport];
    const activeHalfW = rules.halfW + (this.config.mode === '2v2' ? rules.doublesExtraW : 0);

    if (this.playerSlowTimer > 0) this.playerSlowTimer = Math.max(0, this.playerSlowTimer - dt);
    if (this.playerSplitBurst > 0) this.playerSplitBurst = Math.max(0, this.playerSplitBurst - dt);
    if (this.playerDiveCooldown > 0) this.playerDiveCooldown = Math.max(0, this.playerDiveCooldown - dt);

    if (this.playerJumpY > 0 || this.playerJumpVel !== 0) {
      this.playerJumpVel += -18 * dt;
      this.playerJumpY += this.playerJumpVel * dt;
      if (this.playerJumpY <= 0) {
        this.playerJumpY = 0;
        this.playerJumpVel = 0;
      }
    }

    if (this.playerKnockbackTimer > 0) {
      this.playerKnockbackTimer = Math.max(0, this.playerKnockbackTimer - dt);
      this.playerPos.z = Math.min(rules.halfL + 0.6, this.playerPos.z + this.playerKnockbackVelZ * dt);
      return 3.5;
    }

    if (this.playerDiveTimer > 0) {
      this.playerDiveTimer = Math.max(0, this.playerDiveTimer - dt);
      this.playerPos.x = Math.max(-activeHalfW - 0.75, Math.min(activeHalfW + 0.75, this.playerPos.x + this.playerDiveVel.x * dt));
      this.playerPos.z = Math.min(rules.halfL + 0.75, Math.max(0.55, this.playerPos.z + this.playerDiveVel.y * dt));
      return 6.2;
    }

    let moveSpeed = 4.0 + this.playerCharDef.stats.speed * 0.5;
    if (this.playerCharDef.id === 'sunny' && this.playerPos.z < rules.halfL * 0.5) moveSpeed *= 1.2;
    if (this.playerSplitBurst > 0) moveSpeed *= 1.35;
    if (this.playerSlowTimer > 0) moveSpeed *= 0.58;

    const mv = this.input?.getMoveVector() ?? { x: 0, z: 0, active: false };
    let vx = 0;
    let vz = 0;

    if (mv.active) {
      vx = mv.x * moveSpeed;
      vz = mv.z * moveSpeed;
    } else if (
      storage.get().autoAssistMove &&
      this.proj.active &&
      (this.proj.vel.z > 0 || this.proj.pos.z > 0) &&
      this.proj.lastHitBy !== 'player'
    ) {
      const tx = Math.max(-activeHalfW - 0.4, Math.min(activeHalfW + 0.4, this.proj.predictedLanding.x));
      const tz = Math.min(rules.halfL + 0.5, Math.max(0.7, this.proj.predictedLanding.z + 0.4));
      const dx = tx - this.playerPos.x;
      const dz = tz - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.14) {
        vx = (dx / d) * moveSpeed * 0.9;
        vz = (dz / d) * moveSpeed * 0.9;
      }
    }

    const prevX = this.playerPos.x;
    const prevZ = this.playerPos.z;
    this.playerPos.x = Math.max(-activeHalfW - 0.75, Math.min(activeHalfW + 0.75, this.playerPos.x + vx * dt));
    this.playerPos.z = Math.min(rules.halfL + 0.75, Math.max(0.55, this.playerPos.z + vz * dt));
    return Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ) / Math.max(0.0001, dt);
  }

  private updateTimingRing(): void {
    if (this.isAttractMode) {
      this.timingRing.visible = false;
      return;
    }
    const incoming =
      this.phase === 'rally' &&
      this.proj.active &&
      this.proj.lastHitBy !== 'player' &&
      this.proj.pos.z > -1.8;

    this.timingRing.visible = incoming;
    if (!incoming) return;

    this.timingRing.position.set(this.playerPos.x, 0.035, this.playerPos.z);
    const dist = Math.hypot(this.proj.pos.x - this.playerPos.x, this.proj.pos.z - this.playerPos.z);
    this.timingOuter.scale.setScalar(Math.max(0.65, Math.min(1.6, 0.65 + (dist / 4.2) * 0.95)));

    const res = this.evaluateHit();
    const mat = this.timingOuter.material as THREE.MeshBasicMaterial;
    if (res.canHit && res.grade === 'perfect') mat.color.setHex(0x4ade80);
    else if (res.canHit) mat.color.setHex(0xfacc15);
    else mat.color.setHex(0xffffff);
  }

  getCameraShakeOffset(): THREE.Vector2 {
    if (this.shakeTimer <= 0) return new THREE.Vector2();
    return new THREE.Vector2(
      (Math.random() - 0.5) * this.shakeIntensity,
      (Math.random() - 0.5) * this.shakeIntensity
    );
  }

  private emitSnapshot(): void {
    const rules = SPORT_CONFIGS[this.config.sport];
    const inKitchen = rules.enforceKitchen && Math.abs(this.playerPos.z) < rules.kitchenDepth;
    const smashReady =
      this.proj.active &&
      this.proj.lastHitBy !== 'player' &&
      this.proj.pos.y > 1.25 &&
      !inKitchen &&
      (!rules.enforceDoubleBounce || this.rallyHits >= 2);

    eventBus.emit('match:snapshot', {
      phase: this.phase,
      sport: this.config.sport,
      mode: this.config.mode,
      playerName: this.playerCharDef.name,
      opponentName: this.opp1Name,
      playerChar: this.playerCharDef.id,
      opponentChar: this.opp1CharDef.id,
      playerScore: this.stats.playerScore,
      opponentScore: this.stats.opponentScore,
      targetScore: this.config.targetScore,
      server: this.server,
      serveClock: Math.ceil(this.serveClock),
      rallyHits: this.rallyHits,
      doubleBounceLocked: rules.enforceDoubleBounce && this.rallyHits < 2,
      playerInKitchen: inKitchen,
      smashReady,
      ultCharge: Math.round(this.playerUltCharge),
      ultActiveLabel: this.playerUltArmed
        ? this.playerCharDef.ultName
        : this.superRallyLeft > 0
          ? `Super Rally (${this.superRallyLeft})`
          : null,
      windX: this.windX,
      statusBanner: this.statusBanner,
      isPaused: this.paused,
      stats: { ...this.stats }
    });
  }

  update(dt: number): void {
    if (this.paused || this.disposed) return;

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    this.elapsed += dt;

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.group.remove(b.group);
        this.bursts.splice(i, 1);
      } else {
        b.group.children.forEach((c) => {
          c.position.x += (c.userData.vx as number) * dt;
          c.position.y += (c.userData.vy as number) * dt;
          c.position.z += (c.userData.vz as number) * dt;
          c.scale.setScalar(b.life / 0.35);
        });
      }
    }

    if (this.phase === 'point_over') {
      this.pointResetTimer -= dt;
      if (this.pointResetTimer <= 0) {
        const totalPts = this.stats.playerScore + this.stats.opponentScore;
        const nextTeam: 'A' | 'B' = totalPts % 2 === 0 ? 'A' : 'B';
        const nextSrv: CourtSide = this.isOnline
          ? nextTeam === this.myTeam
            ? 'player'
            : 'opponent'
          : totalPts % 2 === 0
            ? 'player'
            : 'opponent';
        this.setupServe(nextSrv);
        if (!this.isAttractMode) this.emitSnapshot();
      }
    } else if (this.phase === 'serve_wait') {
      if ((this.server === 'opponent' && !this.isOnline) || this.isAttractMode) {
        this.aiServeTimer -= dt;
        if (this.aiServeTimer <= 0) {
          this.executeServe(this.server, (Math.random() - 0.5) * 0.8, Math.random() < 0.3 ? -1 : 1);
        }
      } else if (this.server === 'player') {
        this.serveClock = Math.max(0, this.serveClock - dt);
        if (this.serveClock <= 0) {
          this.executeServe('player', 0, 1);
        }
      }
    }

    const pSpeed = this.updatePlayerMovement(dt);

    if (this.isOnline) {
      this.syncSendTimer += dt;
      if (this.syncSendTimer >= 0.05) {
        this.syncSendTimer = 0;
        const cPos = this.toCanonical(this.playerPos.x, this.playerPos.z);
        onlineClient.send({
          type: 'state_sync',
          x: cPos.x,
          z: cPos.z,
          jumpY: this.playerJumpY,
          diving: this.playerDiveTimer > 0,
          speed: pSpeed
        });
      }
    }

    const interpPeer = (slot: number, pos: THREE.Vector3): { speed: number; jumpY: number } => {
      const st = this.remotePeers.get(slot);
      if (!st) return { speed: 0, jumpY: 0 };
      const k = Math.min(1, dt * 16);
      pos.x += (st.targetX - pos.x) * k;
      pos.z += (st.targetZ - pos.z) * k;
      return { speed: st.speed, jumpY: st.jumpY };
    };

    const opp1Covers =
      this.config.mode !== '2v2' ||
      Math.hypot(this.proj.predictedLanding.x - this.opp1Pos.x, this.proj.predictedLanding.z - this.opp1Pos.z) <=
        Math.hypot(this.proj.predictedLanding.x - this.opp2Pos.x, this.proj.predictedLanding.z - this.opp2Pos.z);

    let opp1Speed = 0;
    let opp1JumpY = 0;
    if (this.opp1Slot >= 0) {
      const r = interpPeer(this.opp1Slot, this.opp1Pos);
      opp1Speed = r.speed;
      opp1JumpY = r.jumpY;
    } else {
      opp1Speed = this.opp1AI.updateMovement(this.opp1Pos, this.proj, dt, opp1Covers).speed;
      opp1JumpY = this.opp1AI.jumpY;
    }

    let opp2Speed = 0;
    let opp2JumpY = 0;
    if (this.opp2Slot >= 0) {
      const r = interpPeer(this.opp2Slot, this.opp2Pos);
      opp2Speed = r.speed;
      opp2JumpY = r.jumpY;
    } else if (this.opp2AI) {
      opp2Speed = this.opp2AI.updateMovement(this.opp2Pos, this.proj, dt, !opp1Covers).speed;
      opp2JumpY = this.opp2AI.jumpY;
    }

    let partnerSpeed = 0;
    let partnerJumpY = 0;
    if (this.partnerSlot >= 0) {
      const r = interpPeer(this.partnerSlot, this.partnerPos);
      partnerSpeed = r.speed;
      partnerJumpY = r.jumpY;
    } else if (this.partnerAI) {
      partnerSpeed = this.partnerAI.updateMovement(
        this.partnerPos,
        this.proj,
        dt,
        Math.hypot(this.proj.predictedLanding.x - this.partnerPos.x, this.proj.predictedLanding.z - this.partnerPos.z) <
          Math.hypot(this.proj.predictedLanding.x - this.playerPos.x, this.proj.predictedLanding.z - this.playerPos.z) - 0.35
      ).speed;
      partnerJumpY = this.partnerAI.jumpY;
    }

    if (this.phase === 'rally') {
      const events = this.proj.update(dt, this.elapsed);
      for (const ev of events) {
        if (ev.type === 'bounce') {
          soundEngine.playBounce(false);
          if (this.proj.isMeteor) {
            this.proj.isMeteor = false;
            if (ev.side === 'opponent' && this.opp1AI.charDef.id !== 'barnaby') {
              this.opp1AI.knockbackTimer = 0.35;
              this.opp1AI.knockbackVelZ = -4.2;
            } else if (ev.side === 'player' && this.playerCharDef.id !== 'barnaby') {
              this.playerKnockbackTimer = 0.35;
              this.playerKnockbackVelZ = 4.2;
            }
          }
        } else if (ev.type === 'net_hit') {
          soundEngine.playBounce(true);
          const win: CourtSide = this.proj.lastHitBy === 'player' ? 'opponent' : 'player';
          this.callout('NET!', '#f87171', new THREE.Vector3(ev.x, 1.2, ev.z));
          this.awardPoint(win, win === 'player' ? 'Đối thủ đánh rúc lưới!' : 'Bóng chạm lưới!');
          break;
        } else if (ev.type === 'out') {
          soundEngine.playBounce(false);
          const win: CourtSide = this.proj.lastHitBy === 'player' ? 'opponent' : 'player';
          this.callout('OUT!', '#facc15', new THREE.Vector3(ev.x, 1.2, ev.z));
          this.awardPoint(win, win === 'player' ? 'Đối thủ đánh ra ngoài!' : 'Ra ngoài biên!');
          break;
        } else if (ev.type === 'double_bounce') {
          soundEngine.playBounce(false);
          const win: CourtSide = ev.side === 'opponent' ? 'player' : 'opponent';
          this.callout('IN!', win === 'player' ? '#4ade80' : '#f87171', new THREE.Vector3(ev.x, 1.2, ev.z));
          this.awardPoint(win, win === 'player' ? 'Điểm cho bạn!' : 'Đối thủ ghi điểm!');
          break;
        }
      }

      if (this.proj.teaZoneTimer > 0) {
        if (Math.hypot(this.opp1Pos.x - this.proj.teaZonePos.x, this.opp1Pos.z - this.proj.teaZonePos.z) < 1.5) {
          this.opp1AI.slowTimer = 1.5;
        }
        if (Math.hypot(this.playerPos.x - this.proj.teaZonePos.x, this.playerPos.z - this.proj.teaZonePos.z) < 1.5) {
          this.playerSlowTimer = 1.5;
        }
      }

      if (this.phase === 'rally') {
        if (this.playerAIAttract && this.proj.lastHitBy === 'opponent') {
          this.executeBotHit(this.playerAIAttract, this.playerPos, false);
        } else {
          this.tryExecutePlayerHit();
        }
        const canRunBots = !this.isOnline || this.onlineIsHost;
        if (canRunBots && this.proj.active && this.proj.lastHitBy === 'player') {
          if (this.opp1Slot < 0) {
            this.executeBotHit(this.opp1AI, this.opp1Pos, false);
          }
          if (this.opp2AI && this.opp2Slot < 0 && this.proj.lastHitBy === 'player') {
            this.executeBotHit(this.opp2AI, this.opp2Pos, false);
          }
        } else if (canRunBots && this.partnerAI && this.partnerSlot < 0 && this.proj.active && this.proj.lastHitBy === 'opponent') {
          this.executeBotHit(this.partnerAI, this.partnerPos, true);
        }
      }
    } else {
      this.proj.update(dt, this.elapsed);
    }

    this.syncPositions();
    updateCharacterAnim(this.playerRig, dt, pSpeed, this.elapsed, this.playerJumpY);
    updateCharacterAnim(this.opp1Rig, dt, opp1Speed, this.elapsed, opp1JumpY);
    if (this.partnerRig) {
      updateCharacterAnim(this.partnerRig, dt, partnerSpeed, this.elapsed, partnerJumpY);
    }
    if (this.opp2Rig) {
      updateCharacterAnim(this.opp2Rig, dt, opp2Speed, this.elapsed, opp2JumpY);
    }

    this.updateTimingRing();

    if (!this.isAttractMode) {
      this.snapshotTimer += dt;
      if (this.snapshotTimer >= 0.1) {
        this.snapshotTimer = 0;
        this.emitSnapshot();
      }
    }
  }

  dispose(): void {
    this.disposed = true;
    this.input?.dispose();
    this.unsubOnline?.();
    if (this.isOnline) {
      onlineClient.send({ type: 'leave_room' });
    }
    if (!this.isAttractMode) soundEngine.setInMatch(false);
  }
}
