import type { SportType } from '../core/GameConfig';
import { storage } from '../core/StorageStore';
import type { PaddleId, Rarity } from '../data/gear';
import type { ShotType, TimingGrade } from '../engine/types';

/**
 * Pure Web Audio API synthesizer for cozy Birdie-Bash / PicklePop! SFX & BGM.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private step = 0;
  private inMatch = false;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensure();
    this.startBgm();
  }

  setInMatch(flag: boolean): void {
    this.inMatch = flag;
  }

  private startBgm(): void {
    if (this.bgmTimer !== null) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const melody = [0, 2, 4, 2, 3, 5, 4, 2, 1, 3, 4, 2, 0, 2, 3, -1];
    const bass = [130.81, -1, 130.81, 196.0, 164.81, -1, 146.83, 196.0];

    this.bgmTimer = window.setInterval(() => {
      if (storage.get().bgmMuted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const scale = this.inMatch ? 0.22 : 0.65;
      const now = ctx.currentTime;
      const m = melody[this.step % melody.length];
      if (m >= 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[m], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.028 * scale, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      const b = bass[this.step % bass.length];
      if (b > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(b, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.036 * scale, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
      }
      this.step = (this.step + 1) % 32;
    }, 258);
  }

  playClick(): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playHit(sport: SportType, paddleId: PaddleId, timing: TimingGrade, shot: ShotType): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    const baseFreq =
      sport === 'badminton'
        ? shot === 'smash'
          ? 960
          : 780
        : shot === 'soft'
          ? 520
          : shot === 'smash'
            ? 740
            : 630;
    const mult = timing === 'perfect' ? 1.15 : timing === 'good' ? 1.0 : 0.88;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = sport === 'badminton' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(baseFreq * mult, now);
    osc.frequency.exponentialRampToValueAtTime(sport === 'badminton' ? 280 : 185, now + 0.065);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);

    if (paddleId === 'frying_pan') {
      const ring = ctx.createOscillator();
      const rg = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(1180, now);
      ring.frequency.exponentialRampToValueAtTime(1110, now + 0.22);
      rg.gain.setValueAtTime(0.1, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      ring.connect(rg);
      rg.connect(ctx.destination);
      ring.start(now);
      ring.stop(now + 0.25);
    } else if (paddleId === 'cat_paw') {
      const meow = ctx.createOscillator();
      const mg = ctx.createGain();
      meow.type = 'sine';
      meow.frequency.setValueAtTime(780, now);
      meow.frequency.linearRampToValueAtTime(1040, now + 0.07);
      meow.frequency.exponentialRampToValueAtTime(640, now + 0.16);
      mg.gain.setValueAtTime(0.07, now);
      mg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      meow.connect(mg);
      mg.connect(ctx.destination);
      meow.start(now);
      meow.stop(now + 0.18);
    } else if (paddleId === 'mech_keyboard') {
      const sw = ctx.createOscillator();
      const sg = ctx.createGain();
      sw.type = 'square';
      sw.frequency.setValueAtTime(2100, now + 0.02);
      sw.frequency.exponentialRampToValueAtTime(900, now + 0.045);
      sg.gain.setValueAtTime(0.06, now + 0.02);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      sw.connect(sg);
      sg.connect(ctx.destination);
      sw.start(now + 0.02);
      sw.stop(now + 0.055);
    }

    if (timing === 'perfect') {
      const sp = ctx.createOscillator();
      const sg = ctx.createGain();
      sp.type = 'sine';
      sp.frequency.setValueAtTime(1318, now + 0.015);
      sp.frequency.exponentialRampToValueAtTime(1760, now + 0.11);
      sg.gain.setValueAtTime(0.075, now + 0.015);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      sp.connect(sg);
      sg.connect(ctx.destination);
      sp.start(now + 0.015);
      sp.stop(now + 0.13);
    }
  }

  playSmash(sport: SportType, paddleId: PaddleId): void {
    this.playHit(sport, paddleId, 'perfect', 'smash');
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(165, now);
    boom.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    bg.gain.setValueAtTime(0.25, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    boom.connect(bg);
    bg.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.25);
  }

  playJump(): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playDive(): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.16);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playBounce(isNet = false): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isNet ? 160 : 410, now);
    osc.frequency.exponentialRampToValueAtTime(isNet ? 70 : 180, now + 0.055);
    gain.gain.setValueAtTime(isNet ? 0.14 : 0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playUltimate(): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.11, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.19);
    });
  }

  playPoint(playerScored: boolean): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = playerScored ? [523.25, 659.25, 783.99] : [392.0, 329.63];
    seq.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.075);
      gain.gain.setValueAtTime(0.11, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.21);
    });
  }

  playVictory(won: boolean): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = won ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392.0, 349.23, 329.63, 261.63];
    seq.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.1);
      gain.gain.setValueAtTime(0.13, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.32);
    });
  }

  playReward(rarity: Rarity): void {
    if (storage.get().sfxMuted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq =
      rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
    seq.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      gain.gain.setValueAtTime(0.12, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.26);
    });
  }
}

export const soundEngine = new SoundEngine();
