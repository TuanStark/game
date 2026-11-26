import { eventBus } from '../core/EventBus';
import { storage } from '../core/StorageStore';
import { getCharacterById } from '../data/characters';
import { soundEngine } from '../audio/SoundEngine';
import { SceneManager } from '../engine/SceneManager';
import type { ScenePhase } from '../engine/types';
import { renderHomeOverlay } from './HomeOverlay';
import { MatchHUD } from './MatchHUD';
import { showOnlineModal } from './OnlineModal';
import type { S2CMessage } from '../shared/protocol';
import {
  showHowToPlayModal,
  showInventoryModal,
  showLeaderboardModal,
  showMatchResultModal,
  showPauseModal,
  showQuestsModal,
  showSettingsModal,
  showShopModal
} from './Modals';
import { renderSetupOverlay } from './SetupOverlay';

export class AppUI {
  private root: HTMLElement;
  private stageEl: HTMLDivElement;
  private uiLayer: HTMLDivElement;
  private modalLayer: HTMLDivElement;

  private sceneManager: SceneManager;
  private screen: ScenePhase = 'attract';
  private activeHud: MatchHUD | null = null;
  private lbTab: 'ranked' | 'wins' = 'ranked';
  private activeModal: 'quests' | 'shop' | 'inventory' | 'howto' | 'settings' | 'leaderboard' | null =
    null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = '';

    const gameRoot = document.createElement('div');
    gameRoot.className = 'game-root';
    this.stageEl = document.createElement('div');
    this.stageEl.className = 'webgl-stage';
    this.uiLayer = document.createElement('div');
    this.uiLayer.className = 'ui-layer';
    this.modalLayer = document.createElement('div');
    this.modalLayer.className = 'ui-layer';
    this.modalLayer.style.zIndex = '25';

    gameRoot.append(this.stageEl, this.uiLayer, this.modalLayer);
    this.root.appendChild(gameRoot);

    this.sceneManager = new SceneManager(this.stageEl);

    const unlockAudio = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal) {
        this.activeModal = null;
        this.modalLayer.innerHTML = '';
        return;
      }
      if (e.key === 'Escape' && this.screen === 'setup') {
        this.goHome();
      }
    });

    storage.subscribe(() => {
      if (this.screen !== 'match') {
        this.renderCurrentScreen();
      }
    });

    eventBus.on('match:ended', ({ won, stats }) => {
      const s = storage.get();
      const res = storage.recordMatchOutcome({
        won,
        perfectHits: stats.perfectHits,
        smashes: stats.smashes,
        difficulty: s.selectedDifficulty
      });
      const unlockedName = res.newlyUnlockedChar
        ? getCharacterById(res.newlyUnlockedChar).name
        : null;
      showMatchResultModal(
        this.modalLayer,
        {
          won,
          stats,
          feathersEarned: res.feathersEarned,
          rankDelta: res.rankDelta,
          newlyUnlockedChar: unlockedName
        },
        () => {
          this.modalLayer.innerHTML = '';
          this.startMatch();
        },
        () => {
          this.modalLayer.innerHTML = '';
          this.goHome();
        }
      );
    });

    this.renderCurrentScreen();

    // Auto-open Online room modal if launched with ?room=XXXX invite link
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room');
    if (inviteCode) {
      this.openOnlineModal(inviteCode);
    }
  }

  private renderCurrentScreen(): void {
    if (this.screen === 'attract') {
      this.uiLayer.innerHTML = '';
      renderHomeOverlay(
        this.uiLayer,
        this.lbTab,
        (tab) => {
          this.lbTab = tab;
          this.renderCurrentScreen();
        },
        {
          onPlayVsBot: () => {
            storage.update({ selectedMode: '1v1' });
            this.goSetup();
          },
          onPlayOnline: () => {
            this.openOnlineModal(null);
          },
          onSelectSportQuick: (sport) => {
            storage.update({ selectedSport: sport });
            this.goSetup();
          },
          onOpenModal: (m) => this.openModal(m)
        }
      );
    } else if (this.screen === 'setup') {
      this.uiLayer.innerHTML = '';
      renderSetupOverlay(this.uiLayer, {
        onSelectCharacter: (cid) => {
          this.sceneManager.updateSetupCharacter(cid);
          this.renderCurrentScreen();
        },
        onVenueOrModeChanged: () => {
          this.sceneManager.updateSetupVenue();
          this.renderCurrentScreen();
        },
        onBack: () => this.goHome(),
        onStartMatch: () => this.startMatch()
      });
    }
  }

  private goHome(): void {
    this.activeHud?.dispose();
    this.activeHud = null;
    this.modalLayer.innerHTML = '';
    this.screen = 'attract';
    this.sceneManager.enterAttract();
    this.renderCurrentScreen();

    // Auto-open Online room modal if launched with ?room=XXXX invite link
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room');
    if (inviteCode) {
      this.openOnlineModal(inviteCode);
    }
  }

  private goSetup(): void {
    this.activeModal = null;
    this.modalLayer.innerHTML = '';
    this.screen = 'setup';
    this.sceneManager.enterSetup();
    this.renderCurrentScreen();

    // Auto-open Online room modal if launched with ?room=XXXX invite link
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room');
    if (inviteCode) {
      this.openOnlineModal(inviteCode);
    }
  }

  private startMatch(): void {
    const s = storage.get();
    this.activeHud?.dispose();
    this.modalLayer.innerHTML = '';
    this.uiLayer.innerHTML = '';
    this.screen = 'match';

    const match = this.sceneManager.startMatch({
      sport: s.selectedSport,
      mode: s.selectedMode,
      venue: s.selectedVenue,
      difficulty: s.selectedDifficulty,
      targetScore: s.selectedTargetScore,
      playerChar: s.selectedCharacter,
      paddle: s.selectedPaddle,
      ballSkin: s.selectedBall,
      trail: s.selectedTrail,
      accessory: s.selectedAccessory
    });

    this.activeHud = new MatchHUD(this.uiLayer, match, () => {
      showPauseModal(
        this.modalLayer,
        () => {
          this.modalLayer.innerHTML = '';
          match.setPaused(false);
        },
        () => {
          this.goHome();
        }
      );
    });
  }

  private openOnlineModal(inviteCode: string | null): void {
    this.activeModal = 'leaderboard'; // reuse modal escape handling
    const closeOnline = showOnlineModal(
      this.modalLayer,
      inviteCode,
      (matchStartMsg) => {
        this.activeModal = null;
        this.startOnlineMatch(matchStartMsg);
      },
      () => {
        this.activeModal = null;
        this.modalLayer.innerHTML = '';
      }
    );
    void closeOnline;
  }

  private startOnlineMatch(msg: Extract<S2CMessage, { type: 'match_start' }>): void {
    const s = storage.get();
    this.activeHud?.dispose();
    this.modalLayer.innerHTML = '';
    this.uiLayer.innerHTML = '';
    this.screen = 'match';

    const match = this.sceneManager.startMatch({
      sport: msg.sport,
      mode: msg.mode,
      venue: msg.venue,
      difficulty: s.selectedDifficulty,
      targetScore: msg.targetScore,
      playerChar: s.selectedCharacter,
      paddle: s.selectedPaddle,
      ballSkin: s.selectedBall,
      trail: s.selectedTrail,
      accessory: s.selectedAccessory,
      online: {
        code: msg.code,
        yourId: msg.yourId,
        windX: msg.windX,
        members: msg.members
      }
    });

    this.activeHud = new MatchHUD(this.uiLayer, match, () => {
      showPauseModal(
        this.modalLayer,
        () => {
          this.modalLayer.innerHTML = '';
          match.setPaused(false);
        },
        () => {
          this.goHome();
        }
      );
    });
  }

  private openModal(
    modal: 'quests' | 'shop' | 'inventory' | 'howto' | 'settings' | 'leaderboard'
  ): void {
    this.activeModal = modal;
    const close = () => {
      soundEngine.playClick();
      this.activeModal = null;
      this.modalLayer.innerHTML = '';
    };

    if (modal === 'quests') showQuestsModal(this.modalLayer, close);
    else if (modal === 'shop') showShopModal(this.modalLayer, close);
    else if (modal === 'inventory') showInventoryModal(this.modalLayer, close);
    else if (modal === 'howto') showHowToPlayModal(this.modalLayer, close);
    else if (modal === 'settings') showSettingsModal(this.modalLayer, close);
    else showLeaderboardModal(this.modalLayer, close);
  }
}

