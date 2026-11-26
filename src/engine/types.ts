import type { BotDifficulty, MatchMode, SportType, TargetScore } from '../core/GameConfig.js';
import type { CharacterId } from '../data/characters.js';
import type { AccessoryId, BallSkinId, PaddleId, TrailId } from '../data/gear.js';
import type { VenueId } from '../data/venues.js';
import type { RoomMember } from '../shared/protocol.js';

export type ShotType = 'serve' | 'lob' | 'soft' | 'hard' | 'smash';
export type TimingGrade = 'early_late' | 'good' | 'perfect';
export type CourtSide = 'player' | 'opponent';
export type ScenePhase = 'attract' | 'setup' | 'match';

export interface OnlineMatchContext {
  code: string;
  yourId: string;
  windX: number;
  members: RoomMember[];
}

export interface MatchConfig {
  sport: SportType;
  mode: MatchMode;
  venue: VenueId;
  difficulty: BotDifficulty;
  targetScore: TargetScore;
  playerChar: CharacterId;
  paddle: PaddleId;
  ballSkin: BallSkinId;
  trail: TrailId;
  accessory: AccessoryId;
  online?: OnlineMatchContext;
}

export interface MatchStats {
  playerScore: number;
  opponentScore: number;
  perfectHits: number;
  smashes: number;
  dinks: number;
  dives: number;
  maxRally: number;
}

export interface MatchSnapshot {
  phase: 'serve_wait' | 'rally' | 'point_over' | 'match_over';
  sport: SportType;
  mode: MatchMode;
  playerName: string;
  opponentName: string;
  playerChar: CharacterId;
  opponentChar: CharacterId;
  playerScore: number;
  opponentScore: number;
  targetScore: number;
  server: CourtSide;
  serveClock: number;
  rallyHits: number;
  doubleBounceLocked: boolean;
  playerInKitchen: boolean;
  smashReady: boolean;
  ultCharge: number; // 0..100
  ultActiveLabel: string | null;
  windX: number;
  statusBanner: string | null;
  isPaused: boolean;
  stats: MatchStats;
}

