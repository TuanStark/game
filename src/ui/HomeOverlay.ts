import { DAILY_QUESTS, getRankTier, storage } from '../core/StorageStore';
import { getCharacterAvatarDataUrl } from '../data/characters';
import { getLeaderboard } from '../data/leaderboard';
import { soundEngine } from '../audio/SoundEngine';

export interface HomeActions {
  onPlayVsBot: () => void;
  onPlayOnline: () => void;
  onSelectSportQuick: (sport: 'pickleball' | 'badminton') => void;
  onOpenModal: (modal: 'quests' | 'shop' | 'inventory' | 'howto' | 'settings' | 'leaderboard') => void;
}

export function renderHomeOverlay(
  container: HTMLElement,
  lbTab: 'ranked' | 'wins',
  onChangeLbTab: (tab: 'ranked' | 'wins') => void,
  actions: HomeActions
): void {
  const s = storage.get();
  const unclaimedQuests = DAILY_QUESTS.filter(
    (q) => !s.claimedQuests.includes(q.id) && (s.questProgress[q.id] ?? 0) >= q.target
  ).length;
  const rank = getRankTier(s.rankPoints);

  // 1. Top-Right Circular Toolbar
  const toolbar = document.createElement('div');
  toolbar.className = 'home-toolbar';
  toolbar.innerHTML = `
    <span class="currency-chip" title="Xu Lông Vũ & Đá Quý">
      🪶 ${s.feathers} &nbsp;•&nbsp; 💎 ${s.gems} &nbsp;•&nbsp; 🎟️ ${s.tickets}
    </span>
    <button class="circle-btn" id="btn-quests" title="Nhiệm vụ ngày">
      🔥 ${unclaimedQuests > 0 ? `<span class="badge-dot">${unclaimedQuests}</span>` : ''}
    </button>
    <button class="circle-btn" id="btn-shop" title="Cửa hàng & Gacha">🛒</button>
    <button class="circle-btn" id="btn-inv" title="Kho đồ">🎒</button>
    <button class="circle-btn" id="btn-sound" title="Âm thanh">${s.sfxMuted ? '🔇' : '🔊'}</button>
    <button class="pill-btn" id="btn-profile-rank" style="padding:8px 14px;font-size:13px;">
      ${rank.icon} ${rank.name}
    </button>
  `;
  container.appendChild(toolbar);

  toolbar.querySelector('#btn-quests')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onOpenModal('quests');
  });
  toolbar.querySelector('#btn-shop')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onOpenModal('shop');
  });
  toolbar.querySelector('#btn-inv')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onOpenModal('inventory');
  });
  toolbar.querySelector('#btn-sound')?.addEventListener('click', () => {
    storage.update({ sfxMuted: !s.sfxMuted, bgmMuted: !s.bgmMuted });
    soundEngine.playClick();
  });
  toolbar.querySelector('#btn-profile-rank')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onOpenModal('leaderboard');
  });

  // 2. Left Hero Column (Logo + Pill Stack matching Birdie Bash)
  const left = document.createElement('div');
  left.className = 'home-left';
  left.innerHTML = `
    <div class="sticker-logo">
      <span class="sticker-word-top">Pickle</span>
      <span class="sticker-word-bot">Pop!</span>
    </div>
    <div class="subtitle-pill">Pickleball dễ thương. Đôi công cực cháy.</div>
    <button class="pill-btn primary" id="btn-play-bot" style="padding:14px 22px;font-size:16px;">
      Đấu với Bot
    </button>
    <button class="pill-btn" id="btn-play-online">
      🌐 Đấu Online (Người vs Người)
    </button>
    <div class="home-grid-2">
      <div class="tag-btn-wrap">
        <span class="float-tag">OPEN NOW</span>
        <button class="pill-btn" id="btn-sport-pickle" style="width:100%;">Pickleball</button>
      </div>
      <div class="tag-btn-wrap">
        <span class="float-tag mint">MỚI</span>
        <button class="pill-btn" id="btn-sport-badminton" style="width:100%;">Cầu Lông</button>
      </div>
    </div>
    <div class="home-grid-2">
      <button class="pill-btn" id="btn-howto">Hướng dẫn</button>
      <button class="pill-btn" id="btn-settings">Cài đặt</button>
    </div>
  `;
  container.appendChild(left);

  left.querySelector('#btn-play-bot')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onPlayVsBot();
  });
  left.querySelector('#btn-play-online')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onPlayOnline();
  });
  left.querySelector('#btn-sport-pickle')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onSelectSportQuick('pickleball');
  });
  left.querySelector('#btn-sport-badminton')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onSelectSportQuick('badminton');
  });
  left.querySelector('#btn-howto')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onOpenModal('howto');
  });
  left.querySelector('#btn-settings')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onOpenModal('settings');
  });

  // 3. Right Top Players Leaderboard Card
  const right = document.createElement('div');
  right.className = 'home-right';

  const entries = getLeaderboard(
    lbTab,
    s.playerName,
    s.selectedCharacter,
    s.rankPoints,
    s.matchesWon
  );
  const top3 = entries.slice(0, 3);
  const myRankIdx = entries.findIndex((e) => e.isPlayer) + 1;

  const rowsHtml = top3
    .map((e, i) => {
      const val = lbTab === 'ranked' ? `${e.rankPoints}` : `${e.wins}W`;
      return `
      <div class="lb-row ${i === 0 ? 'top1' : ''}">
        <span class="lb-medal m${i + 1}">${i + 1}</span>
        <img class="lb-avatar" src="${getCharacterAvatarDataUrl(e.characterId)}" alt="${e.name}" />
        <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${e.name}</span>
        <span style="font-size:12px;color:#d93c78;">${val}</span>
      </div>
    `;
    })
    .join('');

  right.innerHTML = `
    <div class="glass-card">
      <div class="card-header-row">
        <span class="card-kicker">TOP PLAYERS</span>
        <button id="btn-lb-all" style="border:none;background:none;color:var(--pink-dark);font-weight:800;font-size:12px;cursor:pointer;text-decoration:underline;">
          Xem tất cả
        </button>
      </div>
      <div class="seg-tabs">
        <button class="seg-tab ${lbTab === 'ranked' ? 'active' : ''}" id="tab-lb-ranked">Ranked</button>
        <button class="seg-tab ${lbTab === 'wins' ? 'active' : ''}" id="tab-lb-wins">Số trận thắng</button>
      </div>
      <div>${rowsHtml}</div>
      <div style="font-size:11px;color:var(--plum-muted);margin-top:6px;text-align:center;font-weight:700;">
        Hạng của bạn: <b>#${myRankIdx}</b> (${s.rankPoints} điểm · ${s.matchesWon} thắng)
      </div>
    </div>
    <div class="glass-card" style="padding:11px 14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;">
        <span>🎁 Chuỗi thắng hiện tại</span>
        <span style="color:var(--pink-dark);">${s.winStreak} trận</span>
      </div>
      <div style="height:8px;background:#f1e8ee;border-radius:99px;overflow:hidden;margin-top:6px;">
        <div style="height:100%;width:${Math.min(100, s.matchesWon * 20)}%;background:linear-gradient(90deg,#fb923c,#f45c96);"></div>
      </div>
      <div style="font-size:11px;color:var(--plum-muted);margin-top:4px;font-weight:700;">
        Thắng 1, 3, 5 trận để mở khóa thêm thú cưng mới!
      </div>
    </div>
  `;
  container.appendChild(right);

  right.querySelector('#tab-lb-ranked')?.addEventListener('click', () => {
    soundEngine.playClick();
    onChangeLbTab('ranked');
  });
  right.querySelector('#tab-lb-wins')?.addEventListener('click', () => {
    soundEngine.playClick();
    onChangeLbTab('wins');
  });
  right.querySelector('#btn-lb-all')?.addEventListener('click', () => {
    soundEngine.playClick();
    actions.onOpenModal('leaderboard');
  });
}

