import { storage } from '../core/StorageStore';
import type { C2SMessage, OnlinePlayerInfo, S2CMessage } from '../shared/protocol';

type MsgHandler = (msg: S2CMessage) => void;

class OnlineClient {
  private ws: WebSocket | null = null;
  private handlers = new Set<MsgHandler>();
  private clientId: string | null = null;
  private connectPromise: Promise<void> | null = null;

  private getWsUrl(): string {
    const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_WS_URL;
    if (envUrl) return envUrl;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.connectPromise) return this.connectPromise;

    this.connectPromise = new Promise((resolve, reject) => {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      const timer = window.setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          ws.close();
          this.connectPromise = null;
          reject(new Error('Không thể kết nối tới máy chủ Online.'));
        }
      }, 5000);

      ws.onopen = () => {
        window.clearTimeout(timer);
        this.connectPromise = null;
        resolve();
      };

      ws.onerror = () => {
        window.clearTimeout(timer);
        this.connectPromise = null;
        reject(new Error('Lỗi kết nối WebSocket tới máy chủ.'));
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as S2CMessage;
          if (msg.type === 'connected') this.clientId = msg.clientId;
          this.handlers.forEach((h) => h(msg));
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onclose = () => {
        this.ws = null;
        this.connectPromise = null;
      };
    });

    return this.connectPromise;
  }

  getClientId(): string | null {
    return this.clientId;
  }

  send(msg: C2SMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  onMessage(handler: MsgHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  buildLocalPlayerInfo(): OnlinePlayerInfo {
    const s = storage.get();
    return {
      name: s.playerName || 'Bạn',
      characterId: s.selectedCharacter,
      paddleId: s.selectedPaddle,
      ballSkinId: s.selectedBall,
      trailId: s.selectedTrail,
      accessoryId: s.selectedAccessory,
      rankPoints: s.rankPoints
    };
  }
}

export const onlineClient = new OnlineClient();

