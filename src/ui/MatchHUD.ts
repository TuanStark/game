import { eventBus } from '../core/EventBus';
import { storage } from '../core/StorageStore';
import { getCharacterAvatarDataUrl } from '../data/characters';
import { EMOTES, type EmoteId } from '../data/gear';
import type { MatchController } from '../engine/MatchController';
import type { MatchSnapshot } from '../engine/types';

export class MatchHUD {
  private container: HTMLElement;
  private match: MatchController;
  private onPauseClick: () => void;

  private pScoreEl!: HTMLElement;
  private oScoreEl!: HTMLElement;
  private pServeDot!: HTMLElement;
  private oServeDot!: HTMLElement;
  private clockEl!: HTMLElement;
  private promptEl!: HTMLElement;
  private ultBtn!: HTMLButtonElement;
  private fxLayer!: HTMLElement;
  private emotePopover!: HTMLElement;
  private emoteOpen = false;

  private unsubs: (() => void)[] = [];

  constructor(container: HTMLElement, match: MatchController, onPauseClick: () => void) {
    this.container = container;
    this.match = match;
    this.onPauseClick = onPauseClick;
    this.mount();
  }

  private mount(): void {
    const s = storage.get();
    this.container.innerHTML = `
      <div class="hud-top-left">
        <button class="circle-btn" id="hud-pause" title="Tạm dừng">⏸</button>
      </div>

      <div class="hud-top-center">
        <div class="score-pill">
          <div class="score-side">
            <img id="hud-p-img" src="${getCharacterAvatarDataUrl(s.selectedCharacter)}" alt="Bạn" />
            <span id="hud-p-name">Bạn</span>
            <span class="serve-dot" id="hud-p-dot"></span>
          </div>
          <div class="score-digits">
            <span id="hud-p-score">0</span> &nbsp;|&nbsp; <span id="hud-o-score">0</span>
          </div>
          <div class="score-side">
            <span class="serve-dot" id="hud-o-dot" style="display:none;"></span>
            <span id="hud-o-name">Bot</span>
            <img id="hud-o-img" src="${getCharacterAvatarDataUrl('mochi')}" alt="Bot" />
          </div>
        </div>
        <div class="prompt-pill" id="hud-prompt">Lượt bạn giao bóng · A sâu · S ngắn · ←/→ ngắm</div>
      </div>

      <div class="hud-top-right">
        <button class="circle-btn" id="hud-emote-btn" title="Biểu cảm">😊</button>
        <div class="clock-pill" id="hud-clock">⏱ 25s</div>
      </div>

      <div class="emote-popover" id="hud-emote-popover" style="display:none;">
        ${EMOTES.map(
          (em) => `<button class="circle-btn" style="width:38px;height:38px;font-size:18px;" data-emote="${em.id}">${em.emoji}</button>`
        ).join('')}
      </div>

      <div class="controls-bar">
        <span>Di chuyển <span class="key-cap">←↑↓→</span></span>
        <span>Lob <span class="key-cap">A</span></span>
        <span>Soft <span class="key-cap">S</span></span>
        <span>Hard <span class="key-cap">D</span></span>
        <span>Nhảy <span class="key-cap">Space</span></span>
        <span>Bay <span class="key-cap">F</span></span>
        <span>Ult <span class="key-cap">Q</span></span>
        <span>Emote <span class="key-cap">1–6</span></span>
      </div>

      <button class="ult-hud-btn" id="hud-ult-btn">⚡ 0%</button>
      <div class="fx-overlay" id="hud-fx"></div>
    `;

    this.pScoreEl = this.container.querySelector('#hud-p-score')!;
    this.oScoreEl = this.container.querySelector('#hud-o-score')!;
    this.pServeDot = this.container.querySelector('#hud-p-dot')!;
    this.oServeDot = this.container.querySelector('#hud-o-dot')!;
    this.clockEl = this.container.querySelector('#hud-clock')!;
    this.promptEl = this.container.querySelector('#hud-prompt')!;
    this.ultBtn = this.container.querySelector('#hud-ult-btn') as HTMLButtonElement;
    this.fxLayer = this.container.querySelector('#hud-fx')!;
    this.emotePopover = this.container.querySelector('#hud-emote-popover')!;

    this.container.querySelector('#hud-pause')?.addEventListener('click', () => {
      this.match.setPaused(true);
      this.onPauseClick();
    });

    this.container.querySelector('#hud-emote-btn')?.addEventListener('click', () => {
      this.emoteOpen = !this.emoteOpen;
      this.emotePopover.style.display = this.emoteOpen ? 'grid' : 'none';
    });

    this.emotePopover.querySelectorAll('[data-emote]').forEach((b) => {
      b.addEventListener('click', () => {
        const eid = (b as HTMLElement).dataset.emote as EmoteId;
        this.match.sendEmote('player', eid);
        this.emoteOpen = false;
        this.emotePopover.style.display = 'none';
      });
    });

    this.ultBtn.addEventListener('click', () => {
      this.match.activatePlayerUltimate();
    });

    if (s.showTouchControls) {
      this.mountTouchControls();
    }

    this.unsubs.push(
      eventBus.on('match:snapshot', (snap) => this.update(snap)),
      eventBus.on('match:callout', ({ text, color, screenX, screenY }) => {
        const el = document.createElement('div');
        el.className = 'callout-txt';
        el.style.left = `${screenX}px`;
        el.style.top = `${screenY}px`;
        el.style.color = color;
        el.textContent = text;
        this.fxLayer.appendChild(el);
        setTimeout(() => el.remove(), 920);
      }),
      eventBus.on('match:emote', ({ emoteId, screenX, screenY }) => {
        const em = EMOTES.find((e) => e.id === emoteId) ?? EMOTES[0];
        const el = document.createElement('div');
        el.className = 'emote-pop';
        el.style.left = `${Math.max(70, Math.min(this.container.clientWidth - 70, screenX))}px`;
        el.style.top = `${Math.max(85, screenY)}px`;
        el.textContent = `${em.emoji} ${em.text}`;
        this.fxLayer.appendChild(el);
        setTimeout(() => el.remove(), 1700);
      })
    );
  }

  private mountTouchControls(): void {
    const input = this.match.getInputController();
    if (!input) return;

    const pad = document.createElement('div');
    pad.className = 'touch-pad';
    const knob = document.createElement('div');
    knob.className = 'touch-knob';
    pad.appendChild(knob);
    this.container.appendChild(pad);

    let pid: number | null = null;
    let ox = 0;
    let oy = 0;

    pad.addEventListener('pointerdown', (e) => {
      pid = e.pointerId;
      const rect = pad.getBoundingClientRect();
      ox = rect.left + rect.width / 2;
      oy = rect.top + rect.height / 2;
      pad.setPointerCapture(pid);
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const dx = e.clientX - ox;
      const dy = e.clientY - oy;
      const maxR = 40;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(dy, dx);
      const kx = dist > 2 ? (Math.cos(ang) * clamped) / maxR : 0;
      const kz = dist > 2 ? (Math.sin(ang) * clamped) / maxR : 0;
      knob.style.transform = `translate(${kx * 28}px, ${kz * 28}px)`;
      input.setTouchMove(kx, kz);
    });
    const endJoy = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      pid = null;
      knob.style.transform = '';
      input.setTouchMove(0, 0);
    };
    pad.addEventListener('pointerup', endJoy);
    pad.addEventListener('pointercancel', endJoy);

    const actions = document.createElement('div');
    actions.className = 'touch-actions';
    actions.innerHTML = `
      <button class="t-btn" data-act="lob">Lob</button>
      <button class="t-btn" data-act="soft">Soft</button>
      <button class="t-btn pink" data-act="hard">Hard</button>
      <button class="t-btn" data-act="jump">Nhảy</button>
      <button class="t-btn" data-act="dive">Bay</button>
      <button class="t-btn pink" data-act="ult">Ult</button>
    `;
    actions.querySelectorAll('.t-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const act = (b as HTMLElement).dataset.act;
        if (act === 'lob' || act === 'soft' || act === 'hard') {
          input.triggerTouchShot(act);
        } else if (act === 'jump') {
          window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
        } else if (act === 'dive') {
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
        } else if (act === 'ult') {
          this.match.activatePlayerUltimate();
        }
      });
    });
    this.container.appendChild(actions);
  }

  private update(snap: MatchSnapshot): void {
    const pNameEl = this.container.querySelector('#hud-p-name');
    const oNameEl = this.container.querySelector('#hud-o-name');
    const oImg = this.container.querySelector('#hud-o-img') as HTMLImageElement | null;
    if (pNameEl) pNameEl.textContent = snap.playerName;
    if (oNameEl) oNameEl.textContent = snap.opponentName;
    if (oImg) oImg.src = getCharacterAvatarDataUrl(snap.opponentChar);

    this.pScoreEl.textContent = String(snap.playerScore);
    this.oScoreEl.textContent = String(snap.opponentScore);
    this.pServeDot.style.display = snap.server === 'player' ? 'inline-block' : 'none';
    this.oServeDot.style.display = snap.server === 'opponent' ? 'inline-block' : 'none';
    this.clockEl.textContent = `⏱ ${snap.serveClock}s`;

    this.ultBtn.textContent = snap.ultCharge >= 100 ? '⚡ SẴN SÀNG (Q)' : `⚡ ${snap.ultCharge}%`;
    this.ultBtn.classList.toggle('ready', snap.ultCharge >= 100 || Boolean(snap.ultActiveLabel));

    const windTxt =
      Math.abs(snap.windX) > 0.1
        ? ` · Gió ${snap.windX > 0 ? '→' : '←'} ${Math.abs(snap.windX).toFixed(1)}`
        : '';

    if (snap.statusBanner) {
      this.promptEl.style.display = 'block';
      this.promptEl.textContent = `${snap.statusBanner}${windTxt}`;
    } else if (snap.doubleBounceLocked) {
      this.promptEl.style.display = 'block';
      this.promptEl.textContent = `🛡️ Luật 2 lần nảy (${snap.rallyHits}/2)${windTxt}`;
    } else if (snap.playerInKitchen) {
      this.promptEl.style.display = 'block';
      this.promptEl.textContent = `🍳 Trong vùng Kitchen (không đập Volley)${windTxt}`;
    } else if (snap.ultActiveLabel) {
      this.promptEl.style.display = 'block';
      this.promptEl.textContent = `⚡ ${snap.ultActiveLabel}${windTxt}`;
    } else if (windTxt) {
      this.promptEl.style.display = 'block';
      this.promptEl.textContent = `💨 ${windTxt.slice(3)}`;
    } else {
      this.promptEl.style.display = 'none';
    }
  }

  dispose(): void {
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }
}

