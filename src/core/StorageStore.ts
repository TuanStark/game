import type { CharacterId } from '../data/characters';
import type { AccessoryId, BallSkinId, EmoteId, PaddleId, TrailId } from '../data/gear';
import type { VenueId } from '../data/venues';
import type { BotDifficulty, MatchMode, SportType, TargetScore } from './GameConfig';

export type QuestId = 'play_1' | 'perfect_3' | 'win_1' | 'smash_2';

export interface QuestDef {
  id: QuestId;
  title: string;
  target: number;
  rewardCoins: number;
  rewardTickets?: number;
}

export const DAILY_QUESTS: QuestDef[] = [
  { id: 'play_1', title: 'Hoàn thành 1 trận đấu', target: 1, rewardCoins: 90 },
  { id: 'perfect_3', title: 'Đánh 3 cú Perfect', target: 3, rewardCoins: 120 },
  { id: 'smash_2', title: 'Thực hiện 2 cú Smash / Jump Smash', target: 2, rewardCoins: 110 },
  { id: 'win_1', title: 'Giành 1 chiến thắng', target: 1, rewardCoins: 160, rewardTickets: 1 }
];

export interface SaveData {
  playerName: string;
  feathers: number; // Main currency (Xu / Lông vũ)
  gems: number;
  tickets: number;
  shards: number;
  pityCounter: number;
  rankPoints: number;
  matchesPlayed: number;
  matchesWon: number;
  winStreak: number;
  selectedCharacter: CharacterId;
  selectedSport: SportType;
  selectedMode: MatchMode;
  selectedVenue: VenueId;
  selectedDifficulty: BotDifficulty;
  selectedTargetScore: TargetScore;
  selectedPaddle: PaddleId;
  selectedBall: BallSkinId;
  selectedTrail: TrailId;
  selectedAccessory: AccessoryId;
  equippedEmotes: EmoteId[];
  unlockedCharacters: CharacterId[];
  unlockedPaddles: PaddleId[];
  unlockedBalls: BallSkinId[];
  unlockedTrails: TrailId[];
  unlockedAccessories: AccessoryId[];
  questProgress: Record<QuestId, number>;
  claimedQuests: QuestId[];
  sfxMuted: boolean;
  bgmMuted: boolean;
  autoAssistMove: boolean;
  showTouchControls: boolean;
}

const STORAGE_KEY = 'picklepop_birdiebash_v2';

function createDefaults(): SaveData {
  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  return {
    playerName: 'Bạn',
    feathers: 550,
    gems: 35,
    tickets: 2,
    shards: 10,
    pityCounter: 0,
    rankPoints: 1000,
    matchesPlayed: 0,
    matchesWon: 0,
    winStreak: 0,
    selectedCharacter: 'bo',
    selectedSport: 'pickleball',
    selectedMode: '1v1',
    selectedVenue: 'blossom_gym',
    selectedDifficulty: 'rookie',
    selectedTargetScore: 11,
    selectedPaddle: 'wood',
    selectedBall: 'classic',
    selectedTrail: 'coral',
    selectedAccessory: 'none',
    equippedEmotes: ['wave', 'thumbs_up', 'fire', 'wink', 'sweat', 'gg'],
    unlockedCharacters: ['bo', 'mochi', 'barnaby', 'pip', 'rose', 'sunny', 'pomu', 'panko'],
    unlockedPaddles: ['wood', 'carbon'],
    unlockedBalls: ['classic'],
    unlockedTrails: ['coral', 'rainbow'],
    unlockedAccessories: ['none'],
    questProgress: {
      play_1: 0,
      perfect_3: 0,
      win_1: 0,
      smash_2: 0
    },
    claimedQuests: [],
    sfxMuted: false,
    bgmMuted: false,
    autoAssistMove: false,
    showTouchControls: isTouchDevice
  };
}

export function getRankTier(points: number): { name: string; color: string; icon: string } {
  if (points >= 1600) return { name: 'Legend', color: '#ec4899', icon: '👑' };
  if (points >= 1350) return { name: 'Diamond', color: '#38bdf8', icon: '💎' };
  if (points >= 1150) return { name: 'Gold', color: '#facc15', icon: '🥇' };
  if (points >= 1030) return { name: 'Silver', color: '#94a3b8', icon: '🥈' };
  return { name: 'Bronze', color: '#d97706', icon: '🥉' };
}

class StorageStore {
  private data: SaveData;
  private subs = new Set<() => void>();

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    const def = createDefaults();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        ...def,
        ...parsed,
        questProgress: { ...def.questProgress, ...(parsed.questProgress ?? {}) }
      };
    } catch {
      return def;
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors
    }
    this.subs.forEach((cb) => cb());
  }

  subscribe(cb: () => void): () => void {
    this.subs.add(cb);
    return () => this.subs.delete(cb);
  }

  get(): Readonly<SaveData> {
    return this.data;
  }

  update(patch: Partial<SaveData>): void {
    this.data = { ...this.data, ...patch };
    this.persist();
  }

  selectCharacter(id: CharacterId): boolean {
    if (!this.data.unlockedCharacters.includes(id)) return false;
    this.data.selectedCharacter = id;
    this.persist();
    return true;
  }

  unlockCharacterWithCoins(id: CharacterId, cost: number): boolean {
    if (this.data.unlockedCharacters.includes(id)) return false;
    if (this.data.feathers < cost) return false;
    this.data.feathers -= cost;
    this.data.unlockedCharacters.push(id);
    this.data.selectedCharacter = id;
    this.persist();
    return true;
  }

  equipPaddle(id: PaddleId): void {
    if (!this.data.unlockedPaddles.includes(id)) return;
    this.data.selectedPaddle = id;
    this.persist();
  }

  equipBall(id: BallSkinId): void {
    if (!this.data.unlockedBalls.includes(id)) return;
    this.data.selectedBall = id;
    this.persist();
  }

  equipTrail(id: TrailId): void {
    if (!this.data.unlockedTrails.includes(id)) return;
    this.data.selectedTrail = id;
    this.persist();
  }

  equipAccessory(id: AccessoryId): void {
    if (!this.data.unlockedAccessories.includes(id)) return;
    this.data.selectedAccessory = id;
    this.persist();
  }

  unlockGear(
    category: 'paddle' | 'ball' | 'trail' | 'accessory',
    id: string,
    costFeathers: number
  ): boolean {
    if (this.data.feathers < costFeathers) return false;
    if (category === 'paddle') {
      const pid = id as PaddleId;
      if (this.data.unlockedPaddles.includes(pid)) return false;
      this.data.feathers -= costFeathers;
      this.data.unlockedPaddles.push(pid);
      this.data.selectedPaddle = pid;
    } else if (category === 'ball') {
      const bid = id as BallSkinId;
      if (this.data.unlockedBalls.includes(bid)) return false;
      this.data.feathers -= costFeathers;
      this.data.unlockedBalls.push(bid);
      this.data.selectedBall = bid;
    } else if (category === 'trail') {
      const tid = id as TrailId;
      if (this.data.unlockedTrails.includes(tid)) return false;
      this.data.feathers -= costFeathers;
      this.data.unlockedTrails.push(tid);
      this.data.selectedTrail = tid;
    } else {
      const aid = id as AccessoryId;
      if (this.data.unlockedAccessories.includes(aid)) return false;
      this.data.feathers -= costFeathers;
      this.data.unlockedAccessories.push(aid);
      this.data.selectedAccessory = aid;
    }
    this.persist();
    return true;
  }

  recordMatchOutcome(params: {
    won: boolean;
    perfectHits: number;
    smashes: number;
    difficulty: BotDifficulty;
  }): {
    feathersEarned: number;
    rankDelta: number;
    newlyUnlockedChar: CharacterId | null;
  } {
    const diffMult = params.difficulty === 'ace' ? 1.5 : params.difficulty === 'pro' ? 1.25 : 1.0;
    const feathersEarned = Math.round(
      ((params.won ? 110 : 45) + params.perfectHits * 6 + params.smashes * 5) * diffMult
    );
    const rankDelta = params.won
      ? Math.round(22 * diffMult)
      : -Math.round(10 / diffMult);

    this.data.feathers += feathersEarned;
    this.data.rankPoints = Math.max(800, this.data.rankPoints + rankDelta);
    this.data.matchesPlayed += 1;
    if (params.won) {
      this.data.matchesWon += 1;
      this.data.winStreak += 1;
    } else {
      this.data.winStreak = 0;
    }

    // Win-based character unlocks matching Birdie Bash progression!
    let newlyUnlockedChar: CharacterId | null = null;
    const winThresholds: { id: CharacterId; wins: number }[] = [
      { id: 'ribbi', wins: 1 },
      { id: 'yuzu', wins: 3 },
      { id: 'momo', wins: 5 }
    ];
    for (const rule of winThresholds) {
      if (
        this.data.matchesWon >= rule.wins &&
        !this.data.unlockedCharacters.includes(rule.id)
      ) {
        this.data.unlockedCharacters.push(rule.id);
        newlyUnlockedChar = rule.id;
        break;
      }
    }

    // Update quests
    this.data.questProgress.play_1 = Math.min(1, this.data.questProgress.play_1 + 1);
    this.data.questProgress.perfect_3 = Math.min(
      3,
      this.data.questProgress.perfect_3 + params.perfectHits
    );
    this.data.questProgress.smash_2 = Math.min(
      2,
      this.data.questProgress.smash_2 + params.smashes
    );
    if (params.won) {
      this.data.questProgress.win_1 = 1;
    }

    this.persist();
    return { feathersEarned, rankDelta, newlyUnlockedChar };
  }

  claimQuest(id: QuestId): boolean {
    const def = DAILY_QUESTS.find((q) => q.id === id);
    if (!def) return false;
    if (this.data.claimedQuests.includes(id)) return false;
    if ((this.data.questProgress[id] ?? 0) < def.target) return false;

    this.data.claimedQuests.push(id);
    this.data.feathers += def.rewardCoins;
    if (def.rewardTickets) this.data.tickets += def.rewardTickets;
    this.persist();
    return true;
  }

  grantTicket(): void {
    this.data.tickets += 1;
    this.persist();
  }

  consumeGachaCost(mode: 'ticket' | 'gems' | 'feathers'): boolean {
    if (mode === 'ticket') {
      if (this.data.tickets < 1) return false;
      this.data.tickets -= 1;
    } else if (mode === 'gems') {
      if (this.data.gems < 10) return false;
      this.data.gems -= 10;
    } else {
      if (this.data.feathers < 200) return false;
      this.data.feathers -= 200;
    }
    this.data.pityCounter += 1;
    this.persist();
    return true;
  }
}

export const storage = new StorageStore();

