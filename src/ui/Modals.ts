import { DAILY_QUESTS, getRankTier, storage } from '../core/StorageStore';
import { CHARACTERS, getCharacterAvatarDataUrl, getCharacterById } from '../data/characters';
import {
  ACCESSORIES,
  BALL_SKINS,
  PADDLES,
  RARITY_COLORS,
  RARITY_LABELS,
  TRAILS,
  type AccessoryId,
  type BallSkinId,
  type PaddleId,
  type Rarity,
  type TrailId
} from '../data/gear';
import { getLeaderboard } from '../data/leaderboard';
import type { MatchStats } from '../engine/types';
import { soundEngine } from '../audio/SoundEngine';

export function showQuestsModal(root: HTMLElement, onClose: () => void): void {
  const render = () => {
    const s = storage.get();
    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="card-header-row" style="margin:0;">
            <h2 style="margin:0;">🔥 Nhiệm Vụ Hằng Ngày</h2>
            <button class="circle-btn" id="m-close" style="width:36px;height:36px;">✕</button>
          </div>
          ${DAILY_QUESTS.map((q) => {
            const prog = Math.min(q.target, s.questProgress[q.id] ?? 0);
            const claimed = s.claimedQuests.includes(q.id);
            const ready = prog >= q.target && !claimed;
            return `
              <div class="list-item">
                <div>
                  <div style="font-weight:800;font-size:14px;">${q.title} (${prog}/${q.target})</div>
                  <div style="font-size:12px;color:var(--plum-muted);font-weight:700;">
                    Thưởng: +${q.rewardCoins} 🪶 ${q.rewardTickets ? `• +${q.rewardTickets} 🎟️` : ''}
                  </div>
                </div>
                <button class="pill-btn ${ready ? 'primary' : ''}" data-q="${q.id}" ${!ready ? 'disabled' : ''} style="padding:8px 14px;font-size:12px;">
                  ${claimed ? 'Đã nhận' : ready ? 'Nhận' : 'Chưa xong'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
    root.querySelector('#m-close')?.addEventListener('click', onClose);
    root.querySelectorAll('[data-q]').forEach((b) => {
      b.addEventListener('click', () => {
        const qid = (b as HTMLElement).dataset.q as (typeof DAILY_QUESTS)[number]['id'];
        if (storage.claimQuest(qid)) {
          soundEngine.playReward('rare');
          render();
        }
      });
    });
  };
  render();
}

export function showShopModal(root: HTMLElement, onClose: () => void): void {
  let lastPullMsg = '';
  const render = () => {
    const s = storage.get();
    const shopChars = CHARACTERS.filter((c) => !s.unlockedCharacters.includes(c.id));

    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="card-header-row" style="margin:0;">
            <h2 style="margin:0;">🛒 Cửa Hàng &amp; Hộp Quà Pickle</h2>
            <button class="circle-btn" id="m-close" style="width:36px;height:36px;">✕</button>
          </div>

          <div style="background:linear-gradient(135deg,#ff74aa,#f45c96);color:#fff;border-radius:20px;padding:16px;text-align:center;">
            <div style="font-size:32px;">🎁</div>
            <div style="font-weight:900;font-size:17px;">Máy Gacha Hộp Quà Pickle</div>
            <div style="font-size:12px;opacity:0.92;margin:4px 0 10px;">
              Bảo hiểm Sử Thi+: ${s.pityCounter}/5 lượt · Đồ trùng tự đổi thành 🪶 Xu!
            </div>
            ${lastPullMsg ? `<div style="background:rgba(255,255,255,0.22);border-radius:12px;padding:7px;margin-bottom:10px;font-weight:800;font-size:13px;">${lastPullMsg}</div>` : ''}
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button class="pill-btn" id="gacha-ticket" ${s.tickets < 1 ? 'disabled' : ''} style="padding:8px 14px;font-size:12px;">Quay 1 🎟️</button>
              <button class="pill-btn" id="gacha-feathers" ${s.feathers < 200 ? 'disabled' : ''} style="padding:8px 14px;font-size:12px;">Quay 200 🪶</button>
              <button class="pill-btn" id="gacha-free" style="padding:8px 14px;font-size:12px;">📺 +1 🎟️ Miễn phí</button>
            </div>
          </div>

          <div class="card-kicker">NHÂN VẬT &amp; VẬT PHẨM ĐẶC BIỆT</div>
          ${shopChars
            .filter((c) => c.unlockType === 'shop')
            .map(
              (c) => `
            <div class="list-item">
              <div style="display:flex;align-items:center;gap:10px;">
                <img src="${getCharacterAvatarDataUrl(c.id)}" style="width:38px;height:38px;border-radius:50%;" />
                <div>
                  <div style="font-weight:800;">${c.name} (${c.species})</div>
                  <div style="font-size:11px;color:var(--plum-muted);">${c.tagline}</div>
                </div>
              </div>
              <button class="pill-btn primary" data-buy-char="${c.id}" ${s.feathers < c.unlockTarget ? 'disabled' : ''} style="padding:7px 12px;font-size:12px;">
                ${c.unlockTarget} 🪶
              </button>
            </div>
          `
            )
            .join('')}

          ${PADDLES.filter((p) => !s.unlockedPaddles.includes(p.id))
            .map(
              (p) => `
            <div class="list-item">
              <div>
                <div style="font-weight:800;">🏓 ${p.name} <span style="font-size:10px;background:${RARITY_COLORS[p.rarity]};padding:1px 6px;border-radius:99px;">${RARITY_LABELS[p.rarity]}</span></div>
                <div style="font-size:11px;color:var(--plum-muted);">${p.perkLabel} — ${p.perkDesc}</div>
              </div>
              <button class="pill-btn primary" data-buy-gear="paddle:${p.id}:${p.costFeathers}" ${s.feathers < p.costFeathers ? 'disabled' : ''} style="padding:7px 12px;font-size:12px;">
                ${p.costFeathers} 🪶
              </button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    root.querySelector('#m-close')?.addEventListener('click', onClose);
    root.querySelector('#gacha-free')?.addEventListener('click', () => {
      storage.grantTicket();
      soundEngine.playReward('rare');
      render();
    });

    const doGacha = (mode: 'ticket' | 'feathers') => {
      if (!storage.consumeGachaCost(mode)) return;
      const cur = storage.get();
      const locked = [
        ...PADDLES.filter((p) => !cur.unlockedPaddles.includes(p.id)).map((p) => ({
          cat: 'paddle' as const,
          id: p.id,
          name: p.name,
          rarity: p.rarity
        })),
        ...BALL_SKINS.filter((b) => !cur.unlockedBalls.includes(b.id)).map((b) => ({
          cat: 'ball' as const,
          id: b.id,
          name: b.name,
          rarity: b.rarity
        })),
        ...TRAILS.filter((t) => !cur.unlockedTrails.includes(t.id)).map((t) => ({
          cat: 'trail' as const,
          id: t.id,
          name: t.name,
          rarity: t.rarity
        })),
        ...ACCESSORIES.filter((a) => !cur.unlockedAccessories.includes(a.id)).map((a) => ({
          cat: 'accessory' as const,
          id: a.id,
          name: a.name,
          rarity: a.rarity
        }))
      ];
      if (locked.length === 0) {
        storage.update({ feathers: cur.feathers + 150 });
        lastPullMsg = '🎉 Đã mở khóa hết đồ! Hoàn trả +150 🪶!';
        soundEngine.playReward('legendary');
      } else {
        const pick = locked[Math.floor(Math.random() * locked.length)];
        if (pick.cat === 'paddle') storage.update({ unlockedPaddles: [...cur.unlockedPaddles, pick.id as PaddleId], selectedPaddle: pick.id as PaddleId });
        else if (pick.cat === 'ball') storage.update({ unlockedBalls: [...cur.unlockedBalls, pick.id as BallSkinId], selectedBall: pick.id as BallSkinId });
        else if (pick.cat === 'trail') storage.update({ unlockedTrails: [...cur.unlockedTrails, pick.id as TrailId], selectedTrail: pick.id as TrailId });
        else storage.update({ unlockedAccessories: [...cur.unlockedAccessories, pick.id as AccessoryId], selectedAccessory: pick.id as AccessoryId });

        if (pick.rarity === 'epic' || pick.rarity === 'legendary') storage.update({ pityCounter: 0 });
        lastPullMsg = `✨ Nhận được: <b>${pick.name}</b> (${RARITY_LABELS[pick.rarity as Rarity]})!`;
        soundEngine.playReward(pick.rarity as Rarity);
      }
      render();
    };

    root.querySelector('#gacha-ticket')?.addEventListener('click', () => doGacha('ticket'));
    root.querySelector('#gacha-feathers')?.addEventListener('click', () => doGacha('feathers'));

    root.querySelectorAll('[data-buy-char]').forEach((b) => {
      b.addEventListener('click', () => {
        const cid = (b as HTMLElement).dataset.buyChar as (typeof CHARACTERS)[number]['id'];
        const cdef = getCharacterById(cid);
        if (storage.unlockCharacterWithCoins(cid, cdef.unlockTarget)) {
          soundEngine.playReward('epic');
          render();
        }
      });
    });

    root.querySelectorAll('[data-buy-gear]').forEach((b) => {
      b.addEventListener('click', () => {
        const [cat, id, costStr] = (b as HTMLElement).dataset.buyGear!.split(':');
        if (storage.unlockGear(cat as 'paddle', id, Number(costStr))) {
          soundEngine.playReward('epic');
          render();
        }
      });
    });
  };
  render();
}

export function showInventoryModal(root: HTMLElement, onClose: () => void): void {
  let tab: 'paddle' | 'ball' | 'trail' | 'acc' = 'paddle';
  const render = () => {
    const s = storage.get();
    let listHtml = '';

    if (tab === 'paddle') {
      listHtml = PADDLES.map((p) => {
        const own = s.unlockedPaddles.includes(p.id);
        const eq = s.selectedPaddle === p.id;
        return `
          <div class="list-item">
            <div>
              <div style="font-weight:800;">🏓 ${p.name}</div>
              <div style="font-size:11px;color:var(--plum-muted);">${p.perkLabel} · ${p.perkDesc}</div>
            </div>
            ${own ? `<button class="pill-btn ${eq ? 'primary' : ''}" data-eq="paddle:${p.id}" ${eq ? 'disabled' : ''} style="padding:7px 13px;font-size:12px;">${eq ? 'Đang dùng' : 'Chọn'}</button>` : `<button class="pill-btn" data-craft="paddle:${p.id}:${p.costFeathers}" ${s.feathers < p.costFeathers ? 'disabled' : ''} style="padding:7px 12px;font-size:12px;">${p.costFeathers} 🪶</button>`}
          </div>`;
      }).join('');
    } else if (tab === 'ball') {
      listHtml = BALL_SKINS.map((b) => {
        const own = s.unlockedBalls.includes(b.id);
        const eq = s.selectedBall === b.id;
        return `
          <div class="list-item">
            <div>
              <div style="font-weight:800;">🟡 ${b.name}</div>
              <div style="font-size:11px;color:var(--plum-muted);">${b.desc}</div>
            </div>
            ${own ? `<button class="pill-btn ${eq ? 'primary' : ''}" data-eq="ball:${b.id}" ${eq ? 'disabled' : ''} style="padding:7px 13px;font-size:12px;">${eq ? 'Đang dùng' : 'Chọn'}</button>` : `<button class="pill-btn" data-craft="ball:${b.id}:${b.costFeathers}" ${s.feathers < b.costFeathers ? 'disabled' : ''} style="padding:7px 12px;font-size:12px;">${b.costFeathers} 🪶</button>`}
          </div>`;
      }).join('');
    } else if (tab === 'trail') {
      listHtml = TRAILS.map((t) => {
        const own = s.unlockedTrails.includes(t.id);
        const eq = s.selectedTrail === t.id;
        return `
          <div class="list-item">
            <div>
              <div style="font-weight:800;">✨ ${t.name}</div>
              <div style="font-size:11px;color:var(--plum-muted);">${t.desc}</div>
            </div>
            ${own ? `<button class="pill-btn ${eq ? 'primary' : ''}" data-eq="trail:${t.id}" ${eq ? 'disabled' : ''} style="padding:7px 13px;font-size:12px;">${eq ? 'Đang dùng' : 'Chọn'}</button>` : `<button class="pill-btn" data-craft="trail:${t.id}:${t.costFeathers}" ${s.feathers < t.costFeathers ? 'disabled' : ''} style="padding:7px 12px;font-size:12px;">${t.costFeathers} 🪶</button>`}
          </div>`;
      }).join('');
    } else {
      listHtml = ACCESSORIES.map((a) => {
        const own = s.unlockedAccessories.includes(a.id);
        const eq = s.selectedAccessory === a.id;
        return `
          <div class="list-item">
            <div>
              <div style="font-weight:800;">👑 ${a.name}</div>
              <div style="font-size:11px;color:var(--plum-muted);">${a.desc}</div>
            </div>
            ${own ? `<button class="pill-btn ${eq ? 'primary' : ''}" data-eq="acc:${a.id}" ${eq ? 'disabled' : ''} style="padding:7px 13px;font-size:12px;">${eq ? 'Đang đeo' : 'Đeo'}</button>` : `<button class="pill-btn" data-craft="accessory:${a.id}:${a.costFeathers}" ${s.feathers < a.costFeathers ? 'disabled' : ''} style="padding:7px 12px;font-size:12px;">${a.costFeathers} 🪶</button>`}
          </div>`;
      }).join('');
    }

    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="card-header-row" style="margin:0;">
            <h2 style="margin:0;">🎒 Kho Đồ (${s.feathers} 🪶)</h2>
            <button class="circle-btn" id="m-close" style="width:36px;height:36px;">✕</button>
          </div>
          <div class="seg-tabs" style="grid-template-columns:repeat(4,1fr);">
            <button class="seg-tab ${tab === 'paddle' ? 'active' : ''}" data-t="paddle">Vợt</button>
            <button class="seg-tab ${tab === 'ball' ? 'active' : ''}" data-t="ball">Bóng</button>
            <button class="seg-tab ${tab === 'trail' ? 'active' : ''}" data-t="trail">Vệt</button>
            <button class="seg-tab ${tab === 'acc' ? 'active' : ''}" data-t="acc">Phụ kiện</button>
          </div>
          ${listHtml}
        </div>
      </div>
    `;
    root.querySelector('#m-close')?.addEventListener('click', onClose);
    root.querySelectorAll('[data-t]').forEach((b) => {
      b.addEventListener('click', () => {
        soundEngine.playClick();
        tab = (b as HTMLElement).dataset.t as typeof tab;
        render();
      });
    });
    root.querySelectorAll('[data-eq]').forEach((b) => {
      b.addEventListener('click', () => {
        const [kind, id] = (b as HTMLElement).dataset.eq!.split(':');
        if (kind === 'paddle') storage.equipPaddle(id as PaddleId);
        else if (kind === 'ball') storage.equipBall(id as BallSkinId);
        else if (kind === 'trail') storage.equipTrail(id as TrailId);
        else storage.equipAccessory(id as AccessoryId);
        soundEngine.playClick();
        render();
      });
    });
    root.querySelectorAll('[data-craft]').forEach((b) => {
      b.addEventListener('click', () => {
        const [kind, id, cost] = (b as HTMLElement).dataset.craft!.split(':');
        if (storage.unlockGear(kind as 'paddle', id, Number(cost))) {
          soundEngine.playReward('rare');
          render();
        }
      });
    });
  };
  render();
}

export function showHowToPlayModal(root: HTMLElement, onClose: () => void): void {
  root.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box">
        <div class="card-header-row" style="margin:0;">
          <h2 style="margin:0;">📖 Hướng Dẫn Chơi</h2>
          <button class="circle-btn" id="m-close" style="width:36px;height:36px;">✕</button>
        </div>
        <div class="list-item" style="display:block;">
          <b>🎮 Điều khiển bàn phím (PC):</b><br>
          • <b>← ↑ ↓ →</b>: Di chuyển (giữ phím hướng khi đánh để chọn góc sân)<br>
          • <b>A</b> (Lob / Clear): Đánh bổng sâu cuối sân (Giao bóng sâu)<br>
          • <b>S</b> (Soft / Dink): Bỏ nhỏ sát lưới (Giao bóng ngắn)<br>
          • <b>D</b> (Hard / Smash): Đánh thẳng uy lực hoặc Đập bóng khi bóng cao<br>
          • <b>Space</b>: Nhảy lên đập Jump Smash hoặc Split Step lúc đối thủ chạm bóng<br>
          • <b>F</b>: Bay người (Dive) cứu bóng xa • <b>Q</b>: Bật kỹ năng Ultimate • <b>1–6</b>: Emote
        </div>
        <div class="list-item" style="display:block;">
          <b>🟡 Luật Pickleball &amp; Cầu Lông:</b><br>
          • <b>Pickleball:</b> Áp dụng <b>Luật 2 lần nảy</b> (2 lượt đầu mỗi pha bóng phải để nảy 1 lần) và không đập Volley khi đứng trong vùng <b>Kitchen</b>.<br>
          • <b>Cầu Lông:</b> Không nảy sân, lưới cao hơn, chạm đất là kết thúc pha cầu.
        </div>
        <button class="pill-btn primary" id="m-ok">Đã hiểu!</button>
      </div>
    </div>
  `;
  root.querySelector('#m-close')?.addEventListener('click', onClose);
  root.querySelector('#m-ok')?.addEventListener('click', onClose);
}

export function showSettingsModal(root: HTMLElement, onClose: () => void): void {
  const render = () => {
    const s = storage.get();
    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="card-header-row" style="margin:0;">
            <h2 style="margin:0;">⚙️ Cài Đặt</h2>
            <button class="circle-btn" id="m-close" style="width:36px;height:36px;">✕</button>
          </div>
          <div class="list-item">
            <span style="font-weight:800;">Tên hiển thị</span>
            <input id="set-name" value="${s.playerName}" maxlength="14" style="border:1.5px solid #cbd5e1;border-radius:10px;padding:6px 10px;font-weight:800;width:140px;" />
          </div>
          <div class="list-item">
            <span style="font-weight:800;">Hiệu ứng âm thanh (SFX)</span>
            <button class="pill-btn ${!s.sfxMuted ? 'primary' : ''}" id="set-sfx" style="padding:7px 14px;font-size:12px;">${s.sfxMuted ? 'Tắt' : 'Bật'}</button>
          </div>
          <div class="list-item">
            <span style="font-weight:800;">Nhạc nền (BGM)</span>
            <button class="pill-btn ${!s.bgmMuted ? 'primary' : ''}" id="set-bgm" style="padding:7px 14px;font-size:12px;">${s.bgmMuted ? 'Tắt' : 'Bật'}</button>
          </div>
          <div class="list-item">
            <span style="font-weight:800;">Tự chạy đón bóng (Auto-Assist)</span>
            <button class="pill-btn ${s.autoAssistMove ? 'primary' : ''}" id="set-assist" style="padding:7px 14px;font-size:12px;">${s.autoAssistMove ? 'Bật' : 'Tắt'}</button>
          </div>
          <div class="list-item">
            <span style="font-weight:800;">Nút cảm ứng trên màn hình</span>
            <button class="pill-btn ${s.showTouchControls ? 'primary' : ''}" id="set-touch" style="padding:7px 14px;font-size:12px;">${s.showTouchControls ? 'Hiện' : 'Ẩn'}</button>
          </div>
        </div>
      </div>
    `;
    root.querySelector('#m-close')?.addEventListener('click', onClose);
    (root.querySelector('#set-name') as HTMLInputElement).addEventListener('change', (e) => {
      storage.update({ playerName: (e.target as HTMLInputElement).value.trim() || 'Bạn' });
    });
    root.querySelector('#set-sfx')?.addEventListener('click', () => {
      storage.update({ sfxMuted: !s.sfxMuted });
      render();
    });
    root.querySelector('#set-bgm')?.addEventListener('click', () => {
      storage.update({ bgmMuted: !s.bgmMuted });
      render();
    });
    root.querySelector('#set-assist')?.addEventListener('click', () => {
      storage.update({ autoAssistMove: !s.autoAssistMove });
      render();
    });
    root.querySelector('#set-touch')?.addEventListener('click', () => {
      storage.update({ showTouchControls: !s.showTouchControls });
      render();
    });
  };
  render();
}

export function showLeaderboardModal(root: HTMLElement, onClose: () => void): void {
  let tab: 'ranked' | 'wins' = 'ranked';
  const render = () => {
    const s = storage.get();
    const list = getLeaderboard(tab, s.playerName, s.selectedCharacter, s.rankPoints, s.matchesWon);
    const rank = getRankTier(s.rankPoints);
    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="card-header-row" style="margin:0;">
            <h2 style="margin:0;">🏆 Bảng Xếp Hạng Mùa</h2>
            <button class="circle-btn" id="m-close" style="width:36px;height:36px;">✕</button>
          </div>
          <div style="font-size:13px;font-weight:800;color:var(--plum-muted);">
            Bậc của bạn: ${rank.icon} <b>${rank.name}</b> (${s.rankPoints} điểm · ${s.matchesWon} thắng)
          </div>
          <div class="seg-tabs">
            <button class="seg-tab ${tab === 'ranked' ? 'active' : ''}" id="lb-r">Ranked</button>
            <button class="seg-tab ${tab === 'wins' ? 'active' : ''}" id="lb-w">Số trận thắng</button>
          </div>
          <div>
            ${list
              .map(
                (e, i) => `
              <div class="lb-row ${e.isPlayer ? 'top1' : ''}">
                <span class="lb-medal ${i < 3 ? `m${i + 1}` : ''}">${i + 1}</span>
                <img class="lb-avatar" src="${getCharacterAvatarDataUrl(e.characterId)}" />
                <span style="flex:1;">${e.name} ${e.isPlayer ? '(Bạn)' : ''}</span>
                <span style="color:var(--pink-dark);">${tab === 'ranked' ? `${e.rankPoints} pts` : `${e.wins} thắng`}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
    root.querySelector('#m-close')?.addEventListener('click', onClose);
    root.querySelector('#lb-r')?.addEventListener('click', () => {
      tab = 'ranked';
      render();
    });
    root.querySelector('#lb-w')?.addEventListener('click', () => {
      tab = 'wins';
      render();
    });
  };
  render();
}

export function showPauseModal(
  root: HTMLElement,
  onResume: () => void,
  onQuit: () => void
): void {
  root.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box" style="text-align:center;">
        <h2 style="margin:0;">⏸️ Tạm Dừng</h2>
        <button class="pill-btn primary" id="p-resume">Tiếp tục</button>
        <button class="pill-btn" id="p-quit">Thoát về Sảnh</button>
      </div>
    </div>
  `;
  root.querySelector('#p-resume')?.addEventListener('click', onResume);
  root.querySelector('#p-quit')?.addEventListener('click', onQuit);
}

export function showMatchResultModal(
  root: HTMLElement,
  params: {
    won: boolean;
    stats: MatchStats;
    feathersEarned: number;
    rankDelta: number;
    newlyUnlockedChar: string | null;
  },
  onRematch: () => void,
  onLobby: () => void
): void {
  root.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box" style="text-align:center;">
        <div style="font-size:46px;">${params.won ? '🏆' : '💪'}</div>
        <h2 style="margin:0;font-size:26px;color:${params.won ? '#16a34a' : '#f45c96'};">
          ${params.won ? 'CHIẾN THẮNG!' : 'TRẬN ĐẤU TUYỆT VỜI!'}
        </h2>
        <div style="font-size:20px;font-weight:900;">
          ${params.stats.playerScore} - ${params.stats.opponentScore}
        </div>
        <div class="list-item" style="display:block;text-align:left;font-size:13px;">
          <div>✨ Cú đánh Perfect: <b>${params.stats.perfectHits}</b></div>
          <div>💥 Smash / Jump Smash: <b>${params.stats.smashes}</b></div>
          <div>💨 Cứu bóng Dive: <b>${params.stats.dives}</b></div>
          <div>🏓 Chuỗi Rally dài nhất: <b>${params.stats.maxRally}</b> lượt</div>
        </div>
        <div style="display:flex;justify-content:center;gap:10px;font-weight:900;">
          <span class="currency-chip">+${params.feathersEarned} 🪶</span>
          <span class="currency-chip">${params.rankDelta >= 0 ? '+' : ''}${params.rankDelta} Rank</span>
        </div>
        ${params.newlyUnlockedChar ? `<div style="background:#fef9c3;padding:8px;border-radius:14px;font-weight:800;font-size:13px;">🎉 Mở khóa nhân vật mới: <b>${params.newlyUnlockedChar}</b>!</div>` : ''}
        <div style="display:flex;gap:10px;">
          <button class="pill-btn primary" id="r-rematch" style="flex:1;">Đấu lại</button>
          <button class="pill-btn" id="r-lobby" style="flex:1;">Về Sảnh</button>
        </div>
      </div>
    </div>
  `;
  root.querySelector('#r-rematch')?.addEventListener('click', onRematch);
  root.querySelector('#r-lobby')?.addEventListener('click', onLobby);
}

