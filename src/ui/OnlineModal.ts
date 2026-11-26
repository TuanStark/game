import type { MatchMode, SportType } from '../core/GameConfig';
import { storage } from '../core/StorageStore';
import { getCharacterAvatarDataUrl } from '../data/characters';
import { soundEngine } from '../audio/SoundEngine';
import { onlineClient } from '../network/OnlineClient';
import type { RoomMember, S2CMessage } from '../shared/protocol';

export interface OnlineMatchStartInfo {
  code: string;
  sport: SportType;
  mode: MatchMode;
  venue: S2CMessage & { type: 'match_start' } extends { venue: infer V } ? V : never;
  targetScore: 7 | 11 | 21;
  windX: number;
  members: RoomMember[];
  yourId: string;
}

export function showOnlineModal(
  root: HTMLElement,
  initialRoomCode: string | null,
  onStartOnlineMatch: (info: Extract<S2CMessage, { type: 'match_start' }>) => void,
  onClose: () => void
): () => void {
  const s = storage.get();
  let sport: SportType = s.selectedSport;
  let mode: MatchMode = s.selectedMode;
  let statusText = 'Kết nối tới máy chủ Online...';
  let errorText = '';
  let isSearching = false;
  let currentRoom: Extract<S2CMessage, { type: 'room_state' }> | null = null;
  let chatLog: { sender: string; text: string }[] = [];
  let connected = false;

  const unsub = onlineClient.onMessage((msg) => {
    if (msg.type === 'queued') {
      isSearching = true;
      errorText = '';
      statusText = `Đang tìm đối thủ (${sport === 'pickleball' ? 'Pickleball' : 'Cầu Lông'} ${mode})...`;
      render();
    } else if (msg.type === 'room_state') {
      isSearching = false;
      errorText = '';
      currentRoom = msg;
      render();
    } else if (msg.type === 'room_chat') {
      chatLog.push({ sender: msg.senderName, text: msg.text });
      if (chatLog.length > 25) chatLog.shift();
      render();
    } else if (msg.type === 'error') {
      isSearching = false;
      errorText = msg.message;
      render();
    } else if (msg.type === 'match_start') {
      cleanup();
      onStartOnlineMatch(msg);
    }
  });

  const cleanup = () => {
    unsub();
  };

  const closeAll = () => {
    if (isSearching) onlineClient.send({ type: 'cancel_queue' });
    if (currentRoom) onlineClient.send({ type: 'leave_room' });
    cleanup();
    onClose();
  };

  onlineClient
    .connect()
    .then(() => {
      connected = true;
      statusText = 'Đã kết nối máy chủ! Chọn tìm trận nhanh hoặc tạo phòng.';
      if (initialRoomCode) {
        onlineClient.send({
          type: 'join_room',
          code: initialRoomCode,
          player: onlineClient.buildLocalPlayerInfo()
        });
      }
      render();
    })
    .catch((err: Error) => {
      connected = false;
      errorText = err.message;
      render();
    });

  const render = () => {
    if (currentRoom) {
      const meId = onlineClient.getClientId();
      const amHost = currentRoom.members.some((m) => m.id === meId && m.isHost);
      const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${currentRoom.code}`;

      root.innerHTML = `
        <div class="modal-overlay">
          <div class="modal-box">
            <div class="card-header-row" style="margin:0;">
              <h2 style="margin:0;">🌐 Phòng Chờ: <span style="color:var(--pink);letter-spacing:2px;">${currentRoom.code}</span></h2>
              <button class="circle-btn" id="ol-close" style="width:36px;height:36px;">✕</button>
            </div>
            <div style="font-size:12px;font-weight:800;color:var(--plum-muted);">
              ${currentRoom.sport === 'pickleball' ? '🟡 Pickleball' : '🏸 Cầu Lông'} • ${currentRoom.mode} • Chạm ${currentRoom.targetScore}
            </div>

            <div style="display:flex;gap:8px;align-items:center;">
              <input readonly value="${inviteUrl}" id="ol-invite-url" style="flex:1;border:1.5px solid #cbd5e1;border-radius:12px;padding:7px 10px;font-size:12px;font-weight:700;" />
              <button class="pill-btn" id="ol-copy" style="padding:7px 12px;font-size:12px;">📋 Copy Link</button>
            </div>

            ${errorText ? `<div style="color:#dc2626;font-size:12px;font-weight:800;">⚠️ ${errorText}</div>` : ''}

            <div style="display:flex;flex-direction:column;gap:6px;">
              ${currentRoom.members
                .map(
                  (m) => `
                <div class="list-item" style="padding:7px 10px;">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <img src="${getCharacterAvatarDataUrl(m.characterId)}" style="width:32px;height:32px;border-radius:50%;" />
                    <span style="font-weight:800;">${m.name} ${m.isHost ? '👑' : ''}</span>
                  </div>
                  <span style="font-size:11px;font-weight:800;color:var(--pink-dark);">Đội ${m.team}</span>
                </div>
              `
                )
                .join('')}
            </div>

            <div style="background:#ffffff;border:1.5px solid var(--border-soft);border-radius:14px;padding:8px 10px;">
              <div style="max-height:90px;overflow-y:auto;font-size:12px;margin-bottom:6px;">
                ${
                  chatLog.length === 0
                    ? '<span style="color:var(--plum-muted);">Chưa có tin nhắn...</span>'
                    : chatLog.map((c) => `<div><b>${c.sender}:</b> ${c.text}</div>`).join('')
                }
              </div>
              <div style="display:flex;gap:6px;">
                <input id="ol-chat-in" placeholder="Nhắn tin phòng chờ..." maxlength="120" style="flex:1;border:1.5px solid #e2e8f0;border-radius:10px;padding:6px 9px;font-size:12px;" />
                <button class="pill-btn" id="ol-chat-send" style="padding:6px 12px;font-size:12px;">Gửi</button>
              </div>
            </div>

            <div style="display:flex;gap:10px;">
              <button class="pill-btn" id="ol-leave" style="flex:0.8;">Rời phòng</button>
              ${
                amHost
                  ? `<button class="pill-btn primary" id="ol-start" style="flex:1.2;" ${currentRoom.members.length < 2 ? 'disabled' : ''}>Bắt đầu (${currentRoom.members.length} người)</button>`
                  : `<div style="flex:1.2;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:var(--plum-muted);">Đang chờ chủ phòng...</div>`
              }
            </div>
          </div>
        </div>
      `;

      root.querySelector('#ol-close')?.addEventListener('click', closeAll);
      root.querySelector('#ol-leave')?.addEventListener('click', () => {
        onlineClient.send({ type: 'leave_room' });
        currentRoom = null;
        chatLog = [];
        render();
      });
      root.querySelector('#ol-copy')?.addEventListener('click', () => {
        void navigator.clipboard?.writeText(inviteUrl);
        soundEngine.playClick();
        const btn = root.querySelector('#ol-copy');
        if (btn) btn.textContent = '✅ Đã copy!';
      });
      root.querySelector('#ol-start')?.addEventListener('click', () => {
        soundEngine.playClick();
        onlineClient.send({ type: 'start_room' });
      });

      const sendChat = () => {
        const inp = root.querySelector('#ol-chat-in') as HTMLInputElement | null;
        if (!inp || !inp.value.trim()) return;
        onlineClient.send({ type: 'room_chat', text: inp.value.trim() });
        inp.value = '';
      };
      root.querySelector('#ol-chat-send')?.addEventListener('click', sendChat);
      root.querySelector('#ol-chat-in')?.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter') sendChat();
      });
      return;
    }

    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="card-header-row" style="margin:0;">
            <h2 style="margin:0;">🌐 Đấu Online (Người vs Người)</h2>
            <button class="circle-btn" id="ol-close" style="width:36px;height:36px;">✕</button>
          </div>
          <div style="font-size:12px;font-weight:700;color:var(--plum-muted);">${statusText}</div>
          ${errorText ? `<div style="color:#dc2626;font-size:12px;font-weight:800;">⚠️ ${errorText}</div>` : ''}

          <div class="option-row-2">
            <button class="opt-card ${sport === 'pickleball' ? 'active' : ''}" data-ol-sport="pickleball">
              <strong>🟡 Pickleball</strong><span>Bóng có nảy</span>
            </button>
            <button class="opt-card ${sport === 'badminton' ? 'active' : ''}" data-ol-sport="badminton">
              <strong>🏸 Cầu Lông</strong><span>Không nảy sân</span>
            </button>
          </div>

          <div class="option-row-2">
            <button class="opt-card ${mode === '1v1' ? 'active' : ''}" data-ol-mode="1v1">
              <strong>1v1</strong><span>2 người chơi</span>
            </button>
            <button class="opt-card ${mode === '2v2' ? 'active' : ''}" data-ol-mode="2v2">
              <strong>2v2</strong><span>4 người chơi</span>
            </button>
          </div>

          ${
            isSearching
              ? `<button class="pill-btn" id="ol-cancel-q">⏳ Đang tìm đối thủ... (Bấm để hủy)</button>`
              : `<button class="pill-btn primary" id="ol-quick" ${!connected ? 'disabled' : ''}>⚡ Tìm trận nhanh</button>`
          }

          <div style="border-top:1.5px solid var(--border-soft);padding-top:10px;display:flex;flex-direction:column;gap:8px;">
            <div class="card-kicker">CHƠI CÙNG BẠN BÈ (MÃ PHÒNG 4 KÝ TỰ)</div>
            <div style="display:flex;gap:8px;">
              <button class="pill-btn" id="ol-create" style="flex:1;" ${!connected ? 'disabled' : ''}>➕ Tạo phòng</button>
              <input id="ol-code-in" placeholder="Mã 4 ký tự" maxlength="4" style="width:115px;text-transform:uppercase;text-align:center;font-weight:900;border:1.5px solid #cbd5e1;border-radius:999px;padding:8px;" />
              <button class="pill-btn primary" id="ol-join" ${!connected ? 'disabled' : ''}>Vào</button>
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#ol-close')?.addEventListener('click', closeAll);
    root.querySelectorAll('[data-ol-sport]').forEach((b) => {
      b.addEventListener('click', () => {
        soundEngine.playClick();
        sport = (b as HTMLElement).dataset.olSport as SportType;
        render();
      });
    });
    root.querySelectorAll('[data-ol-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        soundEngine.playClick();
        mode = (b as HTMLElement).dataset.olMode as MatchMode;
        render();
      });
    });
    root.querySelector('#ol-quick')?.addEventListener('click', () => {
      soundEngine.playClick();
      onlineClient.send({
        type: 'quick_match',
        sport,
        mode,
        player: onlineClient.buildLocalPlayerInfo()
      });
    });
    root.querySelector('#ol-cancel-q')?.addEventListener('click', () => {
      soundEngine.playClick();
      isSearching = false;
      onlineClient.send({ type: 'cancel_queue' });
      statusText = 'Đã hủy tìm trận.';
      render();
    });
    root.querySelector('#ol-create')?.addEventListener('click', () => {
      soundEngine.playClick();
      onlineClient.send({
        type: 'create_room',
        sport,
        mode,
        venue: storage.get().selectedVenue,
        targetScore: storage.get().selectedTargetScore,
        player: onlineClient.buildLocalPlayerInfo()
      });
    });
    root.querySelector('#ol-join')?.addEventListener('click', () => {
      const code = (root.querySelector('#ol-code-in') as HTMLInputElement).value.trim();
      if (!code) return;
      soundEngine.playClick();
      onlineClient.send({
        type: 'join_room',
        code,
        player: onlineClient.buildLocalPlayerInfo()
      });
    });
  };

  render();
  return closeAll;
}

