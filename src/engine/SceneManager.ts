import * as THREE from 'three';
import type { MatchMode, SportType } from '../core/GameConfig';
import { storage } from '../core/StorageStore';
import type { CharacterId } from '../data/characters';
import { getVenueById, type VenueId } from '../data/venues';
import {
  buildCharacterRig,
  triggerCharacterAnim,
  updateCharacterAnim,
  type CharacterRig
} from './CharacterBuilder';
import { MatchController } from './MatchController';
import type { MatchConfig, ScenePhase } from './types';
import { buildVenue, type BuiltVenue } from './VenueBuilder';

/**
 * Unified Fullscreen Three.js SceneManager powering:
 * - 'attract': Live AI-vs-AI cozy rally behind the Home overlay
 * - 'setup': Selected character standing center-court between floating setup panels
 * - 'match': Active 1v1 / 2v2 match
 */
export class SceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private phase: ScenePhase = 'attract';
  private venue: BuiltVenue | null = null;
  private match: MatchController | null = null;
  private setupRig: CharacterRig | null = null;

  private currentCamPos = new THREE.Vector3(3.2, 7.8, 10.6);
  private currentLookAt = new THREE.Vector3(0, 0.7, -0.5);
  private targetCamPos = new THREE.Vector3(3.2, 7.8, 10.6);
  private targetLookAt = new THREE.Vector3(0, 0.7, -0.5);

  private rafId: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;
  private boundResize: () => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(320, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.3, 90);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.boundResize = this.resize.bind(this);
    window.addEventListener('resize', this.boundResize);

    this.enterAttract();
    this.loop();
  }

  private rebuildVenue(venueId: VenueId, sport: SportType, mode: MatchMode): void {
    if (this.venue) {
      this.scene.remove(this.venue.group);
      this.venue = null;
    }
    const def = getVenueById(venueId);
    this.scene.background = new THREE.Color(def.skyColor);
    this.scene.fog = new THREE.Fog(def.fogColor, 22, 52);
    this.venue = buildVenue(venueId, sport, mode);
    this.scene.add(this.venue.group);
  }

  private clearActiveActors(): void {
    if (this.match) {
      this.scene.remove(this.match.group);
      this.match.dispose();
      this.match = null;
    }
    if (this.setupRig) {
      this.scene.remove(this.setupRig.root);
      this.setupRig = null;
    }
  }

  enterAttract(): void {
    this.phase = 'attract';
    const s = storage.get();
    this.clearActiveActors();
    this.rebuildVenue('blossom_gym', s.selectedSport, '1v1');

    this.match = new MatchController(
      {
        sport: s.selectedSport,
        mode: '1v1',
        venue: 'blossom_gym',
        difficulty: 'pro',
        targetScore: 11,
        playerChar: s.selectedCharacter,
        paddle: s.selectedPaddle,
        ballSkin: s.selectedBall,
        trail: s.selectedTrail,
        accessory: s.selectedAccessory
      },
      this.camera,
      this.container,
      true
    );
    this.scene.add(this.match.group);

    // Cozy angled Birdie-Bash Home framing!
    this.targetCamPos.set(3.4, 7.6, 10.6);
    this.targetLookAt.set(-0.2, 0.7, -0.8);
  }

  enterSetup(charId?: CharacterId): void {
    this.phase = 'setup';
    const s = storage.get();
    this.clearActiveActors();
    this.rebuildVenue(s.selectedVenue, s.selectedSport, s.selectedMode);
    this.updateSetupCharacter(charId ?? s.selectedCharacter);

    this.targetCamPos.set(0, 1.45, 5.25);
    this.targetLookAt.set(0, 0.85, 2.2);
  }

  updateSetupCharacter(charId: CharacterId): void {
    if (this.phase !== 'setup') return;
    const s = storage.get();
    if (this.setupRig) {
      this.scene.remove(this.setupRig.root);
    }
    this.setupRig = buildCharacterRig({
      characterId: charId,
      paddleId: s.selectedPaddle,
      accessoryId: s.selectedAccessory,
      sport: s.selectedSport
    });
    this.setupRig.root.position.set(0, 0, 2.2);
    this.scene.add(this.setupRig.root);
    triggerCharacterAnim(this.setupRig, 'wave', 0.7);
  }

  updateSetupVenue(): void {
    if (this.phase !== 'setup') return;
    const s = storage.get();
    this.rebuildVenue(s.selectedVenue, s.selectedSport, s.selectedMode);
  }

  startMatch(config: MatchConfig): MatchController {
    this.phase = 'match';
    this.clearActiveActors();
    this.rebuildVenue(config.venue, config.sport, config.mode);

    this.match = new MatchController(config, this.camera, this.container, false);
    this.scene.add(this.match.group);

    this.targetCamPos.set(0, 9.2, 11.4);
    this.targetLookAt.set(0, 0.5, -0.5);
    this.currentCamPos.copy(this.targetCamPos);
    this.currentLookAt.copy(this.targetLookAt);
    return this.match;
  }

  getMatch(): MatchController | null {
    return this.match;
  }

  resize(): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private loop = (): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.venue) {
      this.venue.update(this.elapsed, this.match?.isCelebrating() ?? false);
    }

    if (this.setupRig && this.phase === 'setup') {
      this.setupRig.root.rotation.y = Math.sin(this.elapsed * 0.85) * 0.25;
      updateCharacterAnim(this.setupRig, dt, 0, this.elapsed);
    }

    if (this.match) {
      this.match.update(dt);
    }

    // Smooth camera interpolation + gentle sway in attract mode
    const lerp = Math.min(1, dt * 4.5);
    const goalPos = this.targetCamPos.clone();
    if (this.phase === 'attract') {
      goalPos.x += Math.sin(this.elapsed * 0.3) * 0.45;
    }
    this.currentCamPos.lerp(goalPos, lerp);
    this.currentLookAt.lerp(this.targetLookAt, lerp);

    const shake = this.match?.getCameraShakeOffset() ?? new THREE.Vector2();
    this.camera.position.set(
      this.currentCamPos.x + shake.x,
      this.currentCamPos.y + shake.y,
      this.currentCamPos.z
    );
    this.camera.lookAt(this.currentLookAt);

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.boundResize);
    this.clearActiveActors();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

