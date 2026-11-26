import type { BotDifficulty, MatchMode, SportType, TargetScore } from '../core/GameConfig';
import { storage } from '../core/StorageStore';
import {
  CHARACTERS,
  getCharacterAvatarDataUrl,
  getCharacterById,
  type CharacterId
} from '../data/characters';
import { getVenueById, VENUES, type VenueId } from '../data/venues';
import { soundEngine } from '../audio/SoundEngine';

export interface SetupActions {
  onSelectCharacter: (id: CharacterId) => void;
  onVenueOrModeChanged: () => void;
  onBack: () => void;
  onStartMatch: () => void;
}

export function renderSetupOverlay(container: HTMLElement, actions: SetupActions): void {
  const s = storage.get();
  const activeChar = getCharacterById(s.selectedCharacter);
  const activeVenue = getVenueById(s.selectedVenue);

  const layout = document.createElement('div');
  layout.className = 'setup-layout';

  // 1. Left Card: Pick Your Player (4-col grid matching birdiebash_setup.png)
  const leftCard = document.createElement('div');
  leftCard.className = 'setup-panel';
  leftCard.innerHTML = `<h2 style="margin:0;font-size:22px;">Chọn nhân vật</h2>`;

  const grid = document.createElement('div');
  grid.className = 'char-grid-4';

  CHARACTERS.forEach((c) => {
    const unlocked = s.unlockedCharacters.includes(c.id);
    const active = s.selectedCharacter === c.id;
    const tile = document.createElement('button');
    tile.className = `char-tile ${active ? 'active' : ''} ${!unlocked ? 'locked' : ''}`;

    let statusBadge = '';
    if (active) {
      statusBadge = `<span class="char-tile-check">✓</span>`;
    } else if (!unlocked) {
      const label =
        c.unlockType === 'wins'
          ? `${Math.min(s.matchesWon, c.unlockTarget)}/${c.unlockTarget}`
          : `${c.unlockTarget}🪶`;
      statusBadge = `<span class="char-tile-check" style="width:auto;padding:1px 5px;border-radius:99px;font-size:9px;">🔒 ${label}</span>`;
    }

    tile.innerHTML = `
      ${statusBadge}
      <img src="${getCharacterAvatarDataUrl(c.id)}" alt="${c.name}" />
      <span class="char-tile-name">${c.name}</span>
    `;

    tile.addEventListener('click', () => {
      soundEngine.playClick();
      if (unlocked) {
        storage.selectCharacter(c.id);
        actions.onSelectCharacter(c.id);
      } else if (c.unlockType === 'shop' && s.feathers >= c.unlockTarget) {
        storage.unlockCharacterWithCoins(c.id, c.unlockTarget);
        actions.onSelectCharacter(c.id);
      } else {
        // Preview locked character in center 3D!
        actions.onSelectCharacter(c.id);
      }
    });
    grid.appendChild(tile);
  });
  leftCard.appendChild(grid);

  const unlockedSelected = s.unlockedCharacters.includes(activeChar.id);
  const bio = document.createElement('div');
  bio.className = 'char-bio-box';
  bio.innerHTML = `
    <div style="font-weight:900;font-size:15px;">
      ${activeChar.name} <span class="species-tag">${activeChar.species}</span>
    </div>
    <div style="color:var(--plum-muted);margin:3px 0 6px;font-weight:700;">${activeChar.tagline}</div>
    <div style="font-size:11px;">
      <b>Nội tại (${activeChar.passiveName}):</b> ${activeChar.passiveDesc}<br>
      <b>Ultimate (${activeChar.ultName}):</b> ${activeChar.ultDesc}
    </div>
    ${!unlockedSelected ? `<div style="margin-top:6px;color:var(--pink-dark);font-weight:800;">🔒 ${activeChar.unlockType === 'wins' ? `Thắng ${activeChar.unlockTarget} trận để mở khóa` : `Mở trong Cửa Hàng (${activeChar.unlockTarget} 🪶)`}</div>` : ''}
  `;
  leftCard.appendChild(bio);
  layout.appendChild(leftCard);

  // 2. Right Card: Sport, Mode, Venue, Difficulty, Target Score
  const rightCard = document.createElement('div');
  rightCard.className = 'setup-panel';

  rightCard.innerHTML = `
    <div>
      <div class="card-kicker" style="margin-bottom:6px;">MÔN CHƠI</div>
      <div class="option-row-2">
        <button class="opt-card ${s.selectedSport === 'pickleball' ? 'active' : ''}" data-sport="pickleball">
          <strong>🟡 Pickleball</strong>
          <span>Bóng có nảy</span>
        </button>
        <button class="opt-card ${s.selectedSport === 'badminton' ? 'active' : ''}" data-sport="badminton">
          <strong>🏸 Cầu Lông</strong>
          <span>Không nảy sân</span>
        </button>
      </div>
    </div>

    <div>
      <div class="card-kicker" style="margin-bottom:6px;">CHẾ ĐỘ</div>
      <div class="option-row-2">
        <button class="opt-card ${s.selectedMode === '1v1' ? 'active' : ''}" data-mode="1v1">
          <strong>1v1</strong>
          <span>Đấu với bot</span>
        </button>
        <button class="opt-card ${s.selectedMode === '2v2' ? 'active' : ''}" data-mode="2v2">
          <strong>2v2</strong>
          <span>Cùng đồng đội AI</span>
        </button>
      </div>
    </div>

    <div>
      <div class="card-kicker" style="margin-bottom:6px;">SÂN ĐẤU</div>
      <div class="venue-strip">
        ${VENUES.map(
          (v) => `
          <button class="venue-thumb ${s.selectedVenue === v.id ? 'active' : ''}" data-venue="${v.id}" style="background:${v.thumbGradient}">
            <span style="font-size:18px;">${v.thumbEmoji}</span>
            <span>${v.name}</span>
          </button>
        `
        ).join('')}
      </div>
      <div style="font-size:11px;font-weight:700;color:var(--plum-muted);margin-top:4px;">
        <b>${activeVenue.name}</b> · ${activeVenue.subtitle}
      </div>
    </div>

    <div>
      <div class="card-kicker" style="margin-bottom:6px;">ĐỐI THỦ BOT</div>
      <div class="option-row-3">
        <button class="opt-card ${s.selectedDifficulty === 'rookie' ? 'active' : ''}" data-diff="rookie">
          <strong>Rookie</strong><span>Dễ thở</span>
        </button>
        <button class="opt-card ${s.selectedDifficulty === 'pro' ? 'active' : ''}" data-diff="pro">
          <strong>Pro</strong><span>Chắc tay</span>
        </button>
        <button class="opt-card ${s.selectedDifficulty === 'ace' ? 'active' : ''}" data-diff="ace">
          <strong>Ace</strong><span>Cực gắt</span>
        </button>
      </div>
    </div>

    <div>
      <div class="card-kicker" style="margin-bottom:6px;">ĐIỂM THẮNG</div>
      <div class="option-row-3">
        <button class="opt-card ${s.selectedTargetScore === 7 ? 'active' : ''}" data-score="7">
          <strong>Chạm 7</strong><span>Nhanh</span>
        </button>
        <button class="opt-card ${s.selectedTargetScore === 11 ? 'active' : ''}" data-score="11">
          <strong>Chạm 11</strong><span>Chuẩn</span>
        </button>
        <button class="opt-card ${s.selectedTargetScore === 21 ? 'active' : ''}" data-score="21">
          <strong>Chạm 21</strong><span>Dài</span>
        </button>
      </div>
    </div>

    <div style="display:flex;gap:10px;margin-top:4px;">
      <button class="pill-btn" id="btn-setup-back" style="flex:0.85;">Quay lại <small style="opacity:0.6;">esc</small></button>
      <button class="pill-btn primary" id="btn-setup-start" style="flex:1.35;">Bắt đầu trận</button>
    </div>
  `;

  rightCard.querySelectorAll('[data-sport]').forEach((el) => {
    el.addEventListener('click', () => {
      soundEngine.playClick();
      storage.update({ selectedSport: (el as HTMLElement).dataset.sport as SportType });
      actions.onVenueOrModeChanged();
    });
  });

  rightCard.querySelectorAll('[data-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      soundEngine.playClick();
      storage.update({ selectedMode: (el as HTMLElement).dataset.mode as MatchMode });
      actions.onVenueOrModeChanged();
    });
  });

  rightCard.querySelectorAll('[data-venue]').forEach((el) => {
    el.addEventListener('click', () => {
      soundEngine.playClick();
      storage.update({ selectedVenue: (el as HTMLElement).dataset.venue as VenueId });
      actions.onVenueOrModeChanged();
    });
  });

  rightCard.querySelectorAll('[data-diff]').forEach((el) => {
    el.addEventListener('click', () => {
      soundEngine.playClick();
      storage.update({ selectedDifficulty: (el as HTMLElement).dataset.diff as BotDifficulty });
    });
  });

  rightCard.querySelectorAll('[data-score]').forEach((el) => {
    el.addEventListener('click', () => {
      soundEngine.playClick();
      storage.update({ selectedTargetScore: Number((el as HTMLElement).dataset.score) as TargetScore });
    });
  });

  rightCard.querySelector('#btn-setup-back')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onBack();
  });

  rightCard.querySelector('#btn-setup-start')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onStartMatch();
  });

  layout.appendChild(rightCard);
  container.appendChild(layout);
}

