import type { ShotType } from './types';

export interface ShotInputCommand {
  shotType: ShotType;
  aimX: number; // -1..1
  aimZBias: number; // -1 (short) .. +1 (deep)
  timestamp: number;
}

export interface InputCallbacks {
  onShot: (cmd: ShotInputCommand) => void;
  onJump: () => void;
  onDive: () => void;
  onUltimate: () => void;
  onEmoteIndex: (index: number) => void;
  onPause: () => void;
}

export class InputController {
  private callbacks: InputCallbacks;
  private keys = new Set<string>();
  private touchMove = { x: 0, z: 0 };

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;

  constructor(callbacks: InputCallbacks) {
    this.callbacks = callbacks;
    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;

    const k = e.key.toLowerCase();
    this.keys.add(k);

    if (k === 'escape' || k === 'p') {
      this.callbacks.onPause();
      return;
    }

    if (k === ' ' || k === 'spacebar') {
      e.preventDefault();
      this.callbacks.onJump();
      return;
    }

    if (k === 'f') {
      this.callbacks.onDive();
      return;
    }

    if (k === 'q' || k === 'e') {
      this.callbacks.onUltimate();
      return;
    }

    if (k >= '1' && k <= '6') {
      this.callbacks.onEmoteIndex(Number(k) - 1);
      return;
    }

    const mv = this.getMoveVector();
    if (k === 'a' || k === 'z') {
      this.callbacks.onShot({
        shotType: 'lob',
        aimX: mv.x * 0.78,
        aimZBias: -mv.z,
        timestamp: performance.now()
      });
    } else if (k === 's' || k === 'x') {
      this.callbacks.onShot({
        shotType: 'soft',
        aimX: mv.x * 0.78,
        aimZBias: -mv.z,
        timestamp: performance.now()
      });
    } else if (k === 'd' || k === 'c') {
      this.callbacks.onShot({
        shotType: 'hard',
        aimX: mv.x * 0.82,
        aimZBias: -mv.z,
        timestamp: performance.now()
      });
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.key.toLowerCase());
  }

  setTouchMove(x: number, z: number): void {
    this.touchMove.x = Math.max(-1, Math.min(1, x));
    this.touchMove.z = Math.max(-1, Math.min(1, z));
  }

  triggerTouchShot(shotType: ShotType, aimX = 0, aimZBias = 0): void {
    const mv = this.getMoveVector();
    this.callbacks.onShot({
      shotType,
      aimX: aimX !== 0 ? aimX : mv.x * 0.75,
      aimZBias,
      timestamp: performance.now()
    });
  }

  getMoveVector(): { x: number; z: number; active: boolean } {
    let kx = 0;
    let kz = 0;
    if (this.keys.has('arrowleft')) kx -= 1;
    if (this.keys.has('arrowright')) kx += 1;
    if (this.keys.has('arrowup')) kz -= 1;
    if (this.keys.has('arrowdown')) kz += 1;

    // Also allow WASD when not conflicting with A/S/D shot keys? No — Birdie Bash uses Arrows for Move and A/S/D for Lob/Soft/Hard!
    const x = Math.max(-1, Math.min(1, kx + this.touchMove.x));
    const z = Math.max(-1, Math.min(1, kz + this.touchMove.z));
    return { x, z, active: Math.abs(x) > 0.05 || Math.abs(z) > 0.05 };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
  }
}

